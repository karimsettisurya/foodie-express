import { Schema, model } from 'mongoose'
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },
    passwordHash: { type: String, required: true, select: false },
    verified: { type: Boolean, default: false },
    resetHash: { type: String, select: false },
    resetUntil: Date,
    verifyHash: { type: String, select: false },
    verifyUntil: Date,
    addresses: {
      type: [
        {
          label: String,
          line1: String,
          line2: String,
          city: String,
          state: String,
          postalCode: String,
          phone: String,
        },
      ],
      default: [],
    },
    sessionVersion: { type: Number, default: 0 },
    role: {
      type: String,
      enum: ['customer', 'admin', 'staff'],
      default: 'customer',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, result) {
        delete result.passwordHash
      },
    },
  },
)
export const User = model('User', schema)
