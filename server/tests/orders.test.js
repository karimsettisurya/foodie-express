import { test,expect } from '@jest/globals'
import { priceOrder,checkTransition } from '../src/services/order.service.js'
const dish = {_id:'1',name:'Dal',pricePaise:1010,available:true}
const line = {menuItemId:'1',quantity:1}
test('rounds half a paisa up once and ignores a supplied price',()=>{
  expect(priceOrder([{...line,pricePaise:0}],[dish])).toMatchObject({taxPaise:51,totalPaise:5061})
})
test.each([0,21,1.2,'2'])('rejects quantity %p',quantity=>{
  expect(()=>priceOrder([{...line,quantity}],[dish])).toThrow()
})
test('rejects cancellation after preparation begins',()=>{
  expect(()=>checkTransition('preparing','cancelled')).toThrow()
})
