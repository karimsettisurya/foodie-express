export const stages = ['placed','preparing','out_for_delivery','delivered']
export const label = status=>status.replaceAll('_',' ')
export function OrderTimeline({order}) {
  const steps = order.status==='cancelled'?['placed','cancelled']:stages
  return <ol className="timeline">{steps.map(status=>{
    const event = order.history.find(entry=>entry.status===status)
    return <li key={status} className={event?'done':''}>{label(status)}
      {event && <small>{new Date(event.at).toLocaleString('en-IN')}</small>}</li>
  })}</ol>
}
