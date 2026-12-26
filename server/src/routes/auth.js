import { Router } from 'express'
import { throttle } from '../middleware/limit.js'
import { z } from 'zod'
import { auth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { register, login, logout, me, password } from '../controllers/auth.js'

const credentials = z
  .object({
    email: z.string().trim().email().max(254).toLowerCase(),
    password: z
      .string()
      .min(8)
      .refine((s) => Buffer.byteLength(s) <= 72, 'Maximum 72 bytes'),
  })
  .strict()
const limit = throttle('auth')
export const authRoutes = Router()
authRoutes.post(
  '/register',
  limit,
  validate(credentials.extend({ name: z.string().trim().min(1).max(80) })),
  asyncHandler(register),
)
authRoutes.post('/login', limit, validate(credentials), asyncHandler(login))
authRoutes.post('/logout', auth, logout)
authRoutes.get('/me', auth, me)

authRoutes.post(
  '/password',
  limit,
  auth,
  validate(
    z
      .object({
        current: credentials.shape.password,
        password: credentials.shape.password,
      })
      .strict(),
  ),
  password,
)
