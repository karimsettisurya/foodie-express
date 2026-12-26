import { catalogWrite } from '../utils/catalogWrite.js'
import { Router } from 'express'
import { z } from 'zod'
import { auth } from '../middleware/auth.js'
import { authorize } from '../middleware/authorize.js'
import { id, validate, validateId } from '../middleware/validate.js'
import { paging } from '../utils/list.js'
import {
  categories,
  saveCategory,
  deleteCategory,
} from '../controllers/category.js'
import { menu, item, saveItem, deleteItem } from '../controllers/menu.js'

const admin = [auth, authorize('admin')]
const category = z
  .object({
    name: z.string().trim().min(1).max(90),
    description: z.string().trim().max(500).optional(),
  })
  .strict()
const dish = category.extend({
  category: id,
  pricePaise: z.number().int().positive().max(10000000),
  isVeg: z.boolean(),
  available: z.boolean().optional(),
  imageUrl: z
    .union([
      z.literal(''),
      z.string().regex(/^\/api\/images\/[a-f0-9-]+\.webp$/),
      z.string().url().max(1000).startsWith('https://'),
    ])
    .optional(),
})
const filters = paging.extend({
  category: id.optional(),
  q: z.string().trim().max(80).optional(),
  sort: z.enum(['price_asc', 'price_desc']).optional(),
  isVeg: z.enum(['true', 'false']).optional(),
})
const changes = (schema) =>
  validate(
    schema
      .partial()
      .refine((data) => Object.keys(data).length > 0, 'No changes'),
  )
export const menuRoutes = Router()
menuRoutes.get('/categories', validate(paging, 'query'), categories)
menuRoutes.post(
  '/categories',
  admin,
  validate(category),
  catalogWrite(saveCategory),
)
menuRoutes.patch(
  '/categories/:id',
  admin,
  validateId,
  changes(category),
  catalogWrite(saveCategory),
)
menuRoutes.delete(
  '/categories/:id',
  admin,
  validateId,
  catalogWrite(deleteCategory),
)
menuRoutes.get('/menu', validate(filters, 'query'), menu)
menuRoutes.get('/menu/:id', validateId, item)
menuRoutes.post('/menu', admin, validate(dish), catalogWrite(saveItem))
menuRoutes.patch(
  '/menu/:id',
  admin,
  validateId,
  changes(dish),
  catalogWrite(saveItem),
)
menuRoutes.delete('/menu/:id', admin, validateId, catalogWrite(deleteItem))
