import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { env } from '../config/env.js'

let draining = false
export const drain = () => {
  draining = true
}
export function record(event) {
  if (env.NODE_ENV !== 'test') console.log(JSON.stringify(event))
}
export function monitor(requestId) {
  const event = { event: 'server_error', requestId }
  record(event)
  if (env.NODE_ENV !== 'test' && env.ERROR_WEBHOOK)
    fetch(env.ERROR_WEBHOOK, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(3000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    }).catch(() => record({ event: 'monitor_unavailable', requestId }))
}
export function telemetry(req, res, next) {
  const started = Date.now()
  req.id = randomUUID()
  res.set('X-Request-ID', req.id)
  res.on('finish', () =>
    record({
      event: 'request',
      requestId: req.id,
      method: req.method,
      route:
        req.route?.path instanceof RegExp
          ? 'spa'
          : req.route?.path || 'unmatched',
      status: res.statusCode,
      ms: Date.now() - started,
    }),
  )
  next()
}
export async function ready(req, res) {
  try {
    if (draining || mongoose.connection.readyState !== 1) throw new Error()
    const hello = await mongoose.connection.db
      .admin()
      .command({ hello: 1 }, { timeoutMS: 2000 })
    if (!hello.setName || !hello.isWritablePrimary) throw new Error()
    res.json({ ready: true })
  } catch {
    res.status(503).json({ ready: false })
  }
}
