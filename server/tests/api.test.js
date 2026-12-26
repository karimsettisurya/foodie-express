import { beforeAll, afterAll, test, expect, jest } from '@jest/globals'
import { randomBytes, randomUUID } from 'node:crypto'
import request from 'supertest'
import mongoose from 'mongoose'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { User } from '../src/models/User.js'
import { Order } from '../src/models/Order.js'

jest.setTimeout(60000)
let db, app, customer, other, admin, dish
const credentials = {
  email: 'customer@example.test',
  password: 'demo-test-only',
}
let expectedPricePaise = 10000
const body = () => ({
  requestKey: randomUUID(),
  items: [{ menuItemId: dish._id, expectedPricePaise, quantity: 2 }],
  deliveryAddress: {
    line1: '10 Park Road',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
  },
  phone: '9876543210',
  paymentMethod: 'cod',
})
async function register(email) {
  const agent = request.agent(app).set('X-Foodie-Request', '1')
  const res = await agent
    .post('/api/auth/register')
    .send({ ...credentials, email, name: 'Sam' })
    .expect(201)
  expect(res.body.data.role).toBe('customer')
  expect(res.text).not.toContain('passwordHash')
  return agent
}
beforeAll(async () => {
  process.env.MONGOMS_RUNTIME_DOWNLOAD = 'false'
  for (const key of [
    'ERROR_WEBHOOK',
    'STORAGE_KEY',
    'STORAGE_URL',
    'MAIL_API_KEY',
    'MAIL_FROM',
  ])
    delete process.env[key]
  process.env.RENDER = 'false'
  db = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  Object.assign(process.env, {
    NODE_ENV: 'test',
    MONGO_URI: db.getUri(),
    JWT_SECRET: randomBytes(32).toString('hex'),
    CLIENT_ORIGIN: 'http://localhost:5173',
    PORT: '4000',
  })
  await mongoose.connect(db.getUri())
  app = (await import('../src/app.js')).app
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()))
  customer = await register(credentials.email)
  other = await register('other@example.test')
  admin = await register('admin@example.test')
  await User.updateOne({ email: 'admin@example.test' }, { role: 'admin' })
  const cat = await admin
    .post('/api/categories')
    .send({ name: 'Rice' })
    .expect(201)
  const res = await admin
    .post('/api/menu')
    .send({
      category: cat.body.data._id,
      name: 'Pulao',
      isVeg: true,
      pricePaise: 10000,
    })
    .expect(201)
  dish = res.body.data
})
afterAll(async () => {
  await mongoose.disconnect()
  await db?.stop()
})
test('session, roles and logout', async () => {
  const agent = request.agent(app).set('X-Foodie-Request', '1')
  await agent.get('/api/auth/me').expect(401)
  await agent
    .post('/api/auth/register')
    .send({ ...credentials, name: 'Admin', role: 'admin' })
    .expect(400)
  await agent
    .post('/api/auth/register')
    .send({ ...credentials, name: 'Duplicate' })
    .expect(409)
  await agent.post('/api/auth/login').send(credentials).expect(200)
  await agent.get('/api/auth/me').expect(200)
  await agent.post('/api/menu').send({}).expect(403)
  await agent.get('/api/admin/dashboard').expect(403)
  await agent.post('/api/auth/logout').expect(200)
  await agent.get('/api/auth/me').expect(401)
  await customer.post('/api/auth/login').send(credentials).expect(200)
})
test('menu filters and occupied category', async () => {
  const result = await request(app)
    .get('/api/menu?q=ula&isVeg=true&sort=price_asc&limit=1')
    .expect(200)
  expect(result.body.pagination.total).toBe(1)
  await admin.delete('/api/categories/' + dish.category).expect(409)
})
test('rejects client prices, missing and unavailable items', async () => {
  const post = (payload) => customer.post('/api/orders').send(payload)
  await post({ ...body(), paymentMethod: 'card' }).expect(400)
  await post({ ...body(), totalPaise: 1 }).expect(400)
  const input = body()
  input.items[0].pricePaise = 1
  await post(input).expect(400)
  await post({
    ...body(),
    items: [
      {
        menuItemId: new mongoose.Types.ObjectId(),
        expectedPricePaise,
        quantity: 1,
      },
    ],
  }).expect(422)
  await admin
    .patch('/api/menu/' + dish._id)
    .send({ available: false })
    .expect(200)
  await post(body()).expect(422)
  await admin
    .patch('/api/menu/' + dish._id)
    .send({ available: true })
    .expect(200)
})
const create = async () =>
  (await customer.post('/api/orders').send(body()).expect(201)).body.data
const update = (id, status) =>
  admin.patch('/api/admin/orders/' + id + '/status').send({ status })
