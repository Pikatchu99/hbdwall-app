import { prisma } from '@/lib/db'
import { isEmailConfigured, sendEmail } from '@/lib/email'
import webpush, { handlePushError } from '@/lib/webpush'
import { buildReminder, type ReminderKind } from '@/lib/reminderMessages'
import { buildReminderEmail } from '@/lib/reminderEmail'
import { unsubscribeToken } from '@/lib/unsubscribe'

const BASE_URL = 'https://hbdwall.xyz'
const DAY_MS = 86_400_000
const KIND_BY_DAYS: Record<number, ReminderKind> = { 7: 'j7', 3: 'j3', 0: 'j0' }

/** Prochain anniversaire (minuit UTC), aujourd'hui compris. */
export function nextBirthday(date: Date, today: Date) {
  const thisYear = new Date(Date.UTC(today.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  return thisYear >= today ? thisYear : new Date(Date.UTC(today.getUTCFullYear() + 1, date.getUTCMonth(), date.getUTCDate()))
}

async function findDueReminders(today: Date) {
  const walls = await prisma.wall.findMany({
    where: { isBirthday: true, isActive: true },
    include: { user: { include: { pushSubscriptions: true } } },
  })

  const due = []
  for (const wall of walls) {
    const birthday = nextBirthday(wall.date, today)
    const kind = KIND_BY_DAYS[Math.round((birthday.getTime() - today.getTime()) / DAY_MS)]
    if (!kind) continue
    // Les messages de l'anniversaire précédent ne comptent pas.
    const messageCount = await prisma.message.count({
      where: { wallId: wall.id, isHidden: false, fromPlatform: false, createdAt: { gte: new Date(birthday.getTime() - 330 * DAY_MS) } },
    })
    due.push({ wall, kind, birthday: birthday.toISOString().slice(0, 10), messageCount })
  }

  // Un seul rappel par compte et par date : le mur le plus rempli l'emporte.
  const byOwner = new Map<string, (typeof due)[number]>()
  for (const item of due) {
    const key = `${item.wall.userId}:${item.birthday}`
    const current = byOwner.get(key)
    if (!current || item.messageCount > current.messageCount) byOwner.set(key, item)
  }
  return [...byOwner.values()].filter(item => item.kind !== 'j3' || item.messageCount === 0)
}

export async function sendReminders({ dryRun = false } = {}) {
  const now = new Date()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const result = { due: { j7: 0, j3: 0, j0: 0 }, emails: 0, sent: 0, failed: 0, alreadySent: 0 }

  for (const { wall, kind, birthday, messageCount } of await findDueReminders(today)) {
    const { user } = wall
    const email = isEmailConfigured() && !user.remindersOptOut ? user.email : null
    if (!email && user.pushSubscriptions.length === 0) continue
    result.due[kind]++
    if (dryRun) continue

    // Réservé avant l'envoi : relancer le cron le même jour n'envoie pas de doublon.
    const claim = { userId: user.id, kind, birthday }
    const { count } = await prisma.reminderLog.createMany({ data: claim, skipDuplicates: true })
    if (count === 0) {
      result.alreadySent++
      continue
    }

    const recipientName = wall.recipientName?.trim() || user.name
    const isForSomeoneElse = recipientName.toLowerCase() !== user.name.trim().toLowerCase()
    const message = buildReminder({ kind, recipientName, isForSomeoneElse, messageCount })
    // Quand on invite à partager, on ouvre la page de gestion, où se trouve le bloc de partage.
    const toShare = kind === 'j7' || (!isForSomeoneElse && messageCount === 0)
    const url = `/wall/${wall.slug}${toShare ? '/admin' : ''}`
    let delivered = false

    if (email) {
      const unsubscribeUrl = `${BASE_URL}/api/reminders/unsubscribe?u=${user.id}&t=${unsubscribeToken(user.id)}`
      try {
        await sendEmail({
          to: email,
          ...buildReminderEmail({
            kind,
            name: recipientName.split(/\s+/)[0],
            isForSomeoneElse,
            messageCount,
            push: message,
            url: `${BASE_URL}${url}`,
            wallUrl: `${BASE_URL}/wall/${wall.slug}`,
            unsubscribeUrl,
          }),
          unsubscribeUrl,
          idempotencyKey: `${user.id}-${kind}-${birthday}`,
        })
        result.emails++
        delivered = true
      } catch (error) {
        result.failed++
        console.error(`[rappels] email ${kind} échoué (mur ${wall.id})`, error instanceof Error ? error.message : error)
      }
    }

    for (const sub of user.pushSubscriptions) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ ...message, url })
        )
        result.sent++
        delivered = true
      } catch (error) {
        result.failed++
        await handlePushError(sub.id, error)
      }
    }

    // Rien n'est parti : on libère la réservation pour permettre un nouvel essai.
    if (!delivered) await prisma.reminderLog.deleteMany({ where: claim })
  }

  return result
}
