import { Routes,Route,NavLink,Link,useNavigate } from 'react-router-dom'
import { ProtectedRoute } from './routes/ProtectedRoute.jsx'
import { AdminRoute } from './routes/AdminRoute.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { useCart } from './context/CartContext.jsx'
import { Loader,ToastProvider,useToast } from './components/UI.jsx'
import { Menu } from './pages/Menu.jsx'
import { Cart,CartDrawer } from './pages/Cart.jsx'
import { Checkout } from './pages/Checkout.jsx'
import { Login,Register } from './pages/Login.jsx'
import { MyOrders } from './pages/MyOrders.jsx'
import { OrderDetail } from './pages/OrderDetail.jsx'
import { AdminDashboard } from './pages/admin/AdminDashboard.jsx'
import { ManageMenu } from './pages/admin/ManageMenu.jsx'
import { ManageOrders } from './pages/admin/ManageOrders.jsx'
import { Access,Account } from './pages/Account.jsx'
import { Settings } from './pages/admin/Settings.jsx'
import './styles.css'

function Navbar() {
  const {user,logout} = useAuth()
  const {lines,setOpen} = useCart()
  const navigate = useNavigate()
  const toast = useToast()
  async function signOut() {
    try { await logout(); navigate('/'); toast('Signed out') }
    catch(err) { toast(err.message) }
  }
  return <header><nav><Link className="brand" to="/">Foodie<span>Express</span></Link>
    <NavLink to="/">Menu</NavLink>
    {user && <NavLink to="/account">Account</NavLink>}
    {user?.role==='staff'?<NavLink to="/admin/orders">Orders</NavLink>:user?.role==='admin'?<>
      <NavLink to="/admin/settings">Settings</NavLink><NavLink end to="/admin">Dashboard</NavLink><NavLink to="/admin/menu">Manage menu</NavLink>
      <NavLink to="/admin/orders">Orders</NavLink></>:<>
      {user && <NavLink to="/orders">My orders</NavLink>}
      <button onClick={()=>setOpen(true)}>Cart · {lines.reduce((sum,item)=>sum+item.quantity,0)}</button></>}
    {user?<button className="quiet" onClick={signOut}>Sign out</button>:<NavLink to="/login">Sign in</NavLink>}
  </nav></header>
}
export default function App() {
  const {loading,error} = useAuth()
  if (loading) return <Loader/>
  return <ToastProvider><Navbar/><CartDrawer/><main>
    {error && <p role="alert">{error} Reload to restore your session.</p>}
    <Routes>
      <Route path="/" element={<Menu/>}/>
      <Route path="/cart" element={<Cart/>}/>
      <Route path="/login" element={<Login/>}/>
      <Route path="/register" element={<Register/>}/>
      <Route element={<ProtectedRoute/>}>
        <Route path="/checkout" element={<Checkout/>}/>
        <Route path="/orders" element={<MyOrders/>}/>
        <Route path="/orders/:id" element={<OrderDetail/>}/>
      </Route>
      <Route element={<AdminRoute/>}>
        <Route path="/admin" element={<AdminDashboard/>}/>
        <Route path="/admin/settings" element={<Settings/>}/>
        <Route path="/admin/menu" element={<ManageMenu/>}/>

      </Route>
      <Route path="/access" element={<Access/>}/>
      <Route element={<ProtectedRoute role="customer,admin,staff"/>}><Route path="/account" element={<Account/>}/></Route>
      <Route element={<ProtectedRoute role="admin,staff"/>}><Route path="/admin/orders" element={<ManageOrders/>}/></Route>
      <Route path="*" element={<Link to="/">Page not found. Return to menu</Link>}/>
    </Routes></main></ToastProvider>
}
