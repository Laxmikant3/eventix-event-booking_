import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { api, getToken, setToken } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(getToken()))

  useEffect(() => {
    let active = true
    if (!getToken()) {
      setLoading(false)
      return () => {
        active = false
      }
    }
    api.auth
      .me()
      .then((data) => {
        if (active) setUser(data.user)
      })
      .catch(() => {
        setToken(null)
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSession = useCallback((data) => {
    setToken(data.access_token)
    setUser(data.user)
    return data.user
  }, [])

  const login = useCallback(
    async (credentials) => handleSession(await api.auth.login(credentials)),
    [handleSession],
  )

  const register = useCallback(
    async (details) => handleSession(await api.auth.register(details)),
    [handleSession],
  )

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
