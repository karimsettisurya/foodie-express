import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { send } from '../utils/respond.js'

const cookie = {
  httpOnly: true,
  sameSite: 'lax',
  secure: env.NODE_ENV === 'production',
  path: '/',
}
const profile = ({ id, email, name, role }) => ({ id, email, name, role })
function session(res, user, status) {
  const token = jwt.sign(
    { sub: user.id, version: user.sessionVersion },
    env.JWT_SECRET,
    { expiresIn: '2h' },
  )
  res.cookie('session', token, { ...cookie, maxAge: 7200000 })
  return send(res, profile(user), status)
}
export async function register(req, res) {
  const { name, email, password } = req.input
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
  })
  return session(res, user, 201)
}
export async function login(req, res) {
  const { email, password } = req.input
  const user = await User.findOne({ email }).select('+passwordHash')
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new ApiError(401, 'Invalid email or password')
  return session(res, user, 200)
}
export const me = (req, res) => send(res, profile(req.user))
export async function logout(req, res) {
  await User.updateOne({ _id: req.user.id }, { $inc: { sessionVersion: 1 } })
  res.clearCookie('session', cookie)
  return send(res, null)
}

export async function password(req, res) {
  const user = await User.findById(req.user.id).select('+passwordHash')
  if (!(await bcrypt.compare(req.input.current, user.passwordHash)))
    throw new ApiError(403, 'Invalid password')
  const changed = await User.updateOne(
    { _id: user.id, passwordHash: user.passwordHash },
    {
      $set: { passwordHash: await bcrypt.hash(req.input.password, 12) },
      $inc: { sessionVersion: 1 },
      $unset: { resetHash: 1, resetUntil: 1 },
    },
  )
  if (!changed.matchedCount) throw new ApiError(409, 'Sign in again')
  res.clearCookie('session', cookie)
  return send(res, null)
}
