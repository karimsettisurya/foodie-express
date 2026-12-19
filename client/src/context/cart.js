export const money = value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value/100)
export function totals(lines) {
  const subtotalPaise = lines.reduce((sum,item)=>sum+item.quantity*item.pricePaise,0)
  const taxPaise = Math.round(subtotalPaise/20)
  const deliveryFeePaise = lines.length ? 4000 : 0
  return {subtotalPaise,taxPaise,deliveryFeePaise,totalPaise:subtotalPaise+taxPaise+deliveryFeePaise}
}
export function cartReducer(lines,{type,item,id,quantity}) {
  if (type==='clear') return []
  if (type==='remove') return lines.filter(line=>line._id!==id)
  if (type==='quantity' && Number.isInteger(quantity) && quantity>=1 && quantity<=20)
    return lines.map(line=>line._id===id?{...line,quantity}:line)
  if (type==='add' && item.available) {
    if (lines.some(line=>line._id===item._id))
      return lines.map(line=>line._id===item._id?{...item,quantity:Math.min(20,line.quantity+1)}:line)
    if (lines.length<100) return [...lines,{...item,quantity:1}]
  }
  if (type==='refresh') return lines.map(line=>line._id===item._id?{...item,quantity:line.quantity}:line)
  return lines
}
export function restore(raw) {
  try {
    const list = JSON.parse(raw)
    if (Array.isArray(list) && list.length<=100 && list.every(line=>
      typeof line._id==='string' && typeof line.name==='string' && Number.isSafeInteger(line.pricePaise) &&
      line.pricePaise>0 && Number.isInteger(line.quantity) && line.quantity>=1 && line.quantity<=20)) return list
  } catch { return [] }
  return []
}
