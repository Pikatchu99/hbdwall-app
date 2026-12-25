import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { isValidUnsubscribeToken } from '@/lib/unsubscribe'

function page(title: string, body: string, status = 200) {
  return new Response(
    `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font-family:Arial,sans-serif;max-width:420px;margin:15vh auto;padding:24px;text-align:center;color:#111"><h1 style="font-size:24px">${title}</h1>${body}</body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Referrer-Policy': 'no-referrer' } }
  )
}

function readUserId(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('u') ?? ''
  const token = req.nextUrl.searchParams.get('t') ?? ''
  return userId && isValidUnsubscribeToken(userId, token) ? userId : null
}

const invalid = () => page('Lien invalide', '<p>Ce lien de désinscription ne fonctionne pas.</p>', 400)

// Le GET ne désinscrit pas : certaines messageries ouvrent les liens automatiquement.
export async function GET(req: NextRequest) {
  if (!readUserId(req)) return invalid()
  return page(
    'Ne plus recevoir nos emails ?',
    '<p>Ton mur et tes messages ne changent pas.</p><form method="post"><button style="background:#111;color:#fff;border:0;border-radius:999px;padding:14px 22px;font-size:16px;cursor:pointer">Confirmer</button></form>'
  )
}

export async function POST(req: NextRequest) {
  const userId = readUserId(req)
  if (!userId) return invalid()
  await prisma.user.updateMany({ where: { id: userId }, data: { remindersOptOut: true } })
  return page("C'est noté", '<p>Tu ne recevras plus de rappels par email.</p>')
}
