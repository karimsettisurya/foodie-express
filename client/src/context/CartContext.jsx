import { createContext,useContext,useEffect,useReducer,useState } from 'react'
import { cartReducer,restore } from './cart.js'
const Cart = createContext(null)
const key = 'foodie.cart.v1'
export const useCart = ()=>useContext(Cart)
function read() {
  try { return restore(localStorage.getItem(key)) } catch { return [] }
}
export function CartProvider({children}) {
  const [lines,dispatch] = useReducer(cartReducer,null,read)
  const [open,setOpen] = useState(false)
  const [persistent,setPersistent] = useState(true)
  useEffect(()=>{
    try { localStorage.setItem(key,JSON.stringify(lines)) } catch { setPersistent(false) }
  },[lines])
  return <Cart.Provider value={{lines,dispatch,open,setOpen,persistent}}>{children}</Cart.Provider>
}
