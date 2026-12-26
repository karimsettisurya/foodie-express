import { fileURLToPath } from 'node:url'
import { accounts } from './routes/account.js'
import { operations } from './routes/operations.js'
import { ready, telemetry } from './services/ops.js'
import helmet from 'helmet'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import { ApiError } from './utils/ApiError.js'
import { authRoutes } from './routes/auth.js'
import { menuRoutes } from './routes/menu.js'
import { orderRoutes } from './routes/order.js'
import { dashboardRoutes } from './routes/dashboard.js'
import express from 'express'
import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'

export const app = express()
app.disable('x-powered-by')
app.use(telemetry)
app.get('/health', (_req, res) => res.json({ ok: true }))
app.get('/ready', ready)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        imgSrc: [
          "'self'",
          'data:',
          ...(env.STORAGE_URL ? [new URL(env.STORAGE_URL).origin] : []),
        ],
      },
    },
    referrerPolicy: { policy: 'no-referrer' },
  }),
  cors({ origin: env.CLIENT_ORIGIN, credentials: true }),
  cookieParser(),
)
app.use((req, res, next) => {
  const origin = req.get('Origin')
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    (req.get('X-Foodie-Request') !== '1' ||
      (origin && origin !== env.CLIENT_ORIGIN) ||
      req.get('Sec-Fetch-Site') === 'cross-site')
  )
    return next(new ApiError(403, 'Origin denied'))
  next()
})
app.use(express.json({ limit: '32kb' }))
app.use('/api/auth', authRoutes, accounts)
app.use('/api', operations, menuRoutes)
app.use('/api', orderRoutes)
app.use('/api', dashboardRoutes)
if (process.env.RENDER === 'true') app.set('trust proxy', 1)
if (process.env.RENDER === 'true' || env.SERVE_CLIENT) {
  const dist = fileURLToPath(new URL('../../client/dist/', import.meta.url))
  app.use(express.static(dist))
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
    res.sendFile('index.html', { root: dist })
  })
}
app.use(notFound, errorHandler)
