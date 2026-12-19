import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, clearTokens, saveTokens } from '../../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const expireSession = () => {
      clearTokens()
      setUser(null)
      setLoading(false)
    }
    window.addEventListener('careerlens:auth-expired', expireSession)

    if (!window.sessionStorage.getItem('careerlens.access') && !window.sessionStorage.getItem('careerlens.refresh')) {
      setLoading(false)
    } else {
      api.get('/auth/me/').then(({ data }) => {
        if (active) setUser(data)
      }).catch(() => {
        if (active) {
          clearTokens()
          setUser(null)
        }
      }).finally(() => { if (active) setLoading(false) })
    }

    return () => {
      active = false
      window.removeEventListener('careerlens:auth-expired', expireSession)
    }
  }, [])

  async function register(details) {
    const { data } = await api.post('/auth/register/', details)
    return data
  }

  async function login(credentials) {
    const { data: tokens } = await api.post('/auth/login/', credentials)
    saveTokens(tokens)
    try {
      const { data: profile } = await api.get('/auth/me/')
      setUser(profile)
      return profile
    } catch (error) {
      clearTokens()
      throw error
    }
  }

  async function logout() {
    const refresh = window.sessionStorage.getItem('careerlens.refresh')
    try {
      if (refresh) {
        // Rotate first so a just-expired access token cannot make us blacklist
        // the stale refresh token while leaving its replacement active.
        const { data: rotated } = await api.post('/auth/token/refresh/', { refresh })
        const activeRefresh = rotated.refresh || refresh
        saveTokens({ access: rotated.access, refresh: activeRefresh })
        await api.post('/auth/logout/', { refresh: activeRefresh })
      }
    } finally {
      clearTokens()
      setUser(null)
    }
  }

  const value = useMemo(() => ({ user, loading, register, login, logout }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
