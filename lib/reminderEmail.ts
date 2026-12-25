import type { ReminderKind } from '@/lib/reminderMessages'

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const whatsapp = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`

/** Email d'un rappel. Pour le mur d'un proche, il reprend le texte de la notification. */
export function buildReminderEmail({ kind, name, isForSomeoneElse, messageCount, push, url, wallUrl, unsubscribeUrl }: {
  kind: ReminderKind
  name: string
  isForSomeoneElse: boolean
  messageCount: number
  push: { title: string; body: string }
  url: string
  wallUrl: string
  unsubscribeUrl: string
}) {
  let subject = push.title
  let paragraphs = [push.title, push.body]
  let cta = { label: 'Voir le mur', url }

  if (!isForSomeoneElse && kind === 'j7') {
    subject = "Ton anniversaire, c'est dans une semaine"
    paragraphs = [
      `Salut ${name},`,
      "Plus que 7 jours ! C'est le bon moment pour envoyer ton mur à tes proches : ils ont le temps de t'écrire un vrai mot et de retrouver une vieille photo.",
      'Commence par 3 personnes. Celles qui répondent toujours.',
    ]
    cta = { label: 'Partager mon mur', url: whatsapp(`Mon anniversaire est dans une semaine ! Tu me laisses un petit mot sur mon mur ? ${wallUrl}`) }
  } else if (!isForSomeoneElse && kind === 'j3') {
    subject = 'Il manque juste le premier message'
    paragraphs = [
      `Salut ${name},`,
      "Ton mur est prêt, mais personne n'a encore écrit. C'est souvent le premier message qui lance les autres.",
      "Envoie-le à une seule personne, celle qui te connaît le mieux. Le message est déjà écrit, il te reste à choisir à qui l'envoyer.",
    ]
    cta = { label: 'Envoyer sur WhatsApp', url: whatsapp(`C'est bientôt mon anniversaire ! Tu veux bien être la première personne à écrire sur mon mur ? ${wallUrl}`) }
  } else if (!isForSomeoneElse && messageCount > 0) {
    const one = messageCount === 1
    subject = `Joyeux anniversaire ${name} ! On t'a écrit`
    paragraphs = [
      `Joyeux anniversaire ${name} !`,
      `${messageCount} message${one ? " t'attend" : "s t'attendent"} sur ton mur. Installe-toi bien, et prends le temps de ${one ? 'le' : 'les'} lire.`,
    ]
    cta = { label: 'Voir mon mur', url: wallUrl }
  } else if (!isForSomeoneElse) {
    paragraphs = [
      `Joyeux anniversaire ${name} ! Toute l'équipe hbdwall te souhaite une très belle journée.`,
      "On va beaucoup t'écrire aujourd'hui. Mets ton lien en story ou en réponse aux messages, et garde tous ces mots au même endroit.",
    ]
    cta = { label: 'Partager mon mur', url: whatsapp(`C'est mon anniversaire ! Laisse-moi un petit mot sur mon mur → ${wallUrl}`) }
  }

  const text = [...paragraphs, `${cta.label} : ${cta.url}`, `Le mur : ${wallUrl}`, `Ne plus recevoir ces emails : ${unsubscribeUrl}`].join('\n\n')
  const html = `<!DOCTYPE html><html lang="fr"><body style="margin:0;padding:24px;background:#fff8ec;font-family:Arial,sans-serif;color:#111">
<div style="max-width:480px;margin:0 auto;background:#fff;border:2px solid #111;border-radius:16px;padding:28px">
${paragraphs.map(p => `<p style="font-size:16px;line-height:1.5;margin:0 0 16px">${escapeHtml(p)}</p>`).join('\n')}
<p style="margin:24px 0"><a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:999px">${escapeHtml(cta.label)}</a></p>
<p style="font-size:14px;margin:0"><a href="${escapeHtml(wallUrl)}" style="color:#111">${escapeHtml(wallUrl)}</a></p>
</div>
<p style="max-width:480px;margin:16px auto 0;font-size:12px;color:#555;text-align:center">Tu reçois ce rappel car tu as créé un mur sur hbdwall. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#555">Ne plus recevoir ces emails</a></p>
</body></html>`
  return { subject, text, html }
}
