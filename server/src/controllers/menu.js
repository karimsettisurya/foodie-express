import { Category } from '../models/Category.js'
import { MenuItem } from '../models/MenuItem.js'
import { found, paginate } from '../utils/list.js'
import { send } from '../utils/respond.js'

export async function menu(req, res) {
  const { category, isVeg, q, sort } = req.input
  const filter = {}
  if (category) filter.category = category
  if (isVeg !== undefined) filter.isVeg = isVeg === 'true'
  if (q)
    filter.name = {
      $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      $options: 'i',
    }
  const order = sort
    ? { pricePaise: sort === 'price_asc' ? 1 : -1 }
    : { name: 1 }
  return paginate(res, MenuItem, filter, req.input, order)
}
export async function item(req, res) {
  return send(res, found(await MenuItem.findById(req.params.id)))
}
export async function saveItem(req, session) {
  if (req.input.category)
    found(await Category.exists({ _id: req.input.category }).session(session))
  const current = req.params.id
    ? found(await MenuItem.findById(req.params.id).session(session))
    : new MenuItem()
  current.set(req.input)
  await current.save({ session })
  return current
}
export async function deleteItem(req, session) {
  found(await MenuItem.findByIdAndDelete(req.params.id).session(session))
  return null
}
