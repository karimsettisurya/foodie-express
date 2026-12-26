import { useCart } from '../context/CartContext.jsx'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api/http.js'
import { useData } from '../hooks/useData.js'
import { money } from '../context/cart.js'
import { Results, useToast } from '../components/UI.jsx'
import { OrderTimeline } from '../components/OrderTimeline.jsx'
import { OrderSummary } from './Cart.jsx'
export function Receipt({ order }) {
  const { line1, line2, city, state, postalCode } = order.deliveryAddress
  return (
    <div className="stack">
      <OrderTimeline order={order} />
      <p>
        {[line1, line2, city, state, postalCode].filter(Boolean).join(', ')} ·{' '}
        {order.phone}
      </p>
      <small>
        {order.paymentMethod === 'cod'
          ? 'Cash on delivery'
          : 'Online payment (historical)'}
      </small>
      {order.items.map((item) => (
        <div className="row" key={item.menuItemId}>
          <span>
            {item.quantity} × {item.name}
          </span>
          <strong>{money(item.unitPricePaise * item.quantity)}</strong>
        </div>
      ))}
      <OrderSummary value={order} />
    </div>
  )
}
export function OrderDetail() {
  const { dispatch, setOpen, lines } = useCart()
  async function reorder(order) {
    if (
      lines.length &&
      !window.confirm('Replace your cart with this order at current prices?')
    )
      return
    setBusy(true)
    try {
      const dishes = await Promise.all(
        order.items.map(
          async (item) => (await api.get('/menu/' + item.menuItemId)).data,
        ),
      )
      if (dishes.some((d) => !d.available))
        throw new Error('Some dishes are unavailable. Your cart is unchanged.')
      dispatch({ type: 'clear' })
      dishes.forEach((item, i) => {
        dispatch({ type: 'add', item })
        dispatch({
          type: 'quantity',
          id: item._id,
          quantity: order.items[i].quantity,
        })
      })
      setOpen(true)
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }
  const { id } = useParams()
  const path = '/orders/' + id
  const query = useData(path)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  async function cancel() {
    if (!window.confirm('Cancel this order?')) return
    setBusy(true)
    try {
      await api.patch(path + '/cancel')
      toast('Order cancelled')
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
      query.reload()
    }
  }
  return (
    <section className="panel stack">
      <div className="row">
        <h1>Order #{id.slice(-6)}</h1>
        <button className="quiet" onClick={query.reload}>
          Refresh
        </button>
      </div>
      <Results query={query}>
        {(order) => (
          <>
            <Receipt order={order} />
            <button disabled={busy} onClick={() => reorder(order)}>
              Reorder at current prices
            </button>
            {order.status === 'placed' && (
              <button disabled={busy} onClick={cancel}>
                Cancel order
              </button>
            )}
          </>
        )}
      </Results>
    </section>
  )
}