test('scopes orders and preserves prices through delivery', async () => {
  const order = await create()
  const url = '/api/orders/' + order._id
  expect(order.totalPaise).toBe(25000)
  await other.get(url).expect(404)
  await other.patch(url + '/cancel').expect(404)
  await admin
    .patch('/api/menu/' + dish._id)
    .send({ pricePaise: 9000 })
    .expect(200)
  expect((await customer.get(url)).body.data.items[0].unitPricePaise).toBe(
    10000,
  )
  await update(order._id, 'delivered').expect(422)
  await update(order._id, 'preparing').expect(200)
  await customer.patch(url + '/cancel').expect(422)
  await update(order._id, 'out_for_delivery').expect(200)
  await update(order._id, 'delivered').expect(200)
  await update(order._id, 'cancelled').expect(422)
  expectedPricePaise = 9000
  const cancelled = await create()
  await customer.patch('/api/orders/' + cancelled._id + '/cancel').expect(200)
  const { data } = (await admin.get('/api/admin/dashboard').expect(200)).body
  expect(data.revenuePaise).toBe(25000)
  expect(data.ordersByStatus.cancelled).toBe(1)
  expect(data.topItems[0].quantity).toBe(2)
  expect(data.revenueByDay).toHaveLength(7)
  expect(
    data.revenueByDay.reduce((sum, row) => sum + row.revenuePaise, 0),
  ).toBe(25000)
  const today = data.revenueByDay.at(-1).date
  const midnight = Date.parse(today + 'T00:00:00+05:30')
  await Order.updateOne(
    { _id: order._id },
    { deliveredAt: new Date(midnight - 1) },
  )
  const days = (await admin.get('/api/admin/dashboard').expect(200)).body.data
    .revenueByDay
  expect(days.at(-2).revenuePaise).toBe(25000)
  expect(days.at(-1).revenuePaise).toBe(0)
})
test('only one concurrent transition succeeds', async () => {
  const order = await create()
  const results = await Promise.all([
    update(order._id, 'preparing'),
    customer.patch('/api/orders/' + order._id + '/cancel'),
  ])
  expect(results.map((r) => r.status).sort()).toEqual([200, 422])
  expect((await Order.findById(order._id)).history).toHaveLength(2)
})

test('writes require a non-simple header and reject untrusted origins', async () => {
  await request(app).post('/api/auth/login').send(credentials).expect(403)
  await customer
    .post('/api/auth/logout')
    .set('Origin', 'https://other.invalid')
    .expect(403)
})
test('logout and password changes revoke copied cookies', async () => {
  const agent = request.agent(app).set('X-Foodie-Request', '1')
  for (const action of ['logout', 'password']) {
    const login = await agent
      .post('/api/auth/login')
      .send({ ...credentials, email: 'other@example.test' })
      .expect(200)
    await agent
      .post('/api/auth/' + action)
      .send({ current: credentials.password, password: 'changed-test-only' })
      .expect(200)
    await request(app)
      .get('/api/auth/me')
      .set('Cookie', login.headers['set-cookie'][0].split(';')[0])
      .expect(401)
  }
})

test('checkout retries converge, mismatched keys and stale price fail', async () => {
  const payload = body()
  const post = (data) => customer.post('/api/orders').send(data)
  const [a, b] = await Promise.all([
    post(payload).expect(201),
    post(payload).expect(201),
  ])
  expect(a.body.data._id).toBe(b.body.data._id)
  expect(await Order.countDocuments({ requestKey: payload.requestKey })).toBe(1)
  await post({ ...payload, phone: '9876543211' }).expect(409)
  const stale = body()
  stale.items[0].expectedPricePaise++
  await post(stale).expect(409)
  expect(await Order.countDocuments({ requestKey: stale.requestKey })).toBe(0)
})
test('concurrent category deletion and creation cannot leave an orphan', async () => {
  const {
    body: { data: cat },
  } = await admin.post('/api/categories').send({ name: 'Race' }).expect(201)
  const results = await Promise.all([
    admin.delete('/api/categories/' + cat._id),
    admin
      .post('/api/menu')
      .send({ name: 'Test', pricePaise: 100, category: cat._id, isVeg: true }),
  ])
  expect([
    [200, 404],
    [409, 201],
  ]).toContainEqual(results.map((r) => r.status))
})

test('profile, one-use email verification and password recovery', async () => {
  const { inbox } = await import('../src/services/mail.js')
  const email = 'profile@example.test',
    agent = await register(email)
  const addresses = [
    { label: 'Home', ...body().deliveryAddress, phone: body().phone },
  ]
  await agent
    .put('/api/auth/profile')
    .send({ name: 'Pat', addresses, role: 'admin' })
    .expect(400)
  await agent
    .put('/api/auth/profile')
    .send({ name: 'Pat', addresses })
    .expect(200)
  await agent.post('/api/auth/verification').expect(200)
  const token = inbox.get(email).split('=')[1]
  await agent.post('/api/auth/verify').send({ token }).expect(200)
  await agent.post('/api/auth/verify').send({ token }).expect(400)
  expect((await agent.get('/api/auth/profile')).body.data).toMatchObject({
    verified: true,
    addresses,
  })
  await agent.post('/api/auth/forgot').send({ email }).expect(200)
  const reset = {
    token: inbox.get(email).split('=')[1],
    password: 'replacement-test',
  }
  await agent.post('/api/auth/reset').send(reset).expect(200)
  await agent.post('/api/auth/reset').send(reset).expect(400)
  await agent.get('/api/auth/me').expect(401)
})

