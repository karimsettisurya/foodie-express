import '../src/app.js'
import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import { migrate } from '../src/services/migrate.js'
try {
  await connectDB()
  const result = await migrate()
  console.log(
    JSON.stringify({
      event: 'migration_complete',
      updated: result.modifiedCount,
    }),
  )
} catch {
  console.error(
    'Migration failed. Check connectivity, indexes and replica set.',
  )
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
