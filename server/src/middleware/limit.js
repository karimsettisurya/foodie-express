import { Schema, model } from 'mongoose'
import { createHmac } from 'node:crypto'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

const Counter = model(
  'Counter',
  new Schema({
    _id: String,
    hits: Number,
    until: { type: Date, expires: 0 },
  }),
)
export function throttle(scope, max = 30) {
  return async (req, res, next) => {
    const period = 900000
    const slot = Math.floor(Date.now() / period)
    const key = createHmac('sha256', env.JWT_SECRET)
      .update([scope, slot, req.ip].join('|'))
      .digest('hex')
    const until = new Date((slot + 1) * period)
    const row = await Counter.findOneAndUpdate(
      { _id: key },
      { $inc: { hits: 1 }, $setOnInsert: { until } },
      { upsert: true, returnDocument: 'after' },
    )
    if (row.hits > max) {
      res.set(
        'Retry-After',
        String(Math.max(1, Math.ceil((until - Date.now()) / 1000))),
      )
      throw new ApiError(429, 'Too many attempts. Try again later.')
    }
    next()
  }
}
