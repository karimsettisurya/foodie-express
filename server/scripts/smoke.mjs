import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'

const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
try {
  const env = {
    ...process.env,
    RENDER: 'false',
    NODE_ENV: 'test',
    MONGO_URI: db.getUri(),
    CLIENT_ORIGIN: 'http://127.0.0.1:4813',
    JWT_SECRET: randomBytes(32).toString('hex'),
    ADMIN_EMAIL: 'demo@example.test',
    ADMIN_PASSWORD: randomBytes(24).toString('hex'),
  }
  assert.match(env.MONGO_URI, /^mongodb:\/\/127\.0\.0\.1:/)
  for (const script of [
    'scripts/migrate.mjs',
    'src/seed/seed.js',
    'scripts/migrate.mjs',
    'src/seed/seed.js',
  ]) {
    await promisify(execFile)(process.execPath, [script], {
      env,
      timeout: 60000,
    })
  }
  await mongoose.connect(env.MONGO_URI)
  for (const [name, count] of Object.entries({
    categories: 3,
    menuitems: 12,
    users: 1,
  })) {
    assert.equal(
      await mongoose.connection.db.collection(name).countDocuments(),
      count,
    )
  }
  console.log(
    'Two migrations and two seeds produced one admin, three categories and twelve dishes.',
  )
} finally {
  await mongoose.disconnect()
  await db.stop()
}
