import { useState } from 'react'
import { Link,useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext.jsx'
import { totals } from '../context/cart.js'
import { api } from '../api/http.js'
import { useToast } from '../components/UI.jsx'
import { OrderSummary } from './Cart.jsx'

const fields = {line1:'Street address',line2:'Apartment (optional)',city:'City',state:'State',postalCode:'PIN code',phone:'Mobile number'}
export function Checkout() {
  const {lines,dispatch} = useCart()
  const navigate = useNavigate()
  const toast = useToast()
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const {phone,paymentMethod,...deliveryAddress} = Object.fromEntries(new FormData(e.currentTarget))
    if (['line1','city','state'].some(k=>!deliveryAddress[k].trim())) return setError('Enter your street address, city and state.')
    if (!/^\d{6}$/.test(deliveryAddress.postalCode)) return setError('Enter a six-digit PIN code.')
    if (!/^(?:\+91)?[6-9]\d{9}$/.test(phone)) return setError('Enter a valid Indian mobile number.')
    setError('')
    setBusy(true)
    try {
      const current = await Promise.all(lines.map(async line=>{
        try { return (await api.get('/menu/'+line._id)).data }
        catch (err) { if (err.status===404) return {...line,available:false}; throw err }
      }))
      current.forEach(item=>dispatch({type:'refresh',item}))
      if (current.some(item=>!item.available)) return setError('Remove unavailable dishes in your cart before ordering.')
      if (current.some((item,i)=>item.pricePaise!==lines[i].pricePaise || item.name!==lines[i].name))
        return setError('The menu changed. Review the updated total before submitting again.')
      const items = lines.map(({_id,quantity})=>({menuItemId:_id,quantity}))
      const {data} = await api.post('/orders',{items,deliveryAddress,phone,paymentMethod})
      dispatch({type:'clear'})
      toast('Order placed')
      navigate('/orders/'+data._id,{replace:true})
    } catch(err) { setError(err.message) } finally { setBusy(false) }
  }
  if (!lines.length) return <Link to="/">Your cart is empty. Browse dishes</Link>
  return <><h1>Checkout</h1><div className="columns">
    <form noValidate className="panel stack" onSubmit={submit}>
      {Object.entries(fields).map(([name,label])=><label key={name}>{label}
        <input name={name} required={name!=='line2'} maxLength={150} type={name==='phone'?'tel':'text'}/></label>)}
      <label>Payment method<select name="paymentMethod"><option value="cod">Cash on Delivery</option>
        <option value="mock_online">Pay Online (mock, no charge)</option></select></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy?'Checking…':'Place order'}</button>
    </form>
    <aside className="stack">{lines.map(item=><span key={item._id}>{item.quantity} × {item.name} {!item.available && '(Unavailable)'}</span>)}
      <OrderSummary value={totals(lines)}/><Link to="/cart">Edit cart</Link></aside>
  </div></>
}
