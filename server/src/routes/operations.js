import express from 'express'
import { auth } from '../middleware/auth.js'
import { authorize } from '../middleware/authorize.js'
import { validate } from '../middleware/validate.js'
import { paging, paginate, found } from '../utils/list.js'
import { send } from '../utils/respond.js'
import { catalogWrite } from '../utils/catalogWrite.js'
import { Store, Audit, policy, audit } from '../services/store.js'
import { upload, images } from '../services/storage.js'
import { throttle } from '../middleware/limit.js'
export const operations = express.Router()
const admin = [auth, authorize('admin')]
operations.get('/store', async (req, res) =>
  send(res, (await Store.findById('main')) || new Store({ _id: 'main' })),
)
operations.put(
  '/admin/store',
  admin,
  validate(policy),
  catalogWrite((req, session) =>
    Store.findByIdAndUpdate(
      'main',
      { $set: req.input },
      { session, upsert: true, returnDocument: 'after' },
    ),
  ),
)
operations.get('/admin/audit', admin, validate(paging, 'query'), (req, res) =>
  paginate(res, Audit, {}, req.input),
)
operations.post(
  '/admin/images',
  admin,
  throttle('upload', 60),
  express.raw({
    type: ['image/jpeg', 'image/png', 'image/webp'],
    limit: '4mb',
  }),
  async (req, res) => {
    const url = await upload(req.body)
    await audit(req, 'image.upload', url.split('/').pop())
    send(res, url, 201)
  },
)
operations.get('/images/:key', (req, res) =>
  res.type('image/webp').send(found(images.get(req.params.key))),
)
