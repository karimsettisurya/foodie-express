import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { totals } from '../context/cart.js'
import { api } from '../api/http.js'
import { useToast } from '../components/UI.jsx'
import { OrderSummary } from './Cart.jsx'

const fields = {
  line1: 'Street address',
  line2: 'Apartment (optional)',
  city: 'City',
  state: 'State',
  postalCode: 'PIN code',
  phone: 'Mobile number',
}
export function Checkout() {
  const { lines, dispatch } = useCart()
  const form = useRef(null)
  const [addresses, setAddresses] = useState([])
  useEffect(() => {
    if (api.defaults)
      api
        .get('/auth/profile')
        .then((r) => setAddresses(r.data.addresses))
        .catch(() => {})
  }, [])
  const pending = useRef(null)
  const keyName = 'foodie.pendingOrder.v1'
  function orderKey(signature) {
    if (!pending.current) {
      try {
        pending.current = {
          signature,
          key: sessionStorage.getItem(keyName) || crypto.randomUUID(),
        }
      } catch {
        pending.current = { signature, key: crypto.randomUUID() }
      }
    }
    if (pending.current.signature !== signature)
      pending.current = { signature, key: crypto.randomUUID() }
    try {
      sessionStorage.setItem(keyName, pending.current.key)
    } catch {
      /* in-memory fallback */
    }
    return pending.current.key
  }
  function forgetKey() {
    pending.current = null
    try {
      sessionStorage.removeItem(keyName)
    } catch {
      /* storage disabled */
    }
  }
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const { phone, ...deliveryAddress } = Object.fromEntries(
      new FormData(e.currentTarget),
    )
    if (['line1', 'city', 'state'].some((k) => !deliveryAddress[k].trim()))
      return setError('Enter your street address, city and state.')
    if (!/^\d{6}$/.test(deliveryAddress.postalCode))
      return setError('Enter a six-digit PIN code.')
    if (!/^(?:\+91)?[6-9]\d{9}$/.test(phone))
      return setError('Enter a valid Indian mobile number.')
    setError('')
    setBusy(true)
    try {
      const current = await Promise.all(
        lines.map(async (line) => {
          try {
            return (await api.get('/menu/' + line._id)).data
          } catch (err) {
            if (err.status === 404) return { ...line, available: false }
            throw err
          }
        }),
      )
      current.forEach((item) => dispatch({ type: 'refresh', item }))
      if (current.some((item) => !item.available))
        return setError(
          'Remove unavailable dishes in your cart before ordering.',
        )
      if (
        current.some(
          (item, i) =>
            item.pricePaise !== lines[i].pricePaise ||
            item.name !== lines[i].name,
        )
      )
        return setError(
          'The menu changed. Review the updated total before submitting again.',
        )
      const items = lines.map(({ _id, quantity, pricePaise }) => ({
        menuItemId: _id,
        quantity,
        expectedPricePaise: pricePaise,
      }))
      const signature = JSON.stringify({ items, deliveryAddress, phone })
      const { data } = await api.post('/orders', {
        requestKey: orderKey(signature),
        items,
        deliveryAddress,
        phone,
        paymentMethod: 'cod',
      })
      forgetKey()
      dispatch({ type: 'clear' })
      toast('Order placed')
      navigate('/orders/' + data._id, { replace: true })
    } catch (err) {
      if (err.status === 409 || err.status === 422) {
        forgetKey()
        await Promise.all(
          lines.map(async (item) => {
            try {
              dispatch({
                type: 'refresh',
                item: (await api.get('/menu/' + item._id)).data,
              })
            } catch (e) {
              if (e.status === 404)
                dispatch({
                  type: 'refresh',
                  item: { ...item, available: false },
                })
            }
          }),
        )
        setError(err.message + ' Review your cart before trying again.')
      } else setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  if (!lines.length)
    return <Link to="/">Your cart is empty. Browse dishes</Link>
  return (
    <>
      <h1>Checkout</h1>
      <div className="columns">
        <form ref={form} noValidate className="panel stack" onSubmit={submit}>
          {!!addresses.length && (
            <label>
              Saved address
              <select
                defaultValue=""
                onChange={(e) => {
                  const address = addresses[e.target.value]
                  if (address)
                    for (const key of Object.keys(fields))
                      form.current.elements.namedItem(key).value =
                        address[key] || ''
                }}
              >
                <option value="">Choose an address</option>
                {addresses.map((a, i) => (
                  <option key={i} value={i}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {Object.entries(fields).map(([name, label]) => (
            <label key={name}>
              {label}
              <input
                name={name}
                required={name !== 'line2'}
                maxLength={150}
                type={name === 'phone' ? 'tel' : 'text'}
              />
            </label>
          ))}
          <p>Cash on Delivery</p>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy}>{busy ? 'Checking…' : 'Place order'}</button>
        </form>
        <aside className="stack">
          {lines.map((item) => (
            <span key={item._id}>
              {item.quantity} × {item.name} {!item.available && '(Unavailable)'}
            </span>
          ))}
          <OrderSummary value={totals(lines)} />
          <Link to="/cart">Edit cart</Link>
        </aside>
      </div>
    </>
  )
}
