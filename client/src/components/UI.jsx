import { createContext,useContext,useEffect,useState } from 'react'
const Toast = createContext(null)
export const useToast = ()=>useContext(Toast)
export function ToastProvider({children}) {
  const [notice,set] = useState(null)
  useEffect(()=>{
    if (!notice) return
    const timer = setTimeout(()=>set(null),3500)
    return ()=>clearTimeout(timer)
  },[notice])
  return <Toast.Provider value={message=>set({message})}>{children}
    {notice && <div className="toast" role="status">{notice.message}</div>}
  </Toast.Provider>
}
export function Loader() { return <p role="status" className="panel">Loading…</p> }
export function Results({query,children,empty='Nothing here yet.'}) {
  if (query.loading) return <Loader/>
  if (query.error) return <div className="panel" role="alert">{query.error} <button onClick={query.reload}>Retry</button></div>
  if (Array.isArray(query.data) && !query.data.length) return <p className="panel">{empty}</p>
  return children(query.data)
}
export function Pagination({query,page,setPage}) {
  const pages = query.pagination?.pages
  if (!pages || pages<=1) return null
  return <div className="row pagination"><button disabled={page<=1} onClick={()=>setPage(page-1)}>Previous</button>
    <span>{page} / {pages}</span><button disabled={page>=pages} onClick={()=>setPage(page+1)}>Next</button></div>
}
export function Modal({title,close,children,drawer=false}) {
  return <div className="shade" onMouseDown={e=>{if(e.target===e.currentTarget) close()}}>
    <section role="dialog" aria-label={title} aria-modal="true" className={drawer?'panel drawer':'panel modal'}
      onKeyDown={event=>{if(event.key==='Escape') close()}}>
      <div className="row"><h2>{title}</h2><button autoFocus className="quiet" aria-label="Close" onClick={close}>×</button></div>
      {children}
    </section></div>
}
