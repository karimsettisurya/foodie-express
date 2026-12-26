import mongoose from 'mongoose'
import { startEvents, stopEvents } from './services/events.js'
import { drain, record } from './services/ops.js'
import { app } from './app.js'
import { connectDB } from './config/db.js'
import { env } from './config/env.js'

try {
  await connectDB()
  startEvents()
  const host =
    process.env.RENDER === 'true' || env.SERVE_CLIENT ? '0.0.0.0' : '127.0.0.1'
  const server = app.listen(env.PORT, host, () =>
    record({ event: 'listening', port: env.PORT }),
  )
  let stopping = false
  async function stop() {
    if (stopping) return
    stopping = true
    drain()
    const timer = setTimeout(() => process.exit(1), 25000)
    const closed = new Promise((resolve) => server.close(resolve))
    await stopEvents()
    await closed
    await mongoose.disconnect()
    clearTimeout(timer)
    record({ event: 'stopped' })
  }
  for (const signal of ['SIGTERM', 'SIGINT'])
    process.once(signal, () => stop().catch(() => process.exit(1)))
} catch {
  record({ event: 'startup_failed' })
  process.exit(1)
}
