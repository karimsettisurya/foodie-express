import { useState } from 'react'
import { Results, Pagination } from '../../components/UI.jsx'
import { useData } from '../../hooks/useData.js'
import { api } from '../../api/http.js'

export function Settings() {
  const [page, setPage] = useState(1)
  const store = useData('/store')
  const audit = useData('/admin/audit?page=' + page)
  const [message, set] = useState('')
  async function save(e) {
    e.preventDefault()
    const { paused, opens, closes, pins } = Object.fromEntries(
      new FormData(e.currentTarget),
    )
    try {
      await api.put('/admin/store', {
        paused: !!paused,
        opens,
        closes,
        pins: pins.split(/[,\s]+/).filter(Boolean),
      })
      set('Settings saved')
      store.reload()
      audit.reload()
    } catch (err) {
      set(err.message)
    }
  }
  return (
    <section className="stack">
      <h1>Restaurant settings</h1>
      <p role="status">{message}</p>
      <Results query={store}>
        {(data) => (
          <form className="panel stack" onSubmit={save}>
            <label>
              <input
                type="checkbox"
                name="paused"
                defaultChecked={data.paused}
              />{' '}
              Pause ordering
            </label>
            <p>Daily hours in India. Equal times mean open all day.</p>
            <label>
              Opens
              <input
                type="time"
                required
                name="opens"
                defaultValue={data.opens}
              />
            </label>
            <label>
              Closes
              <input
                type="time"
                required
                name="closes"
                defaultValue={data.closes}
              />
            </label>
            <label>
              Delivery PIN codes (comma separated, blank for all)
              <textarea name="pins" defaultValue={data.pins.join(', ')} />
            </label>
            <button>Save settings</button>
          </form>
        )}
      </Results>
      <h2>Audit log</h2>
      <Results query={audit}>
        {(rows) =>
          rows.map((row) => (
            <article key={row._id} className="panel">
              {new Date(row.createdAt).toLocaleString()} · {row.actor} ·{' '}
              {row.action} · {row.target}
            </article>
          ))
        }
      </Results>
      <Pagination query={audit} page={page} setPage={setPage} />
    </section>
  )
}
