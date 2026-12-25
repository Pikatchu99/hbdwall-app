import { NextRequest, NextResponse } from 'next/server'
import { sendReminders } from '@/lib/reminders'

// Rappels J-7, J-3 (mur vide) et jour J. Avec ?dry=1 : compte sans rien envoyer.
export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-cron-secret')
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const dryRun = req.nextUrl.searchParams.get('dry') === '1'
  return NextResponse.json({ ok: true, dryRun, ...(await sendReminders({ dryRun })) })
}
