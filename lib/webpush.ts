import webpush, { WebPushError } from 'web-push'
import { prisma } from '@/lib/db'

webpush.setVapidDetails(
  process.env.VAPID_MAILTO!,
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!,
)

// Seuls 404 et 410 signifient que l'abonnement n'existe plus. Toute autre erreur
// (réseau, clé VAPID, quota, panne du service push) est journalisée sans rien supprimer.
export async function handlePushError(subscriptionId: string, error: unknown) {
  const statusCode = error instanceof WebPushError ? error.statusCode : undefined
  if (statusCode === 404 || statusCode === 410) {
    // deleteMany : ne lève pas d'erreur si l'abonnement a déjà été supprimé.
    await prisma.pushSubscription.deleteMany({ where: { id: subscriptionId } })
    return
  }
  console.error(`[push] échec d'envoi (abonnement ${subscriptionId}, statut ${statusCode ?? 'aucun'})`, error instanceof Error ? error.message : error)
}

export default webpush
