import { app } from './app.js'
import { connectDB } from './config/db.js'
import { env } from './config/env.js'

try {
  await connectDB()
  app.listen(env.PORT, (process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1'), () => console.log('API listening on', env.PORT))
} catch {
  console.error('Database connection or index initialization failed')
  process.exit(1)
}
