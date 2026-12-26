import { Schema, model } from 'mongoose'
const schema = new Schema(
  {
    category: { type: Schema.Types.ObjectId, required: true, ref: 'Category' },
    name: { type: String, required: true, trim: true },
    pricePaise: {
      type: Number,
      min: 1,
      max: 10000000,
      validate: Number.isSafeInteger,
      required: true,
    },
    isVeg: { type: Boolean, required: true },
    available: { type: Boolean, default: true },
    description: String,
    imageUrl: String,
  },
  { timestamps: true },
)
schema.index({ category: 1, pricePaise: 1 })
schema.index({ name: 1, _id: 1 })
schema.index({ name: 'text' })
export const MenuItem = model('MenuItem', schema)
