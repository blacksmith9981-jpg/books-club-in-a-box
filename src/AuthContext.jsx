import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useIsPresent } from 'motion/react'
import { authApi, LOGOUT_EVENT, tokens } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // "checking" only while a saved session is being confirmed with the server.
  const [checking, setChecking] = useState(() => Boolean(tokens.get()))

  useEffect(() => {
    if (!tokens.get()) return
    let active = true
    authApi.me()
      .then(me => { if (active) setUser(me) })
      .catch(() => { if (active) { tokens.clear(); setUser(null) } })
      .finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener(LOGOUT_EVENT, onLogout)
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout)
  }, [])

  const login = useCallback(async credentials => {
    const me = await authApi.login(credentials)
    setUser(me)
    return me
  }, [])

  const register = useCallback(async details => {
    await authApi.register(details)
    return login({ email: details.email, password: details.password })
  }, [login])

  const logout = useCallback(async () => {
    await authApi.logout()
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, checking, login, register, logout, setUser }), [user, checking, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}

/** Wrap a page that needs a signed-in reader. Visitors are sent to /login and returned afterwards. */
export function RequireAuth({ children }) {
  const { user, checking } = useAuth()
  const location = useLocation()
  // A page that is animating out must not redirect again (that would loop during the page turn).
  const present = useIsPresent()
  if (checking) return <main className="page page-narrow"><p className="eyebrow">One moment</p><h1>Opening your account…</h1></main>
  if (!user) return present ? <Navigate to="/login" replace state={{ from: location.pathname + location.search }} /> : null
  return children
}
