import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../hooks/useData.js'
import { money } from '../context/cart.js'
import { Results,Pagination } from '../components/UI.jsx'
import { label } from '../components/OrderTimeline.jsx'

export function MyOrders() {
  const [page,setPage] = useState(1)
  const query = useData('/orders/mine?page='+page)
  return <><h1>My orders</h1>
    <Results query={query} empty="No orders yet. Your first order will appear here.">{list=>
      <div className="stack">{list.map(order=><Link className="panel row" key={order._id} to={'/orders/'+order._id}>
        <strong>#{order._id.slice(-6)}</strong><span>{new Date(order.createdAt).toLocaleString('en-IN')}</span>
        <span className="badge">{label(order.status)}</span><strong>{money(order.totalPaise)} →</strong>
      </Link>)}</div>}</Results>
    <Pagination query={query} page={page} setPage={setPage}/>
  </>
}
