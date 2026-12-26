import { Schema, model } from 'mongoose'
export const statuses = [
  'placed',
  'preparing',
  'out_for_delivery',
  'delivered',
  'cancelled',
]
const text = { type: String, required: true, trim: true }
const amount = {
  type: Number,
  required: true,
  min: 0,
  validate: Number.isSafeInteger,
}
const user = { type: Schema.Types.ObjectId, ref: 'User', required: true }
const line = new Schema(
  {
    menuItemId: {
      type: Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true,
    },
    name: text,
    unitPricePaise: amount,
    quantity: {
      type: Number,
      min: 1,
      max: 20,
      required: true,
      validate: Number.isInteger,
    },
  },
  { _id: false },
)
const schema = new Schema(
  {
    user,
    requestKey: { type: String, select: false },
    fingerprint: { type: String, select: false },
    items: {
      type: [line],
      immutable: true,
      validate: (items) => items.length > 0,
    },
    deliveryAddress: {
      line1: text,
      line2: String,
      city: text,
      state: text,
      postalCode: { ...text, match: /^\d{6}$/ },
    },
    phone: text,
    paymentMethod: {
      type: String,
      enum: ['cod'],
      immutable: true,
      required: true,
    },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    subtotalPaise: amount,
    taxPaise: amount,
    deliveryFeePaise: amount,
    totalPaise: amount,
    status: { type: String, enum: statuses, default: 'placed' },
    history: [
      {
        _id: false,
        status: { type: String, enum: statuses, required: true },
        at: { type: Date, default: Date.now },
        changedBy: user,
      },
    ],
    deliveredAt: Date,
  },
  { timestamps: true },
)
schema.index(
  { user: 1, requestKey: 1 },
  {
    unique: true,
    partialFilterExpression: { requestKey: { $type: 'string' } },
  },
)
schema.index({ user: 1, createdAt: -1 })
schema.index({ status: 1, createdAt: -1 })
schema.index({ deliveredAt: 1 })
schema.index({ phone: 1, createdAt: -1 })
schema.index({ createdAt: -1, _id: 1 })
export const Order = model('Order', schema)
