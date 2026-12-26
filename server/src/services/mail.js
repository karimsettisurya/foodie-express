import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

export const inbox = new Map()
export async function deliver(to, purpose, token) {
  const link = env.CLIENT_ORIGIN + '/access#' + purpose + '=' + token
  if (env.NODE_ENV === 'test' || !env.MAIL_API_KEY || !env.MAIL_FROM) {
    if (env.NODE_ENV === 'production')
      throw new ApiError(503, 'Mail unavailable')
    if (inbox.size >= 100) inbox.delete(inbox.keys().next().value)
    inbox.set(to, link)
    return
  }
  const result = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: 'Bearer ' + env.MAIL_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [to],
      subject:
        purpose === 'reset' ? 'Reset your password' : 'Verify your email',
      text: 'Open this Foodie Express link within 30 minutes. ' + link,
    }),
  })
  if (!result.ok) throw new ApiError(503, 'Mail unavailable')
}
