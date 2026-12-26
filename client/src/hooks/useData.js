import { useEffect, useState } from 'react'
import { api } from '../api/http.js'

async function load(path, signal) {
  if (path !== '/categories') return api.get(path, { signal })
  const result = await api.get('/categories?limit=50', { signal })
  for (let page = 2; page <= result.pagination.pages; page++) {
    const next = await api.get('/categories?limit=50&page=' + page, { signal })
    result.data.push(...next.data)
  }
  return result
}
export function useData(path) {
  const [version, setVersion] = useState(0)
  const [refresh, tick] = useState(0)
  useEffect(() => {
    if (!/^\/(admin\/)?orders/.test(path)) return
    const events = window.EventSource
      ? new EventSource(api.defaults.baseURL + '/events', {
          withCredentials: true,
        })
      : null
    const update = () => tick((n) => n + 1)
    if (events) {
      events.onmessage = update
      events.onopen = update
    }
    const timer = setInterval(() => {
      if (!events || events.readyState !== 1) update()
    }, 10000)
    return () => {
      events?.close()
      clearInterval(timer)
    }
  }, [path])
  const [state, set] = useState({ loading: true })
  useEffect(() => {
    const controller = new AbortController()
    set((previous) =>
      previous.path === path && previous.data ? previous : { loading: true },
    )
    load(path, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) set({ ...result, path })
      })
      .catch((error) => {
        if (!controller.signal.aborted) set({ error: error.message })
      })
    return () => controller.abort()
  }, [path, version, refresh])
  return { ...state, reload: () => setVersion((n) => n + 1) }
}
