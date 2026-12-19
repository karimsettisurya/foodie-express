import { ApiError } from '../utils/ApiError.js'

const transitions = {
  placed:['preparing','cancelled'], preparing:['out_for_delivery'],
  out_for_delivery:['delivered'], delivered:[], cancelled:[]
}
export function checkTransition(from,to) {
  if (!transitions[from]?.includes(to)) throw new ApiError(422,'Invalid order transition')
}
export function priceOrder(lines,menu) {
  if (!lines.length || lines.length>100) throw new ApiError(400,'Choose 1–100 dishes')
  const prices = new Map(menu.map(item=>[String(item._id),item]))
  const seen = new Set()
  const items = lines.map(({menuItemId,quantity})=>{
    if (seen.has(menuItemId) || !Number.isInteger(quantity) || quantity<1 || quantity>20)
      throw new ApiError(400,'Choose each item once with quantity 1–20')
    seen.add(menuItemId)
    const item = prices.get(menuItemId)
    if (!item?.available) throw new ApiError(422,'An item is no longer available. Refresh your cart.')
    return {menuItemId,quantity,name:item.name,unitPricePaise:item.pricePaise}
  })
  const subtotalPaise = items.reduce((sum,line)=>sum+line.unitPricePaise*line.quantity,0)
  const taxPaise = Math.round(subtotalPaise/20)
  const deliveryFeePaise = 4000
  return {items,subtotalPaise,taxPaise,deliveryFeePaise,totalPaise:subtotalPaise+taxPaise+deliveryFeePaise}
}
