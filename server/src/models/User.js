import { Schema, model } from 'mongoose'
const schema = new Schema({
  name: { type:String, required:true, trim:true },
  email: { type:String, required:true, lowercase:true, trim:true, unique:true },
  passwordHash: { type:String, required:true, select:false },
  sessionVersion:{type:Number,default:0},
  role: { type:String, enum:['customer','admin'], default:'customer' }
}, { timestamps:true, toJSON:{ transform(doc, result) { delete result.passwordHash } } })
export const User = model('User', schema)
