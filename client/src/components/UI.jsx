import {
  Component,
  useRef,
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'
const Toast = createContext(null)
export const useToast = () => useContext(Toast)
export function ToastProvider({ children }) {
  const [notice, set] = useState(null)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => set(null), 3500)
    return () => clearTimeout(timer)
  }, [notice])
  return (
    <Toast.Provider value={(message) => set({ message })}>
      {children}
      {notice && (
        <div className="toast" role="status">
          {notice.message}
        </div>
      )}
    </Toast.Provider>
  )
}
export function Loader() {
  return (
    <p role="status" className="panel">
      Loading…
    </p>
  )
}
export function Results({ query, children, empty = 'Nothing here yet.' }) {
  if (query.loading) return <Loader />
  if (query.error)
    return (
      <div className="panel" role="alert">
        {query.error} <button onClick={query.reload}>Retry</button>
      </div>
    )
  if (Array.isArray(query.data) && !query.data.length)
    return <p className="panel">{empty}</p>
  return children(query.data)
}
export function Pagination({ query, page, setPage }) {
  const pages = query.pagination?.pages
  if (!pages || pages <= 1) return null
  return (
    <div className="row pagination">
      <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      <span>
        {page} / {pages}
      </span>
      <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
        Next
      </button>
    </div>
  )
}
export function Modal({ title, close, children, drawer = false }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    element.showModal()
    return () => {
      element.close()
      trigger?.focus()
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={drawer ? 'panel drawer' : 'panel modal'}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === dialog.current) {
          const rect = event.target.getBoundingClientRect()
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            close()
        }
      }}
    >
      <div className="row">
        <h2>{title}</h2>
        <button className="quiet" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  )
}

export class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed)
      return (
        <main role="alert">
          <h1>Page unavailable</h1>
          <p>Reload the menu to try again.</p>
          <a href="/">Return to menu</a>
        </main>
      )
    return this.props.children
  }
}
