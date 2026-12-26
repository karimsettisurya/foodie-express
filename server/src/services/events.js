import { Order } from '../models/Order.js'
const clients = new Set()
let stream
export function startEvents() {
  stream = Order.watch([], { fullDocument: 'updateLookup' })
  stream.on('change', (event) => {
    const owner = String(event.fullDocument?.user)
    for (const client of clients) {
      if (client.staff || client.id === owner)
        client.res.write('data: refresh\n\n')
    }
  })
  stream.on('error', () => {
    for (const client of clients) client.res.end()
  })
  return stream
}
export async function stopEvents() {
  for (const client of clients) client.res.end()
  await stream?.close()
}
export function subscribe(req, res) {
  if (!stream || stream.closed) return res.sendStatus(503)
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store, no-transform',
    'X-Accel-Buffering': 'no',
  })
  const client = {
    id: req.user.id,
    staff: ['staff', 'admin'].includes(req.user.role),
    res,
  }
  clients.add(client)
  res.write('retry: 3000\n\n')
  const pulse = setInterval(() => res.write(': keepalive\n\n'), 15000)
  const renew = setTimeout(() => res.end(), 120000)
  res.on('close', () => {
    clearInterval(pulse)
    clearTimeout(renew)
    clients.delete(client)
  })
}
