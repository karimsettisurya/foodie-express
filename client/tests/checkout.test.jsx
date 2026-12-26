import '@testing-library/jest-dom/vitest'
import { test, expect, afterEach, vi } from 'vitest'
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CartProvider } from '../src/context/CartContext.jsx'
import { ToastProvider } from '../src/components/UI.jsx'
import { Checkout } from '../src/pages/Checkout.jsx'
import { api } from '../src/api/http.js'
vi.mock('../src/api/http.js', () => ({ api: { get: vi.fn(), post: vi.fn() } }))
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.clearAllMocks()
})
const item = {
  _id: 'a',
  name: 'Dal',
  pricePaise: 10000,
  quantity: 2,
  available: true,
}
function mount() {
  localStorage.setItem('foodie.cart.v1', JSON.stringify([item]))
  render(
    <MemoryRouter>
      <CartProvider>
        <ToastProvider>
          <Checkout />
        </ToastProvider>
      </CartProvider>
    </MemoryRouter>,
  )
}
const fill = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const submit = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Place order' }))
function address() {
  fill('Street address', '11 Main Road')
  fill('City', 'Pune')
  fill('State', 'Maharashtra')
}
test('validates address, PIN and phone before contacting API', () => {
  mount()
  expect(screen.getByText('Cash on Delivery')).toBeVisible()
  expect(screen.queryByRole('combobox')).toBeNull()
  submit()
  expect(screen.getByRole('alert')).toHaveTextContent('street address')
  address()
  submit()
  expect(screen.getByRole('alert')).toHaveTextContent('PIN')
  fill('PIN code', '411001')
  submit()
  expect(screen.getByRole('alert')).toHaveTextContent('mobile')
  expect(api.get).not.toHaveBeenCalled()
  expect(api.post).not.toHaveBeenCalled()
})
test('asks for confirmation on price changes', async () => {
  mount()
  address()
  fill('PIN code', '411001')
  fill('Mobile number', '9876543210')
  api.get.mockResolvedValue({ data: { ...item, pricePaise: 12000 } })
  submit()
  expect(await screen.findByRole('alert')).toHaveTextContent('menu changed')
  expect(api.post).not.toHaveBeenCalled()
})

test('legacy receipts retain their original payment description', async () => {
  const { Receipt } = await import('../src/pages/OrderDetail.jsx')
  const order = {
    paymentMethod: 'online',
    history: [],
    deliveryAddress: {},
    items: [],
    subtotalPaise: 100,
    taxPaise: 5,
    deliveryFeePaise: 4000,
    totalPaise: 4105,
  }
  render(<Receipt order={order} />)
  expect(screen.getByText('Online payment (historical)')).toBeVisible()
})

test('a checkout retry reuses the key and sends expected unit prices', async () => {
  mount()
  address()
  fill('PIN code', '411001')
  fill('Mobile number', '9876543210')
  api.get.mockResolvedValue({ data: item })
  api.post.mockRejectedValue(new Error('Retry'))
  submit()
  await screen.findByText('Retry')
  submit()
  await screen.findByText('Retry')
  const payload = api.post.mock.calls[0][1]
  expect(payload.items[0].expectedPricePaise).toBe(10000)
  expect(payload.requestKey).toBeTruthy()
  expect(api.post.mock.calls[1][1].requestKey).toEqual(payload.requestKey)
})

test('recovery requests only the supplied email', async () => {
  const { Access } = await import('../src/pages/Account.jsx')
  api.post.mockResolvedValue({})
  render(
    <MemoryRouter>
      <Access />
    </MemoryRouter>,
  )
  fill('Email', 'person@example.test')
  fireEvent.click(screen.getByText('Send reset link'))
  expect(await screen.findByText(/If registered/)).toBeVisible()
  expect(api.post).toHaveBeenCalledWith('/auth/forgot', {
    email: 'person@example.test',
  })
})

test('a server conflict refreshes prices before a new confirmation', async () => {
  mount()
  address()
  fill('PIN code', '411001')
  fill('Mobile number', '9876543210')
  api.get
    .mockResolvedValueOnce({ data: item })
    .mockResolvedValue({ data: { ...item, pricePaise: 12000 } })
  api.post.mockRejectedValue(
    Object.assign(new Error('Prices changed'), { status: 409 }),
  )
  submit()
  expect(await screen.findByRole('alert')).toHaveTextContent('Review your cart')
  expect(screen.getByText('₹292.00')).toBeVisible()
  expect(api.post).toHaveBeenCalledTimes(1)
})
