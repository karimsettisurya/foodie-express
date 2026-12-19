import { test,expect } from 'vitest'
import { cartReducer,totals,restore } from '../src/context/cart.js'
const item = {_id:'a',name:'Paratha',available:true,pricePaise:10000}
const add = {type:'add',item}
test('cart updates quantities, estimates and persistence',()=>{
  const lines = cartReducer(cartReducer([],add),add)
  expect(lines[0].quantity).toBe(2)
  expect(restore(JSON.stringify(lines))).toEqual(lines)
  expect(restore('bad data')).toEqual([])
  expect(totals(lines)).toEqual({subtotalPaise:20000,taxPaise:1000,deliveryFeePaise:4000,totalPaise:25000})
  const full = cartReducer(lines,{type:'quantity',id:'a',quantity:20})
  expect(cartReducer(full,add)[0].quantity).toBe(20)
  expect(cartReducer(full,{type:'quantity',id:'a',quantity:0})).toEqual(full)
  expect(cartReducer(full,{type:'remove',id:'a'})).toEqual([])
  expect(totals([]).totalPaise).toBe(0)
})
