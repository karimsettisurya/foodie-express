import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../components/UI.jsx'

export function Login({ register = false }) {
  const { authenticate } = useAuth()
  const navigate = useNavigate()
  const { state } = useLocation()
  const toast = useToast()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const title = register ? 'Create account' : 'Sign in'
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const user = await authenticate(
        register ? 'register' : 'login',
        Object.fromEntries(new FormData(e.currentTarget)),
      )
      toast('Welcome, ' + user.name)
      navigate(
        user.role === 'admin'
          ? '/admin'
          : user.role === 'staff'
            ? '/admin/orders'
            : state?.from || '/',
        { replace: true },
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="panel stack narrow" onSubmit={submit}>
      <h1>{title}</h1>
      {register && (
        <label>
          Name
          <input required name="name" maxLength={80} autoComplete="name" />
        </label>
      )}
      <label>
        Email
        <input required name="email" type="email" autoComplete="email" />
      </label>
      <label>
        Password
        <input
          required
          name="password"
          type="password"
          minLength={8}
          autoComplete={register ? 'new-password' : 'current-password'}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{title}</button>
      {!register && <Link to="/access">Forgot password?</Link>}
      <Link state={state} to={register ? '/login' : '/register'}>
        {register ? 'Already registered? Sign in' : 'Create a customer account'}
      </Link>
    </form>
  )
}
export function Register() {
  return <Login register />
}
