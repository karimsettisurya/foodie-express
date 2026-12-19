import { Order } from '../models/Order.js'
import { MenuItem } from '../models/MenuItem.js'
import { priceOrder,checkTransition } from '../services/order.service.js'
import { found,paginate } from '../utils/list.js'
import { send } from '../utils/respond.js'
import { ApiError } from '../utils/ApiError.js'

const visible = req => req.user.role==='admin' ? {} : {user:req.user._id}
export async function place(req,res) {
  const {items,...details} = req.input
  const menu = await MenuItem.find({_id:{$in:items.map(line=>line.menuItemId)}}).lean()
  const order = await Order.create({...details,...priceOrder(items,menu),user:req.user._id,
    history:[{status:'placed',changedBy:req.user._id}]})
  return send(res,order,201)
}
export function list(req,res) {
  const filter = visible(req)
  if (req.input.status) filter.status = req.input.status
  return paginate(res,Order,filter,req.input)
}
export async function detail(req,res) {
  return send(res,found(await Order.findOne({_id:req.params.id,...visible(req)})))
}
export const change = target => async (req,res) => {
  const status = target || req.input.status
  const filter = {_id:req.params.id,...visible(req)}
  const current = found(await Order.findOne(filter).select('status'))
  checkTransition(current.status,status)
  const at = new Date()
  const update = {status}
  if (status==='delivered') update.deliveredAt = at
  const order = await Order.findOneAndUpdate({...filter,status:current.status},
    {$set:update,$push:{history:{status,at,changedBy:req.user._id}}},
    {new:true,runValidators:true})
  if (!order) throw new ApiError(422,'Status changed. Refresh the order.')
  return send(res,order)
}
