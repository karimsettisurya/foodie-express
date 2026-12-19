import mongoose from 'mongoose'
import { env } from './env.js'
export async function connectDB() {
  await mongoose.connect(env.MONGO_URI, process.env.RENDER === 'true' ? { dbName: 'foodie_express' } : {})
  await Promise.all(Object.values(mongoose.models).map(model=>model.init()))
}
