import { Schema, model } from 'mongoose'
const schema = new Schema({
  name:{ type:String, required:true, trim:true },
  normalizedName:{ type:String, required:true, unique:true, select:false },
  description:String
}, { timestamps:true })
schema.pre('validate', function () { this.normalizedName = this.name?.toLowerCase() })
export const Category = model('Category',schema)
