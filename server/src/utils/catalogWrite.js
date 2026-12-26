import mongoose from 'mongoose'
import { send } from './respond.js'

// A write to this singleton forces concurrent catalog edits and checkout to
// conflict. The driver retries with a fresh snapshot before we send a response.
const Fence = mongoose.model('Fence',new mongoose.Schema({_id:String,revision:Number}))
export async function atomic(work) {
  await Fence.updateOne({_id:'catalog'},{$setOnInsert:{revision:0}},{upsert:true})
  return mongoose.connection.transaction(async session=>{
    await Fence.updateOne({_id:'catalog'},{$inc:{revision:1}},{session})
    return work(session)
  },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}})
}
export const catalogWrite = handler => async (req,res)=>{
  const result = await atomic(session=>handler(req,session))
  return send(res,result,req.method==='POST'?201:200)
}
