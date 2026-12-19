import { useEffect,useState } from 'react'
import { api } from '../api/http.js'

export function useData(path) {
  const [version,setVersion] = useState(0)
  const [state,set] = useState({loading:true})
  useEffect(()=>{
    const controller = new AbortController()
    set({loading:true})
    api.get(path,{signal:controller.signal}).then(result=>{
      if (!controller.signal.aborted) set(result)
    }).catch(error=>{ if (!controller.signal.aborted) set({error:error.message}) })
    return ()=>controller.abort()
  },[path,version])
  return {...state,reload:()=>setVersion(n=>n+1)}
}
