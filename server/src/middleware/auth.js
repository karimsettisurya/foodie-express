import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

export async function auth(req, res, next) {
  let claims
  try {
    claims = jwt.verify(req.cookies.session, env.JWT_SECRET, {
      algorithms: ['HS256'],
    })
  } catch {
    throw new ApiError(401, 'Please sign in')
  }
  req.user = await User.findById(claims.sub)
  if (!req.user || claims.version !== req.user.sessionVersion)
    throw new ApiError(401, 'Please sign in')
  next()
}
