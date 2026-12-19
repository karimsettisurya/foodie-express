import { z } from 'zod'
import { ApiError } from '../utils/ApiError.js'
export const id = z.string().regex(/^[a-f0-9]{24}$/i).transform(s=>s.toLowerCase())
export const validate = (schema,source='body') => (req,res,next) => {
  const result = schema.safeParse(req[source])
  if (!result.success) return next(new ApiError(400,'Validation failed',
    result.error.issues.map(issue=>({field:issue.path.join('.'),message:issue.message}))))
  req.input = result.data
  next()
}
export const validateId = (req,res,next) => {
  if (!id.safeParse(req.params.id).success) return next(new ApiError(400,'Invalid ID'))
  next()
}
