import { Store, checkStore, audit } from '../services/store.js'
import { createHash } from 'node:crypto'
import { atomic } from '../utils/catalogWrite.js'
import { Order } from '../models/Order.js'
import { MenuItem } from '../models/MenuItem.js'
import { priceOrder, checkTransition } from '../services/order.service.js'
import { found, paginate } from '../utils/list.js'
import { send } from '../utils/respond.js'
import { ApiError } from '../utils/ApiError.js'

const visible = (req) =>
  ['admin', 'staff'].includes(req.user.role) ? {} : { user: req.user._id }
export async function place(req, res) {
  const { items, requestKey, ...details } = req.input
  const user = req.user._id
  const fingerprint = createHash('sha256')
    .update(JSON.stringify(req.input))
    .digest('hex')
  const id = await atomic(async (session) => {
    const prior = await Order.findOne({ user, requestKey })
      .select('+fingerprint')
      .session(session)
    if (prior) {
      if (prior.fingerprint !== fingerprint)
        throw new ApiError(409, 'Order key already used for different details')
      return prior._id
    }
    checkStore(
      await Store.findById('main').session(session),
      details.deliveryAddress.postalCode,
    )
    const menu = await MenuItem.find({
      _id: { $in: items.map((line) => line.menuItemId) },
    })
      .session(session)
      .lean()
    const priced = priceOrder(items, menu)
    if (
      priced.items.some(
        (line, i) => line.unitPricePaise !== items[i].expectedPricePaise,
      )
    )
      throw new ApiError(
        409,
        'Prices changed. Review the updated total and confirm again.',
      )
    const order = new Order({
      ...details,
      ...priced,
      user,
      requestKey,
      fingerprint,
      history: [{ status: 'placed', changedBy: user }],
    })
    await order.save({ session })
    return order._id
  })
  return send(res, await Order.findById(id), 201)
}
export function list(req, res) {
  const filter = visible(req)
  const q = req.input.q
  if (q?.length === 24) filter._id = q
  if (q?.length === 10) filter.phone = { $in: [q, '+91' + q] }
  if (q?.length === 6)
    filter.$expr = {
      $eq: [{ $substrBytes: [{ $toString: '$_id' }, 18, 6] }, q.toLowerCase()],
    }
  if (req.input.status) filter.status = req.input.status
  return paginate(res, Order, filter, req.input)
}
export async function detail(req, res) {
  return send(
    res,
    found(await Order.findOne({ _id: req.params.id, ...visible(req) })),
  )
}
export const change = (target) => async (req, res) => {
  const status = target || req.input.status
  const filter = { _id: req.params.id, ...visible(req) }
  const order = await atomic(async (session) => {
    const current = found(
      await Order.findOne(filter).select('status').session(session),
    )
    checkTransition(current.status, status)
    const at = new Date()
    const update = { status }
    if (status === 'delivered') update.deliveredAt = at
    const order = await Order.findOneAndUpdate(
      { ...filter, status: current.status },
      {
        $set: update,
        $push: { history: { status, at, changedBy: req.user._id } },
      },
      { returnDocument: 'after', runValidators: true, session },
    )
    if (!order) throw new ApiError(422, 'Status changed. Refresh the order.')
    if (req.user.role !== 'customer')
      await audit(req, 'order.' + status, order.id, session)
    return order
  })
  return send(res, order)
}
