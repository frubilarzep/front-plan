import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../api/auth'
import { setUnauthorizedHandler } from '../api/client'

interface AuthContextValue {
  isAuthenticated: boolean
  login: (credentials: authApi.LoginCredentials) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(authApi.isAuthenticated)
  const navigate = useNavigate()
  const location = useLocation()

  // El interceptor de axios (401) delega la redirección al router.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setIsAuthenticated(false)
      navigate('/login', { replace: true, state: { from: location.pathname + location.search } })
    })
  }, [navigate, location])

  const login = useCallback(async (credentials: authApi.LoginCredentials) => {
    await authApi.login(credentials)
    setIsAuthenticated(true)
  }, [])

  const logout = useCallback(() => {
    authApi.logout()
    setIsAuthenticated(false)
    navigate('/login', { replace: true })
  }, [navigate])

  const value = useMemo(() => ({ isAuthenticated, login, logout }), [isAuthenticated, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
