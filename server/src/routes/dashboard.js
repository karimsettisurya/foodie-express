import { Router } from 'express'
import { auth } from '../middleware/auth.js'
import { authorize } from '../middleware/authorize.js'
import { dashboard } from '../controllers/dashboard.js'
export const dashboardRoutes = Router()
dashboardRoutes.get('/admin/dashboard',auth,authorize('admin'),dashboard)
