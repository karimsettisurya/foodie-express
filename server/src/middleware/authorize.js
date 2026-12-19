import { ApiError } from '../utils/ApiError.js'
export const authorize = role => (req,res,next) =>
  req.user.role === role ? next() : next(new ApiError(403,'Access denied'))
