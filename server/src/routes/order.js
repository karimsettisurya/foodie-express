import { throttle } from '../middleware/limit.js'
import { subscribe } from '../services/events.js'
import { Router } from 'express'
import { z } from 'zod'
import { auth } from '../middleware/auth.js'
import { authorize } from '../middleware/authorize.js'
import { id, validate, validateId } from '../middleware/validate.js'
import { paging } from '../utils/list.js'
import { statuses } from '../models/Order.js'
import { place, list, detail, change } from '../controllers/order.js'

const text = z.string().trim().min(1).max(150)
export const address = z
  .object({
    line1: text,
    line2: z.string().trim().max(150).optional(),
    city: text,
    state: text,
    postalCode: z.string().regex(/^\d{6}$/),
  })
  .strict()
const order = z
  .object({
    requestKey: z.string().uuid(),
    items: z
      .array(
        z
          .object({
            menuItemId: id,
            expectedPricePaise: z.number().int().positive(),
            quantity: z.number().int().min(1).max(20),
          })
          .strict(),
      )
      .min(1)
      .max(100),
    deliveryAddress: address,
    phone: z.string().regex(/^(?:\+91)?[6-9]\d{9}$/),
    paymentMethod: z.literal('cod'),
  })
  .strict()
const customer = authorize('customer')
const admin = authorize('admin', 'staff')
export const orderRoutes = Router()
orderRoutes.get('/events', auth, subscribe)
orderRoutes.post(
  '/orders',
  auth,
  customer,
  throttle('checkout', 120),
  validate(order),
  place,
)
orderRoutes.get('/orders/mine', auth, customer, validate(paging, 'query'), list)
orderRoutes.get('/orders/:id', auth, validateId, detail)
orderRoutes.patch('/orders/:id/cancel', auth, validateId, change('cancelled'))
orderRoutes.get(
  '/admin/orders',
  auth,
  admin,
  validate(
    paging.extend({
      q: z
        .string()
        .trim()
        .regex(/^(?:[a-f0-9]{6}|[a-f0-9]{24}|[0-9]{10})$/i)
        .optional(),
      status: z.enum(statuses).optional(),
    }),
    'query',
  ),
  list,
)
orderRoutes.patch(
  '/admin/orders/:id/status',
  auth,
  admin,
  validateId,
  validate(z.object({ status: z.string().min(1) }).strict()),
  change(),
)
