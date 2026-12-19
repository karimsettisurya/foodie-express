import { createContext,useContext,useEffect,useState } from 'react'
import { api } from '../api/http.js'
const Auth = createContext(null)
export const useAuth = ()=>useContext(Auth)
export function AuthProvider({children}) {
  const [user,setUser] = useState(null)
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState('')
  useEffect(()=>{
    const expire = ()=>setUser(null)
    window.addEventListener('session-expired',expire)
    api.get('/auth/me').then(r=>setUser(r.data)).catch(e=>{
      if(e.status!==401) setError(e.message)
    }).finally(()=>setLoading(false))
    return ()=>window.removeEventListener('session-expired',expire)
  },[])
  async function authenticate(mode,input) {
    const {data} = await api.post('/auth/'+mode,input)
    setUser(data)
    setError('')
    return data
  }
  async function logout() {
    await api.post('/auth/logout')
    setUser(null)
  }
  return <Auth.Provider value={{user,loading,error,authenticate,logout}}>{children}</Auth.Provider>
}
