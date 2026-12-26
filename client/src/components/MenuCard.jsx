import { useCart } from '../context/CartContext.jsx'
import { money } from '../context/cart.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from './UI.jsx'
export function MenuCard({ item }) {
  const { lines, dispatch } = useCart()
  const { user } = useAuth()
  const toast = useToast()
  const count = lines.find((line) => line._id === item._id)?.quantity || 0
  const full = !count && lines.length >= 100
  return (
    <article className="panel dish">
      {item.imageUrl && (
        <img
          loading="lazy"
          decoding="async"
          width="320"
          height="175"
          src={
            item.imageUrl.startsWith('/api/images/')
              ? new URL(
                  item.imageUrl,
                  new URL(import.meta.env.VITE_API_URL || '/', location.origin),
                ).href
              : item.imageUrl
          }
          alt={item.name}
        />
      )}
      <div className="row">
        <small className={item.isVeg ? 'veg' : ''}>
          {item.isVeg ? '● Veg' : '● Non-veg'}
        </small>
        <small>{item.available ? 'Available' : 'Sold out'}</small>
      </div>
      <h2>{item.name}</h2>
      <p>{item.description}</p>
      <div className="row">
        <strong>{money(item.pricePaise)}</strong>
        {(!user || user.role === 'customer') && (
          <button
            aria-label={'Add ' + item.name + ' to cart'}
            disabled={!item.available || count >= 20 || full}
            onClick={() => {
              dispatch({ type: 'add', item })
              toast(item.name + ' added')
            }}
          >
            {count >= 20 || full
              ? 'Limit reached'
              : count
                ? 'Add + (' + count + ')'
                : 'Add +'}
          </button>
        )}
      </div>
    </article>
  )
}
