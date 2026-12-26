import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'
export const images = new Map()
export async function upload(bytes) {
  let data
  try {
    if (!Buffer.isBuffer(bytes)) throw new Error()
    data = await sharp(bytes, { limitInputPixels: 16000000 })
      .rotate()
      .resize({ width: 960, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
  } catch {
    throw new ApiError(400, 'Invalid image')
  }
  const key = randomUUID() + '.webp'
  if (env.NODE_ENV === 'test' || !env.STORAGE_KEY || !env.STORAGE_URL) {
    if (env.NODE_ENV === 'production')
      throw new ApiError(503, 'Storage unavailable')
    if (images.size >= 50) images.delete(images.keys().next().value)
    images.set(key, data)
    return '/api/images/' + key
  }
  const root = new URL(env.STORAGE_URL).origin + '/storage/v1/object/'
  const result = await fetch(root + 'dishes/' + key, {
    method: 'POST',
    body: data,
    signal: AbortSignal.timeout(10000),
    headers: {
      apikey: env.STORAGE_KEY,
      Authorization: 'Bearer ' + env.STORAGE_KEY,
      'Content-Type': 'image/webp',
    },
  })
  if (!result.ok) throw new ApiError(502, 'Upload failed')
  return root + 'public/dishes/' + key
}
