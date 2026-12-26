import '../src/app.js'
import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import { appointStaff } from '../src/services/store.js'
import { atomic } from '../src/utils/catalogWrite.js'
import { z } from 'zod'
try {
  const email = z.string().email().toLowerCase().parse(process.argv[2])
  await connectDB()
  await atomic((session) => appointStaff(email, session))
  console.log('Staff access granted. Sign in again.')
} catch {
  console.error(
    'Provisioning failed. Confirm the email belongs to a verified customer.',
  )
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
