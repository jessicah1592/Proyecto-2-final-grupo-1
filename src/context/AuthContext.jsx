import React, { createContext, useContext, useState, useEffect } from 'react'
import { useEmail } from './EmailContext'
import { generateId } from '../utils/helpers'
import { apiRequest } from '../utils/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const { addEmailRecord, refreshEmails } = useEmail()

  const [users, setUsers] = useState([])
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoadingAuth, setIsLoadingAuth] = useState(true)
  const [pendingVerification, setPendingVerification] = useState(null)
  const [resetPasswordTokenData, setResetPasswordTokenData] = useState(null)

  useEffect(() => {
    let isMounted = true
    const loadAuthData = async () => {
      try {
        const [dbUsers, session] = await Promise.all([
          apiRequest('/users'),
          apiRequest('/session')
        ])
        if (isMounted) {
          setUsers(dbUsers)
          if (session?.currentUserId) {
            const found = dbUsers.find(u => u.id === session.currentUserId)
            setCurrentUser(found || null)
          }
        }
      } catch (e) {
      } finally {
        if (isMounted) setIsLoadingAuth(false)
      }
    }
    loadAuthData()
    return () => {
      isMounted = false
    }
  }, [])

  // Mientras hay sesión, recarga el buzón para mostrar avisos de moderación dirigidos al usuario
  useEffect(() => {
    if (!currentUser?.email) return
    const timer = setInterval(() => refreshEmails(currentUser.email), 10000)
    return () => clearInterval(timer)
  }, [currentUser?.email])

  const refreshUsers = async () => {
    try {
      const dbUsers = await apiRequest('/users')
      setUsers(dbUsers)
      return dbUsers
    } catch (e) {
      return null
    }
  }

  const persistSession = (userId) => {
    apiRequest('/session', {
      method: 'PUT',
      body: JSON.stringify({ currentUserId: userId || null })
    }).catch(() => {})
  }

  const persistUserUpdate = (userId, updates) => {
    apiRequest(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    }).catch(() => {})
  }

  const register = async ({ name, email, password, bio, avatar }) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        id: generateId(),
        name,
        email,
        password,
        bio,
        avatar,
        origin: window.location.origin
      })
    })

    setUsers(prev => [...prev, data.user])
    setPendingVerification({ email: data.user.email })
    if (data.emailRecord) {
      addEmailRecord(data.emailRecord)
    }

    return data.user
  }

  const verifyAccount = async (email, token) => {
    const data = await apiRequest('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ email, token })
    })

    setUsers(prev => prev.map(u => u.id === data.user.id ? data.user : u))
    setCurrentUser(data.user)
    setPendingVerification(null)
    return data.user
  }

  const resendVerificationEmail = async (email) => {
    const data = await apiRequest('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email, origin: window.location.origin })
    })

    setPendingVerification({ email })
    if (data.emailRecord) {
      addEmailRecord(data.emailRecord)
    }
  }

  const login = async (email, password) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      })
      setUsers(prev => prev.map(u => u.id === data.user.id ? data.user : u))
      setCurrentUser(data.user)
      return data.user
    } catch (err) {
      if (err.message.includes('confirmar tu cuenta')) {
        setPendingVerification({ email: email.toLowerCase().trim() })
      }
      if (err.data?.isBlocked || typeof err.data?.failedLoginAttempts === 'number') {
        refreshUsers()
      }
      throw err
    }
  }

  const logout = () => {
    setCurrentUser(null)
    persistSession(null)
  }

  const requestPasswordReset = async (email) => {
    const data = await apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email, origin: window.location.origin })
    })

    setResetPasswordTokenData({ email })
    return data
  }

  const validateResetToken = async (token, signal) => {
    const cleanToken = String(token || '').trim()
    if (!cleanToken) {
      throw new Error('El enlace de restablecimiento no incluye un token válido.')
    }
    return apiRequest(`/auth/reset-password/validate?token=${encodeURIComponent(cleanToken)}`, {
      method: 'GET',
      signal
    })
  }

  const resetPassword = async (token, newPassword) => {
    const data = await apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword })
    })
    setResetPasswordTokenData(null)
    return data
  }

  const updateProfile = ({ name, bio, avatar }) => {
    if (!currentUser) return
    const updated = {
      ...currentUser,
      name: name ? name.trim() : currentUser.name,
      bio: bio !== undefined ? bio.trim() : currentUser.bio,
      avatar: avatar || currentUser.avatar
    }
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updated : u))
    setCurrentUser(updated)
    persistUserUpdate(currentUser.id, {
      name: updated.name,
      bio: updated.bio,
      avatar: updated.avatar
    })
  }

  const upgradeUserPlan = (userId, planId, newLimit) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        return { ...u, plan: planId, storageLimit: newLimit }
      }
      return u
    }))
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, plan: planId, storageLimit: newLimit }))
    }
    persistUserUpdate(userId, { plan: planId, storageLimit: newLimit })
  }

  const adminToggleBlockUser = (userId) => {
    const target = users.find(u => u.id === userId)
    if (!target) return
    const nextBlocked = !target.isBlocked
    const nextAttempts = nextBlocked ? (target.failedLoginAttempts || 0) : 0
    setUsers(prev =>
      prev.map(u =>
        u.id === userId ? { ...u, isBlocked: nextBlocked, failedLoginAttempts: nextAttempts } : u
      )
    )
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, isBlocked: nextBlocked, failedLoginAttempts: nextAttempts }))
    }
    persistUserUpdate(userId, nextBlocked ? { isBlocked: true } : { isBlocked: false, failedLoginAttempts: 0 })
  }

  const adminResetUserPassword = (userId, newPassword) => {
    persistUserUpdate(userId, { password: newPassword })
  }

  const adminUpdateUserPlan = (userId, planId, newLimit) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, plan: planId, storageLimit: newLimit } : u))
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, plan: planId, storageLimit: newLimit }))
    }
    persistUserUpdate(userId, { plan: planId, storageLimit: newLimit })
  }

  const switchAccountQuick = (userId) => {
    const target = users.find(u => u.id === userId)
    if (target) {
      setCurrentUser(target)
      persistSession(target.id)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        users,
        refreshUsers,
        currentUser,
        isLoadingAuth,
        pendingVerification,
        setPendingVerification,
        resetPasswordTokenData,
        setResetPasswordTokenData,
        register,
        verifyAccount,
        resendVerificationEmail,
        login,
        logout,
        requestPasswordReset,
        validateResetToken,
        resetPassword,
        updateProfile,
        upgradeUserPlan,
        adminToggleBlockUser,
        adminResetUserPassword,
        adminUpdateUserPlan,
        switchAccountQuick
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
