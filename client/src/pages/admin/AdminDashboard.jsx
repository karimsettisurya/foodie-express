import { BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer } from 'recharts'
import { useData } from '../../hooks/useData.js'
import { Results } from '../../components/UI.jsx'
import { label } from '../../components/OrderTimeline.jsx'
import { money } from '../../context/cart.js'

export function AdminDashboard() {
  const query = useData('/admin/dashboard')
  return <><div className="row"><h1>Kitchen overview</h1><button onClick={query.reload}>Refresh</button></div>
    <Results query={query}>{data=><>
      <div className="grid">{[['All orders',data.totalOrders],['Delivered revenue',money(data.revenuePaise)],
        ['Awaiting preparation',data.ordersByStatus.placed]].map(([name,value])=>
          <section className="panel stack" key={name}><small>{name}</small><h2>{value}</h2></section>)}</div>
      <div className="columns">
        <section className="panel stack"><h2>Last seven days</h2><p>Delivered revenue · INR · IST</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.revenueByDay.map(row=>({day:row.date.slice(5),INR:row.revenuePaise/100}))}>
              <XAxis dataKey="day"/><YAxis/><Tooltip/><Bar dataKey="INR" fill="#15533d" radius={[6,6,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </section>
        <section className="panel stack"><h2>Order status</h2>
          {Object.entries(data.ordersByStatus).map(([key,count])=>
            <div className="row" key={key}><span className="badge">{label(key)}</span>
              <meter min={0} max={data.totalOrders||1} value={count}/><strong>{count}</strong></div>)}
        </section>
      </div>
      <section className="panel stack"><h2>Top dishes · units delivered</h2>
        {!data.topItems.length && <p>No delivered orders yet.</p>}
        {data.topItems.map(item=><div className="row" key={item._id}><span>{item.name}</span><strong>{item.quantity}</strong></div>)}
      </section></>}</Results></>
}
