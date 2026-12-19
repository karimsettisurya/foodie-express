import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

let checked = 0, jsx = 0
function scan(dir) {
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    if (['node_modules','dist','coverage'].includes(entry.name)) continue
    const file = join(dir,entry.name)
    if (entry.isDirectory()) { scan(file); continue }
    if (entry.name === 'package.json') JSON.parse(readFileSync(file,'utf8'))
    if (!/\.jsx?$/.test(file)) continue
    if (file.endsWith('.js')) {
      execFileSync(process.execPath,['--check',file])
      checked++
    } else jsx++
    const source = readFileSync(file,'utf8')
    for (const [,path] of source.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g))
      assert(existsSync(join(dirname(file),path)),file+' missing '+path)
  }
}
scan('server')
scan('client')
console.log('Syntax checked',checked,'JS files. Relative imports checked including',jsx,'JSX files. Manifests parsed.')
const {priceOrder,checkTransition} = await import('../server/src/services/order.service.js')
const dish = {_id:'a',name:'Rice',pricePaise:10000,available:true}
const line = {menuItemId:'a',quantity:2}
const order = priceOrder([{...line,price:1}],[dish])
assert.equal(order.totalPaise,25000)
assert.equal(order.taxPaise,1000)
dish.name = 'Changed'
assert.equal(order.items[0].name,'Rice')
for (const quantity of [0,-1,1.5,21]) assert.throws(()=>priceOrder([{...line,quantity}],[dish]),{status:400})
for (const items of [[],[line,line]]) assert.throws(()=>priceOrder(items,[dish]),{status:400})
for (const menu of [[],[{...dish,available:false}]]) assert.throws(()=>priceOrder([line],menu),{status:422})
const steps = ['placed','preparing','out_for_delivery','delivered','cancelled']
for (const [i,from] of steps.entries()) for (const [j,to] of steps.entries()) {
  if ((i<3 && j===i+1) || (i===0 && j===4)) checkTransition(from,to)
  else assert.throws(()=>checkTransition(from,to),{status:422})
}
console.log('Pricing, snapshots, invalid lines and 25 status pairs checked.')
const {cartReducer,totals,restore} = await import('../client/src/context/cart.js')
const add = {type:'add',item:dish}
const two = cartReducer(cartReducer([],add),add)
assert.equal(two[0].quantity,2)
assert.deepEqual(restore(JSON.stringify(two)),two)
assert.deepEqual(restore('invalid'),[])
assert.equal(totals(two).totalPaise,order.totalPaise)
const max = cartReducer(two,{type:'quantity',id:'a',quantity:20})
assert.equal(cartReducer(max,add)[0].quantity,20)
assert.equal(cartReducer(max,{type:'quantity',id:'a',quantity:0})[0].quantity,20)
assert.equal(totals(cartReducer(max,{type:'remove',id:'a'})).totalPaise,0)
assert.deepEqual(cartReducer(two,{type:'clear'}),[])
console.log('Cart persistence, totals, quantity bounds, removal and clearing checked.')
const {catalogWrite} = await import('../server/src/utils/catalogWrite.js')
const events = []
const first = catalogWrite(async()=>{
  events.push('begin')
  await Promise.resolve()
  events.push('end')
  throw new Error('expected')
})
const second = catalogWrite(async()=>events.push('next'))
await Promise.all([assert.rejects(first(),/expected/),second()])
assert.deepEqual(events,['begin','end','next'])
console.log('Catalog write sequencing and failure recovery checked.')
const required = [
  "server/package.json",
  "server/eslint.config.js",
  "server/.prettierrc",
  "server/.env.example",
  "server/src/config/env.js",
  "server/src/config/db.js",
  "server/src/utils/ApiError.js",
  "server/src/utils/asyncHandler.js",
  "server/src/middleware/notFound.js",
  "server/src/middleware/errorHandler.js",
  "server/src/app.js",
  "server/src/server.js",
  "server/src/models/User.js",
  "server/src/models/Category.js",
  "server/src/models/MenuItem.js",
  "server/src/models/Order.js",
  "server/src/seed/seed.js",
  "scripts/verify-offline.mjs",
  "docs/CODE0_LOG.md",
  "server/src/utils/respond.js",
  "server/src/middleware/validate.js",
  "server/src/middleware/auth.js",
  "server/src/middleware/authorize.js",
  "server/src/controllers/auth.js",
  "server/src/routes/auth.js",
  "server/src/utils/list.js",
  "server/src/controllers/category.js",
  "server/src/controllers/menu.js",
  "server/src/routes/menu.js",
  "server/src/services/order.service.js",
  "server/src/controllers/order.js",
  "server/src/routes/order.js",
  "server/src/controllers/dashboard.js",
  "server/src/routes/dashboard.js",
  "server/tests/orders.test.js",
  "server/tests/api.test.js",
  "client/package.json",
  "client/.prettierrc",
  "client/eslint.config.js",
  "client/vite.config.js",
  "client/.env.example",
  "client/index.html",
  "client/src/api/http.js",
  "client/src/context/AuthContext.jsx",
  "client/src/context/cart.js",
  "client/src/context/CartContext.jsx",
  "client/src/routes/ProtectedRoute.jsx",
  "client/src/routes/AdminRoute.jsx",
  "client/src/main.jsx",
  "client/src/App.jsx",
  "client/src/hooks/useData.js",
  "client/src/components/UI.jsx",
  "client/src/components/MenuCard.jsx",
  "client/src/pages/Menu.jsx",
  "client/src/pages/Cart.jsx",
  "client/src/pages/Checkout.jsx",
  "client/src/pages/Login.jsx",
  "client/src/components/OrderTimeline.jsx",
  "client/src/pages/MyOrders.jsx",
  "client/src/pages/OrderDetail.jsx",
  "client/src/styles.css",
  "client/src/pages/admin/AdminDashboard.jsx",
  "client/src/pages/admin/ManageOrders.jsx",
  "client/src/pages/admin/ManageMenu.jsx",
  "client/tests/cart.test.js",
  "client/tests/checkout.test.jsx",
  "server/src/utils/catalogWrite.js",
  ".gitignore",
  "README.md",
  "docs/screenshots/.gitkeep"
]
for (const file of required) assert(existsSync(file),'Missing '+file)
const log = readFileSync('docs/CODE0_LOG.md','utf8')
assert.equal(log.match(/TODO \(I will fill this in\)/g)?.length,10)
console.log('Verified',required.length,'required paths and 10 independent review placeholders.')
