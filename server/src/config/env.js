import dotenv from 'dotenv'
if (process.env.NODE_ENV !== 'test') dotenv.config({ quiet: true })
import { z } from 'zod'
export const env = z
  .object({
    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),
    MAIL_API_KEY: z.string().min(1).optional(),
    MAIL_FROM: z.string().email().optional(),
    STORAGE_URL: z.string().url().startsWith('https://').optional(),
    STORAGE_KEY: z.string().min(1).optional(),
    ERROR_WEBHOOK: z.string().url().startsWith('https://').optional(),
    SERVE_CLIENT: z
      .enum(['true', 'false'])
      .default('false')
      .transform((s) => s === 'true'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGO_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
    CLIENT_ORIGIN: z
      .string()
      .url()
      .refine((value) => new URL(value).origin === value),
    JWT_SECRET: z.string().min(32),
  })
  .parse(process.env)
