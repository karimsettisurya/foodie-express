import { test, expect } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import { fork } from 'node:child_process'
import { once } from 'node:events'
let db, server, stopEvents, secondary
const password = randomBytes(24).toString('hex')
test.beforeAll(async () => {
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
    RENDER: 'false',
    SERVE_CLIENT: 'true',
    MONGO_URI: db.getUri(),
    CLIENT_ORIGIN: 'http://127.0.0.1:4813',
    JWT_SECRET: randomBytes(32).toString('hex'),
  })
  const { app } = await import('../src/app.js')
  const { connectDB } = await import('../src/config/db.js')
  const events = await import('../src/services/events.js')
  await connectDB()
  events.startEvents()
  stopEvents = events.stopEvents
  secondary = fork(new URL('./instance.mjs', import.meta.url), [], {
    env: { ...process.env, CLIENT_ORIGIN: 'http://127.0.0.1:4814' },
  })
  await Promise.race([
    once(secondary, 'message'),
    once(secondary, 'exit').then(() => {
      throw new Error('Secondary exited')
    }),
  ])
  const category = await mongoose.model('Category').create({ name: 'Mains' })
  await mongoose.model('MenuItem').create({
    category: category.id,
    name: 'Dal',
    pricePaise: 10000,
    isVeg: true,
  })
  await mongoose.model('User').create({
    name: 'Admin',
    email: 'admin@example.test',
    passwordHash: await bcrypt.hash(password, 12),
    role: 'admin',
  })
  await new Promise((resolve) => {
    server = app.listen(4813, '127.0.0.1', resolve)
  })
})
test.afterAll(async () => {
  if (secondary?.connected) {
    const done = once(secondary, 'exit')
    secondary.send('stop')
    await done
  }
  await stopEvents?.()
  server?.close()
  await mongoose.disconnect()
  await db?.stop()
})
async function login(page, admin = false) {
  await page.goto(admin ? '/login' : '/register')
  if (!admin) await page.getByLabel('Name').fill('Customer')
  await page
    .getByLabel('Email')
    .fill(
      admin
        ? 'admin@example.test'
        : randomBytes(6).toString('hex') + '@example.test',
    )
  await page.getByLabel('Password').fill(password)
  await page.locator('form button').click()
  await expect(page).toHaveURL(admin ? /admin$/ : /4813\/$/)
}
for (const polling of [false, true])
  test(
    'mobile checkout and admin fulfilment over ' +
      (polling ? 'polling' : 'SSE'),
    async ({ page, browser }) => {
      if (polling)
        await page.addInitScript(() => {
          globalThis.EventSource = undefined
        })
      await page.setViewportSize({ width: 375, height: 812 })
      await login(page)
      await page.getByRole('button', { name: 'Add Dal to cart' }).click()
      const cart = page.getByRole('button', { name: /Cart · 1/ })
      await cart.click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(cart).toBeFocused()
      await cart.click()
      await page.getByRole('link', { name: 'Checkout' }).click()
      for (const [key, value] of Object.entries({
        line1: '11 Test Road',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411001',
        phone: '9876543210',
      }))
        await page.locator('input[name=' + key + ']').fill(value)
      await page.getByRole('button', { name: 'Place order' }).click()
      await expect(page.getByText('Cash on delivery')).toBeVisible()
      await expect(page.getByText('₹145.00')).toBeVisible()
      const admin = await browser.newPage({ baseURL: 'http://127.0.0.1:4814' })
      await login(admin, true)
      await admin.getByRole('link', { name: 'Orders', exact: true }).click()
      admin.on('dialog', (d) => d.accept())
      for (const status of ['preparing', 'out_for_delivery', 'delivered']) {
        await admin.getByLabel('Next status').selectOption(status)
        await expect(page.locator('.timeline .done').last()).toContainText(
          status.replaceAll('_', ' '),
          { timeout: polling ? 18000 : 8500 },
        )
      }
      await expect(page.getByText('Cancel order')).toHaveCount(0)
      await admin.close()
    },
  )
