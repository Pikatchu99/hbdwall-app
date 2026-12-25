const FROM = 'hbdwall <bonjour@hbdwall.xyz>'

/** Sans RESEND_API_KEY, aucun email ne part : seules les notifications push sont envoyées. */
export function isEmailConfigured() {
  return !!process.env.RESEND_API_KEY
}

/** Envoie un email via Resend. Lève une erreur si l'envoi est refusé. */
export async function sendEmail(opts: {
  to: string
  subject: string
  html: string
  text: string
  unsubscribeUrl: string
  idempotencyKey: string
}) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': opts.idempotencyKey,
    },
    body: JSON.stringify({
      from: FROM,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      headers: {
        'List-Unsubscribe': `<${opts.unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Resend a répondu ${res.status}`)
}
