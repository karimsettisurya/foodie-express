import { Router } from 'express'
import { z } from 'zod'
import { randomBytes, createHash } from 'node:crypto'
import bcrypt from 'bcrypt'
import { User } from '../models/User.js'
import { auth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { throttle } from '../middleware/limit.js'
import { address } from './order.js'
import { deliver } from '../services/mail.js'
import { send } from '../utils/respond.js'
import { ApiError } from '../utils/ApiError.js'
import { env } from '../config/env.js'

export const accounts = Router()
const digest = (value) => createHash('sha256').update(value).digest('hex')
const limit = throttle('email', 10)
const token = z.string().regex(/^[a-f0-9]{64}$/)
const password = z
  .string()
  .min(8)
  .refine((v) => Buffer.byteLength(v) <= 72)
const saved = address.extend({
  label: z.string().trim().min(1).max(40),
  phone: z.string().regex(/^(?:\+91)?[6-9]\d{9}$/),
})
const profile = ({ name, email, verified, addresses }) => ({
  name,
  email,
  verified,
  addresses,
})
accounts.get('/profile', auth, (req, res) => send(res, profile(req.user)))
accounts.put(
  '/profile',
  auth,
  validate(
    z
      .object({
        name: z.string().trim().min(1).max(80),
        addresses: z.array(saved).max(8),
      })
      .strict(),
  ),
  async (req, res) => {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: req.input },
      { returnDocument: 'after', runValidators: true },
    )
    send(res, profile(user))
  },
)
const issue = (purpose) => async (req, res) => {
  if (env.NODE_ENV === 'production' && (!env.MAIL_API_KEY || !env.MAIL_FROM))
    throw new ApiError(503, 'Email service unavailable')
  const secret = randomBytes(32).toString('hex')
  const filter =
    purpose === 'verify'
      ? { _id: req.user.id, verified: { $ne: true } }
      : { email: req.input.email }
  const user = await User.findOneAndUpdate(filter, {
    $set: {
      [purpose + 'Hash']: digest(secret),
      [purpose + 'Until']: new Date(Date.now() + 1800000),
    },
  })
  if (user)
    deliver(user.email, purpose, secret).catch(() =>
      console.error('mail_delivery_failed'),
    )
  send(res, null)
}
accounts.post(
  '/forgot',
  limit,
  validate(
    z
      .object({ email: z.string().trim().email().max(254).toLowerCase() })
      .strict(),
  ),
  issue('reset'),
)
accounts.post('/verification', auth, limit, issue('verify'))
const consume = (purpose) => async (req, res) => {
  const hash = purpose + 'Hash',
    until = purpose + 'Until'
  const update =
    purpose === 'verify'
      ? { $set: { verified: true } }
      : {
          $set: { passwordHash: await bcrypt.hash(req.input.password, 12) },
          $inc: { sessionVersion: 1 },
        }
  const result = await User.updateOne(
    { [hash]: digest(req.input.token), [until]: { $gt: new Date() } },
    { ...update, $unset: { [hash]: 1, [until]: 1 } },
  )
  if (!result.matchedCount) throw new ApiError(400, 'Link expired or invalid')
  send(res, null)
}
accounts.post(
  '/reset',
  limit,
  validate(z.object({ token, password }).strict()),
  consume('reset'),
)
accounts.post(
  '/verify',
  limit,
  validate(z.object({ token }).strict()),
  consume('verify'),
)
