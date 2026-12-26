import { useState } from 'react'
import { useData } from '../hooks/useData.js'
import { api } from '../api/http.js'
import { Results } from '../components/UI.jsx'
import { Link } from 'react-router-dom'

export function Access() {
  const params = new URLSearchParams(location.hash.slice(1))
  const mode = params.has('verify')
    ? 'verify'
    : params.has('reset')
      ? 'reset'
      : 'forgot'
  const [message, set] = useState('')
  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    if (mode !== 'forgot') body.token = params.get(mode)
    try {
      await api.post('/auth/' + mode, body)
      history.replaceState(null, '', '/access')
      set(
        mode === 'forgot'
          ? 'If registered, check your inbox.'
          : mode === 'verify'
            ? 'Email verified.'
            : 'Password changed. Sign in again.',
      )
    } catch (err) {
      set(err.message)
    }
  }
  return (
    <form className="panel stack narrow" onSubmit={submit}>
      <h1>{mode === 'verify' ? 'Verify email' : 'Reset password'}</h1>
      {mode === 'forgot' && (
        <label>
          Email
          <input name="email" type="email" required />
        </label>
      )}
      {mode === 'reset' && (
        <label>
          New password
          <input type="password" name="password" required minLength={8} />
        </label>
      )}
      <button>{mode === 'forgot' ? 'Send reset link' : 'Confirm'}</button>
      <p role="status">{message}</p>
      <Link to="/login">Sign in</Link>
    </form>
  )
}
const labels = {
  label: 'Address label',
  line1: 'Street address',
  line2: 'Apartment',
  city: 'City',
  state: 'State',
  postalCode: 'PIN code',
  phone: 'Mobile number',
}
export function Account() {
  const query = useData('/auth/profile')
  const [message, set] = useState('')
  async function run(path, body) {
    try {
      if (path === 'profile') {
        await api.put('/auth/profile', body)
        query.reload()
        set('Profile saved')
      } else {
        await api.post('/auth/' + path, body)
        if (path === 'password') location.assign('/login')
        else set('Check your email for a verification link.')
      }
    } catch (err) {
      set(err.message)
    }
  }
  return (
    <section className="stack narrow">
      <h1>Account</h1>
      <p role="status">{message}</p>
      <Results query={query}>
        {({ name, email, verified, addresses }) => {
          const saved = addresses.map(
            ({ label, line1, line2, city, state, postalCode, phone }) => ({
              label,
              line1,
              line2,
              city,
              state,
              postalCode,
              phone,
            }),
          )
          return (
            <>
              <p>
                {email} · {verified ? 'Verified' : 'Unverified'}
              </p>
              {!verified && (
                <button onClick={() => run('verification', {})}>
                  Send verification link
                </button>
              )}
              <form
                className="panel stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  run('profile', {
                    name: e.target.elements.namedItem('name').value,
                    addresses: saved,
                  })
                }}
              >
                <label>
                  Name
                  <input
                    name="name"
                    defaultValue={name}
                    required
                    maxLength={80}
                  />
                </label>
                <button>Save name</button>
              </form>
              <h2>Saved addresses</h2>
              {saved.map((a, i) => (
                <div className="row" key={i}>
                  {a.label} · {a.line1}
                  <button
                    onClick={() =>
                      run('profile', {
                        name,
                        addresses: saved.filter((_, j) => j !== i),
                      })
                    }
                  >
                    Remove {a.label}
                  </button>
                </div>
              ))}
              {saved.length < 8 && (
                <form
                  className="panel stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    run('profile', {
                      name,
                      addresses: [
                        ...saved,
                        Object.fromEntries(new FormData(e.target)),
                      ],
                    })
                    e.target.reset()
                  }}
                >
                  {Object.entries(labels).map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <input name={key} required={key !== 'line2'} />
                    </label>
                  ))}
                  <button>Save address</button>
                </form>
              )}
            </>
          )
        }}
      </Results>
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault()
          run('password', Object.fromEntries(new FormData(e.target)))
        }}
      >
        <label>
          Current password
          <input type="password" name="current" required />
        </label>
        <label>
          New password
          <input type="password" name="password" required minLength={8} />
        </label>
        <button>Change password and sign out</button>
      </form>
    </section>
  )
}
