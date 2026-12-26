import { useState } from 'react'
import { api } from '../../api/http.js'
import { useData } from '../../hooks/useData.js'
import { Results, Pagination, useToast } from '../../components/UI.jsx'
import { stages, label } from '../../components/OrderTimeline.jsx'
import { Receipt } from '../OrderDetail.jsx'
import { money } from '../../context/cart.js'
const next = {
  placed: ['preparing', 'cancelled'],
  preparing: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
}

export function ManageOrders() {
  const [q, search] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const query = useData(
    '/admin/orders?page=' +
      page +
      (q ? '&q=' + encodeURIComponent(q) : '') +
      (status ? '&status=' + status : ''),
  )
  const toast = useToast()
  async function change(id, value) {
    if (!window.confirm('Move this order to ' + label(value) + '?')) return
    setBusy(true)
    try {
      await api.patch('/admin/orders/' + id + '/status', { status: value })
      toast('Order updated')
      if (status && page > 1 && query.data.length === 1) setPage(page - 1)
    } catch (err) {
      toast(err.message)
    } finally {
      query.reload()
      setBusy(false)
    }
  }
  return (
    <div className="stack">
      <h1>Orders</h1>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          search(e.target.elements.query.value.trim())
          setPage(1)
        }}
      >
        <label>
          Order ID, last six characters or mobile number
          <input name="query" type="search" />
        </label>
        <button>Search</button>
      </form>
      <div className="row">
        <select
          aria-label="Filter status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All statuses</option>
          {[...stages, 'cancelled'].map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
        <button onClick={query.reload}>Refresh</button>
      </div>
      <Results query={query} empty="No orders for this status.">
        {(orders) =>
          orders.map((order) => (
            <article className="panel" key={order._id}>
              <div className="row">
                <strong>
                  #{order._id.slice(-6)} · {money(order.totalPaise)}
                </strong>
                <span>{new Date(order.createdAt).toLocaleString('en-IN')}</span>
                <span className="badge">{label(order.status)}</span>
                {next[order.status] && (
                  <select
                    disabled={busy}
                    aria-label="Next status"
                    value=""
                    onChange={(e) => change(order._id, e.target.value)}
                  >
                    <option value="" disabled>
                      Update status
                    </option>
                    {next[order.status].map((s) => (
                      <option key={s} value={s}>
                        {label(s)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <details>
                <summary>Delivery and items</summary>
                <Receipt order={order} />
              </details>
            </article>
          ))
        }
      </Results>
      <Pagination query={query} page={page} setPage={setPage} />
    </div>
  )
}
