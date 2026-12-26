import axios from 'axios'
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: { 'X-Foodie-Request': '1' },
  withCredentials: true,
  timeout: 15000,
})
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const body = error.response?.data
    if (error.response?.status === 401 && error.config?.url !== '/auth/login')
      window.dispatchEvent(new Event('session-expired'))
    const message = body?.errors
      ?.map((e) => [e.field, e.message].filter(Boolean).join(': '))
      .join(' · ')
    return Promise.reject(
      Object.assign(
        new Error(
          message || body?.message || 'Cannot reach the restaurant. Try again.',
        ),
        { status: error.response?.status },
      ),
    )
  },
)
