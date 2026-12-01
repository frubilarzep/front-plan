import axios from 'axios'
import { endpoints } from './endpoints'
import { tokenStorage } from './token'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/** Única instancia de axios de la app. */
export const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

if (USE_MOCK) {
  // Import dinámico: el mock no entra al bundle cuando VITE_USE_MOCK no es "true".
  client.defaults.adapter = async (config) => {
    const { mockAdapter } = await import('./mock')
    return mockAdapter(config)
  }
}

client.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let onUnauthorized: () => void = () => {
  window.location.assign('/login')
}

/** Permite que el router maneje la redirección al login sin recargar la página. */
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url === endpoints.login
    if (axios.isAxiosError(error) && error.response?.status === 401 && !isLoginRequest) {
      tokenStorage.clear()
      onUnauthorized()
    }
    return Promise.reject(error)
  },
)
