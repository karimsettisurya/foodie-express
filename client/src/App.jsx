import { lazy, Suspense } from 'react'
import { Routes, Route, NavLink, Link, useNavigate } from 'react-router-dom'
import { ProtectedRoute } from './routes/ProtectedRoute.jsx'
import { AdminRoute } from './routes/AdminRoute.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { useCart } from './context/CartContext.jsx'
import { Loader, ToastProvider, useToast } from './components/UI.jsx'
import { Menu } from './pages/Menu.jsx'
import { Cart, CartDrawer } from './pages/Cart.jsx'
import './styles.css'

const Checkout = lazy(() =>
  import('./pages/Checkout.jsx').then((module) => ({
    default: module.Checkout,
  })),
)
const Login = lazy(() =>
  import('./pages/Login.jsx').then((module) => ({ default: module.Login })),
)
const Register = lazy(() =>
  import('./pages/Login.jsx').then((module) => ({ default: module.Register })),
)
const MyOrders = lazy(() =>
  import('./pages/MyOrders.jsx').then((module) => ({
    default: module.MyOrders,
  })),
)
const OrderDetail = lazy(() =>
  import('./pages/OrderDetail.jsx').then((module) => ({
    default: module.OrderDetail,
  })),
)
const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard.jsx').then((module) => ({
    default: module.AdminDashboard,
  })),
)
const ManageMenu = lazy(() =>
  import('./pages/admin/ManageMenu.jsx').then((module) => ({
    default: module.ManageMenu,
  })),
)
const ManageOrders = lazy(() =>
  import('./pages/admin/ManageOrders.jsx').then((module) => ({
    default: module.ManageOrders,
  })),
)
const Access = lazy(() =>
  import('./pages/Account.jsx').then((module) => ({ default: module.Access })),
)
const Account = lazy(() =>
  import('./pages/Account.jsx').then((module) => ({ default: module.Account })),
)
const Settings = lazy(() =>
  import('./pages/admin/Settings.jsx').then((module) => ({
    default: module.Settings,
  })),
)

function Navbar() {
  const { user, logout } = useAuth()
  const { lines, setOpen } = useCart()
  const navigate = useNavigate()
  const toast = useToast()
  async function signOut() {
    try {
      await logout()
      navigate('/')
      toast('Signed out')
    } catch (err) {
      toast(err.message)
    }
  }
  return (
    <header>
      <nav>
        <Link className="brand" to="/">
          Foodie<span>Express</span>
        </Link>
        <NavLink to="/">Menu</NavLink>
        {user && <NavLink to="/account">Account</NavLink>}
        {user?.role === 'staff' ? (
          <NavLink to="/admin/orders">Orders</NavLink>
        ) : user?.role === 'admin' ? (
          <>
            <NavLink to="/admin/settings">Settings</NavLink>
            <NavLink end to="/admin">
              Dashboard
            </NavLink>
            <NavLink to="/admin/menu">Manage menu</NavLink>
            <NavLink to="/admin/orders">Orders</NavLink>
          </>
        ) : (
          <>
            {user && <NavLink to="/orders">My orders</NavLink>}
            <button onClick={() => setOpen(true)}>
              Cart · {lines.reduce((sum, item) => sum + item.quantity, 0)}
            </button>
          </>
        )}
        {user ? (
          <button className="quiet" onClick={signOut}>
            Sign out
          </button>
        ) : (
          <NavLink to="/login">Sign in</NavLink>
        )}
      </nav>
    </header>
  )
}
export default function App() {
  const { loading, error } = useAuth()
  if (loading) return <Loader />
  return (
    <ToastProvider>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Navbar />
      <CartDrawer />
      <main id="content" tabIndex={-1}>
        {error && <p role="alert">{error} Reload to restore your session.</p>}
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/" element={<Menu />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/orders" element={<MyOrders />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
            </Route>
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/settings" element={<Settings />} />
              <Route path="/admin/menu" element={<ManageMenu />} />
            </Route>
            <Route path="/access" element={<Access />} />
            <Route element={<ProtectedRoute role="customer,admin,staff" />}>
              <Route path="/account" element={<Account />} />
            </Route>
            <Route element={<ProtectedRoute role="admin,staff" />}>
              <Route path="/admin/orders" element={<ManageOrders />} />
            </Route>
            <Route
              path="*"
              element={<Link to="/">Page not found. Return to menu</Link>}
            />
          </Routes>
        </Suspense>
      </main>
    </ToastProvider>
  )
}
