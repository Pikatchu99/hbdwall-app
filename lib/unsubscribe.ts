import { createHmac, timingSafeEqual } from 'crypto'

export function unsubscribeToken(userId: string) {
  return createHmac('sha256', process.env.SESSION_SECRET!).update(`unsubscribe:${userId}`).digest('hex')
}

export function isValidUnsubscribeToken(userId: string, token: string) {
  const expected = Buffer.from(unsubscribeToken(userId))
  const actual = Buffer.from(token)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
