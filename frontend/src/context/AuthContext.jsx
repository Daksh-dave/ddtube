import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const isAuthenticated = Boolean(currentUser)

  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await api.get('/users/getcurrentuser')
      const userData = res.data?.data || res.data
      setCurrentUser(userData || null)
    } catch {
      localStorage.removeItem('ddtube_token')
      setCurrentUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('ddtube_token')
    if (token) {
      fetchCurrentUser()
    } else {
      setLoading(false)
    }
  }, [fetchCurrentUser])

  const login = async (email, password) => {
    const res = await api.post('/users/login', { email, password })
    const payload = res.data?.data || res.data
    const token = payload?.AccessToken || payload?.accessToken
    const user = payload?.user
    if (token) {
      localStorage.setItem('ddtube_token', token)
    }
    setCurrentUser(user || null)
    return user
  }

  const logout = async () => {
    try {
      await api.post('/users/logout')
    } catch {
      // Ignore network errors when clearing local session
    }
    localStorage.removeItem('ddtube_token')
    setCurrentUser(null)
  }

  const register = async (formData) => {
    const res = await api.post('/users/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    const payload = res.data?.data || res.data
    const token = payload?.AccessToken || payload?.accessToken
    if (token) {
      localStorage.setItem('ddtube_token', token)
      setCurrentUser(payload?.user || payload)
    }
    return res.data
  }

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        loading,
        login,
        logout,
        register,
        fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export default AuthContext
