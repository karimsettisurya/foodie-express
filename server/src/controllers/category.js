import { Category } from '../models/Category.js'
import { MenuItem } from '../models/MenuItem.js'
import { ApiError } from '../utils/ApiError.js'
import { found } from '../utils/list.js'
import { send } from '../utils/respond.js'

export async function categories(req,res) {
  return send(res,await Category.find().sort({name:1}))
}
export async function saveCategory(req,session) {
  const current = req.params.id ? found(await Category.findById(req.params.id).session(session)) : new Category()
  current.set(req.input)
  await current.save({session})
  return current
}
export async function deleteCategory(req,session) {
  if (await MenuItem.exists({category:req.params.id}).session(session)) throw new ApiError(409,'Move or remove the category items first')
  found(await Category.findByIdAndDelete(req.params.id).session(session))
  return null
}
