import { ApiError } from '../utils/ApiError.js'
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  let issue = error
  if (error.code === 11000) issue = new ApiError(409, 'Record already exists')
  if (!(error instanceof ApiError) && (['ValidationError','CastError'].includes(error.name) || error.status === 400))
    issue = new ApiError(400, 'Invalid request')
  if (error.status === 413) issue = new ApiError(413, 'Request too large')
  if (!(issue instanceof ApiError)) {
    console.error('Unexpected server error', error.name)
    issue = new ApiError(500, 'Internal server error')
  }
  res.status(issue.status).json({ success:false, message:issue.message, errors:issue.errors })
}
