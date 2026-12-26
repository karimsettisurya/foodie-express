import { startEvents } from './services/events.js'
import { app } from './app.js'
import { connectDB } from './config/db.js'
import { env } from './config/env.js'

try {
  await connectDB()
  startEvents()
  app.listen(env.PORT, (process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1'), () => console.log('API listening on', env.PORT))
} catch (err) {
  console.error('Database connection or index initialization failed', err.name, err.code ?? 'no code', err.codeName ?? '')
  process.exit(1)
}
