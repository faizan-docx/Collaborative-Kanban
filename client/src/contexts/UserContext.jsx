import { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../services/api'

const UserContext = createContext()

export const useUser = () => {
  const context = useContext(UserContext)
  if (!context) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Load user from localStorage on mount
  useEffect(() => {
    const loadUser = async () => {
      try {
        const savedUser = localStorage.getItem('kanban_user')
        if (savedUser) {
          const userData = JSON.parse(savedUser)
          setUser(userData)
        } else {
          // Create a demo user for development
          const demoUser = {
            id: 'demo-user-1',
            name: 'Demo User',
            email: 'demo@example.com',
            online_status: true
          }
          setUser(demoUser)
          localStorage.setItem('kanban_user', JSON.stringify(demoUser))
        }
      } catch (err) {
        console.error('Error loading user:', err)
        setError('Failed to load user data')
      } finally {
        setLoading(false)
      }
    }

    loadUser()
  }, [])

  const login = async (email, name) => {
    try {
      setLoading(true)
      setError(null)

      // Check if user exists
      let userData
      try {
        const response = await api.get('/users')
        const existingUser = response.data.find(u => u.email === email)
        
        if (existingUser) {
          userData = existingUser
        } else {
          // Create new user
          const createResponse = await api.post('/users', { email, name })
          userData = createResponse.data
        }
      } catch (err) {
        // If API fails, create a local user
        userData = {
          id: `user-${Date.now()}`,
          name,
          email,
          online_status: true,
          last_seen: new Date().toISOString()
        }
      }

      setUser(userData)
      localStorage.setItem('kanban_user', JSON.stringify(userData))
      return userData
    } catch (err) {
      console.error('Login error:', err)
      setError('Failed to login')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('kanban_user')
  }

  const updateUser = async (updates) => {
    try {
      if (!user) return

      const updatedUser = { ...user, ...updates }
      setUser(updatedUser)
      localStorage.setItem('kanban_user', JSON.stringify(updatedUser))

      // Update on server if possible
      try {
        await api.put(`/users/${user.id}`, updates)
      } catch (err) {
        console.warn('Failed to update user on server:', err)
      }
    } catch (err) {
      console.error('Error updating user:', err)
      setError('Failed to update user')
    }
  }

  const updateOnlineStatus = async (status) => {
    try {
      if (!user) return

      await updateUser({ online_status: status, last_seen: new Date().toISOString() })
    } catch (err) {
      console.error('Error updating online status:', err)
    }
  }

  const value = {
    user,
    loading,
    error,
    login,
    logout,
    updateUser,
    updateOnlineStatus,
    isAuthenticated: !!user
  }

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  )
}
