import mongoose from 'mongoose'
import { app } from '../src/app.js'
import { connectDB } from '../src/config/db.js'
import { startEvents, stopEvents } from '../src/services/events.js'
if (
  process.env.NODE_ENV !== 'test' ||
  !process.env.MONGO_URI.startsWith('mongodb://127.0.0.1:')
)
  throw new Error('Only local test databases allowed')
await connectDB()
startEvents()
const server = app.listen(4814, '127.0.0.1', () => process.send('ready'))
process.once('message', async () => {
  await stopEvents()
  server.close()
  await mongoose.disconnect()
  process.disconnect()
})
