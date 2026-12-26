import mongoose from 'mongoose'
import { ApiError } from '../utils/ApiError.js'
import { z } from 'zod'

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
export const policy = z
  .object({
    paused: z.boolean(),
    opens: clock,
    closes: clock,
    pins: z.array(z.string().regex(/^\d{6}$/)).max(500),
  })
  .strict()
export const Store = mongoose.model(
  'Store',
  new mongoose.Schema({
    _id: String,
    paused: { type: Boolean, default: false },
    opens: { type: String, default: '00:00' },
    closes: { type: String, default: '00:00' },
    pins: [String],
  }),
)
const auditSchema = new mongoose.Schema(
  {
    actor: mongoose.Schema.Types.ObjectId,
    action: String,
    target: String,
  },
  { timestamps: true },
)
auditSchema.index({ createdAt: -1, _id: 1 })
export const Audit = mongoose.model('Audit', auditSchema)
export async function audit(req, action, target, session) {
  await new Audit({ actor: req.user.id, action, target: String(target) }).save({
    session,
  })
}
export function checkStore(store, pin, date = new Date()) {
  if (!store) return
  const { paused, opens, closes, pins } = store
  const now = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
  const open =
    opens === closes ||
    (opens < closes
      ? now >= opens && now < closes
      : now >= opens || now < closes)
  if (paused || !open) throw new ApiError(409, 'Ordering is currently closed')
  if (pins.length && !pins.includes(pin))
    throw new ApiError(422, 'Delivery is unavailable for this PIN')
}

export async function appointStaff(email, session) {
  const { User } = await import('../models/User.js')
  const person = await User.findOneAndUpdate(
    { email, verified: true, role: 'customer' },
    { $set: { role: 'staff' }, $inc: { sessionVersion: 1 } },
    { session, returnDocument: 'after' },
  )
  if (!person) throw new ApiError(409, 'Requires a verified customer')
  await new Audit({ action: 'operator.appointStaff', target: person.id }).save({
    session,
  })
}
