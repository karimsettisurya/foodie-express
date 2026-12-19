import { Order,statuses } from '../models/Order.js'
import { send } from '../utils/respond.js'

const timezone = 'Asia/Kolkata'
const day = 86400000
export async function dashboard(req,res) {
  const now = Date.now()
  const offset = 330*60000
  const start = Math.floor((now+offset)/day)*day-offset-6*day
  const [result] = await Order.aggregate([{$facet:{
    counts:[{$group:{_id:'$status',count:{$sum:1}}}],
    sales:[{$match:{status:'delivered'}},{$group:{_id:null,total:{$sum:'$totalPaise'}}}],
    topItems:[
      {$match:{status:'delivered'}},{$sort:{deliveredAt:-1,_id:-1}},{$unwind:'$items'},
      {$group:{_id:'$items.menuItemId',name:{$first:'$items.name'},quantity:{$sum:'$items.quantity'}}},
      {$sort:{quantity:-1,_id:1}},{$limit:5}
    ],
    days:[
      {$match:{status:'delivered',deliveredAt:{$gte:new Date(start),$lte:new Date(now)}}},
      {$group:{_id:{$dateToString:{date:'$deliveredAt',format:'%Y-%m-%d',timezone}},total:{$sum:'$totalPaise'}}}
    ]
  }}])
  const ordersByStatus = Object.fromEntries(statuses.map(status=>[status,0]))
  for (const row of result.counts) ordersByStatus[row._id] = row.count
  const revenueByDay = Array.from({length:7},(_,i)=>{
    const date = new Date(start+offset+i*day).toISOString().slice(0,10)
    return {date,revenuePaise:result.days.find(row=>row._id===date)?.total ?? 0}
  })
  return send(res,{ordersByStatus,totalOrders:result.counts.reduce((n,row)=>n+row.count,0),
    revenuePaise:result.sales[0]?.total ?? 0,topItems:result.topItems,revenueByDay})
}
