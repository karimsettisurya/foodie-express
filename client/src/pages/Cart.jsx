import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { money,totals } from '../context/cart.js'
import { Modal } from '../components/UI.jsx'
export function OrderSummary({value}) {
  return <div className="panel summary">{[['Subtotal',value.subtotalPaise],['Tax (5%)',value.taxPaise],
    ['Delivery',value.deliveryFeePaise],['Total',value.totalPaise]].map(([label,n])=>
      <div className="row" key={label}><span>{label}</span><strong>{money(n)}</strong></div>)}</div>
}
export function Cart({drawer=false}) {
  const {lines,dispatch,setOpen,persistent} = useCart()
  const close = ()=>setOpen(false)
  if (!lines.length) return <p>Your cart is empty. <Link to="/" onClick={close}>Browse dishes</Link></p>
  return <div className="stack">
    {!drawer && <h1>Your cart</h1>}
    {!persistent && <p role="alert">Storage unavailable. Your cart only lasts this visit.</p>}
    {lines.map(({_id:id,name,pricePaise,quantity,available})=><div className="row panel" key={id}>
      <strong>{name} {!available && '(Unavailable)'}</strong><span>{money(pricePaise*quantity)}</span>
      <div className="chips">
        <button aria-label={'Decrease '+name} disabled={quantity===1} onClick={()=>dispatch({type:'quantity',id,quantity:quantity-1})}>−</button>
        <span>{quantity}</span>
        <button aria-label={'Increase '+name} disabled={quantity===20} onClick={()=>dispatch({type:'quantity',id,quantity:quantity+1})}>+</button>
        <button className="quiet" onClick={()=>dispatch({type:'remove',id})}>Remove</button>
      </div></div>)}
    <OrderSummary value={totals(lines)}/>
    <p>Estimated total. Prices are checked again at checkout.</p>
    {drawer && <Link to="/cart" onClick={close}>View full cart</Link>}
    <Link className="button" to="/checkout" onClick={close}>Checkout</Link>
  </div>
}
export function CartDrawer() {
  const {open,setOpen} = useCart()
  return open?<Modal drawer title="Your cart" close={()=>setOpen(false)}><Cart drawer/></Modal>:null
}
