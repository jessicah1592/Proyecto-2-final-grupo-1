import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { useEmail } from './EmailContext'
import { generateId } from '../utils/helpers'
import { apiRequest } from '../utils/api'

const AuthContext = createContext(null)

const SESSION_BLOCKED_NOTICE =
  'Tu sesión se cerró porque tu cuenta fue bloqueada o suspendida. Contacta al soporte técnico.'
const SESSION_POLL_INTERVAL_MS = 5000

const clearSensitiveBrowserStorage = () => {
  try {
    if (typeof window === 'undefined') return
    for (const storage of [window.localStorage, window.sessionStorage]) {
      if (!storage) continue
      const keysToRemove = []
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i)
        if (key && key.toLowerCase().includes('cloudbox')) {
          keysToRemove.push(key)
        }
      }
      keysToRemove.forEach(k => storage.removeItem(k))
    }
  } catch (e) {
  }
}

export const AuthProvider = ({ children }) => {
  const { addEmailRecord, refreshEmails, loadEmails, clearLocalEmails } = useEmail()

  const [users, setUsers] = useState([])
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoadingAuth, setIsLoadingAuth] = useState(true)
  const [pendingVerification, setPendingVerification] = useState(null)
  const [resetPasswordTokenData, setResetPasswordTokenData] = useState(null)
  const [sessionClosedNotice, setSessionClosedNotice] = useState(null)

  const currentUserRef = useRef(currentUser)
  useEffect(() => {
    currentUserRef.current = currentUser
  }, [currentUser])

  const clearSessionClosedNotice = () => setSessionClosedNotice(null)

  const forceCloseBlockedSession = (message = SESSION_BLOCKED_NOTICE) => {
    setCurrentUser(null)
    setUsers([])
    clearLocalEmails()
    clearSensitiveBrowserStorage()
    apiRequest('/auth/logout', { method: 'POST' }).catch(() => {})
    setSessionClosedNotice(message)
  }

  useEffect(() => {
    clearSensitiveBrowserStorage()
    let isMounted = true
    const loadAuthData = async () => {
      try {
        const session = await apiRequest('/session')
        if (!isMounted) return
        if (session?.sessionClosedReason === 'account_blocked' || session?.sessionClosedReason === 'session_invalidated') {
          setCurrentUser(null)
          setUsers([])
          setSessionClosedNotice(session.message || SESSION_BLOCKED_NOTICE)
        } else if (session?.currentUserId) {
          const [dbUsers] = await Promise.all([apiRequest('/users'), loadEmails()])
          if (!isMounted) return
          setUsers(dbUsers)
          const found = dbUsers.find(u => u.id === session.currentUserId)
          if (found?.isBlocked) {
            forceCloseBlockedSession()
          } else {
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
      const active = currentUserRef.current
      if (active) {
        const freshUser = dbUsers.find(u => u.id === active.id)
        if (!freshUser || freshUser.isBlocked) {
          forceCloseBlockedSession()
        }
      }
      return dbUsers
    } catch (e) {
      return null
    }
  }

  // Verifica periódicamente si la cuenta conectada fue bloqueada para cerrar su sesión de inmediato
  useEffect(() => {
    if (!currentUser?.id) return
    const timer = setInterval(() => {
      refreshUsers()
    }, SESSION_POLL_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [currentUser?.id])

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
    setPendingVerification(null)
    return data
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
      const [dbUsers] = await Promise.all([apiRequest('/users'), loadEmails()])
      setUsers(dbUsers.length ? dbUsers : [data.user])
      setCurrentUser(data.user)
      setSessionClosedNotice(null)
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
    setUsers([])
    clearLocalEmails()
    clearSensitiveBrowserStorage()
    apiRequest('/auth/logout', { method: 'POST' }).catch(() => {})
  }

  const deleteAccount = async (password, confirmation) => {
    await apiRequest('/auth/account', {
      method: 'DELETE',
      body: JSON.stringify({ password, confirmation })
    })
    setCurrentUser(null)
    setUsers([])
    clearLocalEmails()
    setSessionClosedNotice(null)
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

  const upgradeUserPlan = async (userId, planId, newLimit) => {
    const updatedUser = await apiRequest(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ plan: planId, storageLimit: newLimit })
    })
    setUsers(prev => prev.map(user => user.id === userId ? updatedUser : user))
    setCurrentUser(prev => prev?.id === userId ? updatedUser : prev)
    return updatedUser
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
    persistUserUpdate(userId, nextBlocked ? { isBlocked: true } : { isBlocked: false, failedLoginAttempts: 0 })
    if (currentUser && currentUser.id === userId) {
      if (nextBlocked) {
        forceCloseBlockedSession()
      } else {
        setCurrentUser(prev => ({ ...prev, isBlocked: false, failedLoginAttempts: 0 }))
      }
    }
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

  return (
    <AuthContext.Provider
      value={{
        users,
        refreshUsers,
        currentUser,
        isLoadingAuth,
        sessionClosedNotice,
        clearSessionClosedNotice,
        pendingVerification,
        setPendingVerification,
        resetPasswordTokenData,
        setResetPasswordTokenData,
        register,
        verifyAccount,
        resendVerificationEmail,
        login,
        logout,
        deleteAccount,
        requestPasswordReset,
        validateResetToken,
        resetPassword,
        updateProfile,
        upgradeUserPlan,
        adminToggleBlockUser,
        adminResetUserPassword,
        adminUpdateUserPlan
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
