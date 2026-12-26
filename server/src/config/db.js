import mongoose from 'mongoose'
import { env } from './env.js'
export async function connectDB() {
  await mongoose.connect(
    env.MONGO_URI,
    process.env.RENDER === 'true' ? { dbName: 'foodie_express' } : {},
  )
  const hello = await mongoose.connection.db.admin().command({ hello: 1 })
  if (!hello.setName) throw new Error('MongoDB replica set required')
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
}
