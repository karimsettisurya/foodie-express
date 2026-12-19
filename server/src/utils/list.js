import { z } from 'zod'
import { ApiError } from './ApiError.js'
import { send } from './respond.js'
export const paging = z.object({
  page:z.coerce.number().int().min(1).max(100000).default(1),
  limit:z.coerce.number().int().min(1).max(50).default(12)
}).strict()
export async function paginate(res,model,filter,{page,limit},sort={createdAt:-1}) {
  const [records,total] = await Promise.all([
    model.find(filter).sort({...sort,_id:1}).skip((page-1)*limit).limit(limit),
    model.countDocuments(filter)
  ])
  return send(res,records,200,{page,limit,total,pages:Math.ceil(total/limit)})
}
export function found(doc) {
  if (!doc) throw new ApiError(404,'Record not found')
  return doc
}
