import mongoose from 'mongoose'
import { User } from '../models/User.js'
export async function migrate() {
  // Additive only. Preserve historic orders and indexes on rollback.
  for (const model of Object.values(mongoose.models))
    await model.createIndexes()
  return User.updateMany(
    { sessionVersion: { $exists: false } },
    { $set: { sessionVersion: 0 } },
    { timestamps: false },
  )
}