test('staff handles orders only, settings gate checkout, admin actions are audited', async () => {
  const email = 'staff@example.test',
    staff = await register(email)
  await User.updateOne({ email }, { role: 'staff' })
  await staff.get('/api/admin/dashboard').expect(403)
  await staff.post('/api/menu').expect(403)
  await staff.get('/api/admin/audit').expect(403)
  const order = await create()
  await staff.get('/api/admin/orders?q=' + order._id.slice(-6)).expect(200)
  await staff
    .patch('/api/admin/orders/' + order._id + '/status')
    .send({ status: 'preparing' })
    .expect(200)
  const policy = {
    paused: true,
    opens: '00:00',
    closes: '00:00',
    pins: ['500001'],
  }
  await admin.put('/api/admin/store').send(policy).expect(200)
  await customer.post('/api/orders').send(body()).expect(409)
  await admin
    .put('/api/admin/store')
    .send({ ...policy, paused: false })
    .expect(200)
  await customer.post('/api/orders').send(body()).expect(422)
  await admin
    .put('/api/admin/store')
    .send({ ...policy, paused: false, pins: [] })
    .expect(200)
  const log = await admin.get('/api/admin/audit').expect(200)
  expect(log.body.data.some((e) => e.action === 'order.preparing')).toBe(true)
  const { default: sharp } = await import('sharp')
  const png = await sharp({
    create: { width: 8, height: 8, channels: 3, background: 'red' },
  })
    .png()
    .toBuffer()
  const { body: result } = await admin
    .post('/api/admin/images')
    .type('image/png')
    .send(png)
    .expect(201)
  await customer.get(result.data).expect('Content-Type', /webp/).expect(200)
})

test('order change stream emits only a refresh signal to the owner', async () => {
  const { startEvents, stopEvents, subscribe } =
    await import('../src/services/events.js')
  const { EventEmitter } = await import('node:events')
  const res = new EventEmitter()
  res.set = () => {}
  res.end = () => res.emit('close')
  const signal = new Promise((resolve) => {
    res.write = (msg) => {
      if (msg.startsWith('data:')) resolve(msg)
    }
  })
  const user = await User.findOne({ email: credentials.email })
  startEvents()
  try {
    subscribe({ user }, res)
    await new Promise((resolve) => setTimeout(resolve, 500))
    await Order.updateOne(
      { user: user.id },
      { $currentDate: { updatedAt: true } },
      { timestamps: false },
    )
    expect(await signal).toBe('data: refresh\n\n')
  } finally {
    await stopEvents()
  }
}, 15000)

test('readiness, correlation, bounded categories and repeatable migration', async () => {
  const live = await request(app)
    .get('/health')
    .set('X-Request-ID', 'untrusted')
    .expect(200)
  expect(live.headers['x-request-id']).toMatch(/^[a-f0-9-]{36}$/)
  await request(app).get('/ready').expect(200)
  const result = await request(app).get('/api/categories?limit=1').expect(200)
  expect(result.body.data).toHaveLength(1)
  expect(result.body.pagination.limit).toBe(1)
  await request(app).get('/api/categories?limit=100').expect(400)
  const { migrate } = await import('../src/services/migrate.js')
  await User.collection.updateOne(
    { email: credentials.email },
    { $unset: { sessionVersion: 1 } },
  )
  expect((await migrate()).modifiedCount).toBe(1)
  expect((await migrate()).modifiedCount).toBe(0)
})

test('two handlers share the same atomic counter', async () => {
  const { throttle } = await import('../src/middleware/limit.js')
  const context = { ip: '127.0.0.1' }
  await throttle('small', 1)(context, {}, () => {})
  await expect(
    throttle('small', 1)(context, { set: () => {} }, () => {}),
  ).rejects.toMatchObject({ status: 429 })
})
test('overnight opening hours use India time', async () => {
  const { checkStore } = await import('../src/services/store.js')
  const settings = { opens: '22:00', closes: '02:00', pins: [] }
  expect(() =>
    checkStore(settings, '411001', new Date('2026-01-01T19:00:00Z')),
  ).not.toThrow()
  expect(() =>
    checkStore(settings, '411001', new Date('2026-01-01T10:00:00Z')),
  ).toThrow()
})

test('staff provisioning requires verification and revokes previous sessions', async () => {
  const { appointStaff } = await import('../src/services/store.js')
  const { atomic } = await import('../src/utils/catalogWrite.js')
  const email = 'cook@example.test'
  const cook = await register(email)
  await expect(
    atomic((session) => appointStaff(email, session)),
  ).rejects.toMatchObject({ status: 409 })
  await User.updateOne({ email }, { $set: { verified: true } })
  await atomic((session) => appointStaff(email, session))
  await cook.get('/api/auth/me').expect(401)
  expect((await User.findOne({ email })).role).toBe('staff')
})
