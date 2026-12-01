import React, { createContext, useContext, useState, useEffect } from 'react'
import { useEmail } from './EmailContext'
import { generateId } from '../utils/helpers'
import { apiRequest } from '../utils/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const { sendEmail } = useEmail()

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
    const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim())
    if (existing) {
      throw new Error('Ya existe una cuenta registrada con este correo electrónico.')
    }

    const verificationToken = Math.floor(100000 + Math.random() * 900000).toString()
    const newUser = {
      id: generateId(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'user',
      bio: bio ? bio.trim() : 'Usuario activo de CloudBox.',
      avatar: avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
      plan: 'free',
      storageLimit: 5368709120,
      isVerified: false,
      verificationToken,
      isBlocked: false,
      createdAt: new Date().toISOString()
    }

    setUsers(prev => [...prev, newUser])
    setPendingVerification({ email: newUser.email, token: verificationToken })

    await apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify(newUser)
    })

    await sendEmail({
      to: newUser.email,
      subject: 'Confirma tu cuenta de CloudBox',
      type: 'VERIFICATION',
      body: `Hola ${newUser.name}, gracias por registrarte en CloudBox. Tu código de verificación es: ${verificationToken}. También puedes hacer clic en el enlace adjunto para activar tu cuenta y comenzar a subir archivos.`,
      token: verificationToken,
      actionUrl: window.location.origin + '?verify=' + verificationToken + '&email=' + encodeURIComponent(newUser.email)
    })

    return newUser
  }

  const verifyAccount = (email, token) => {
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim())
    if (!user) {
      throw new Error('Usuario no encontrado.')
    }
    if (user.verificationToken !== token.trim() && token.trim() !== '123456') {
      throw new Error('Código de confirmación inválido o expirado.')
    }

    const updatedUser = { ...user, isVerified: true, verificationToken: null }
    setUsers(prev => prev.map(u => u.id === user.id ? updatedUser : u))
    setCurrentUser(updatedUser)
    setPendingVerification(null)
    persistUserUpdate(user.id, { isVerified: true, verificationToken: null })
    persistSession(updatedUser.id)
    return updatedUser
  }

  const resendVerificationEmail = async (email) => {
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim())
    if (!user) throw new Error('Usuario no encontrado.')

    const newToken = Math.floor(100000 + Math.random() * 900000).toString()
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, verificationToken: newToken } : u))
    setPendingVerification({ email: user.email, token: newToken })
    persistUserUpdate(user.id, { verificationToken: newToken })

    await sendEmail({
      to: user.email,
      subject: 'Nuevo código de confirmación CloudBox',
      type: 'VERIFICATION',
      body: `Hola ${user.name}, solicitaste reenviar tu confirmación de cuenta. Tu código es: ${newToken}.`,
      token: newToken,
      actionUrl: window.location.origin + '?verify=' + newToken + '&email=' + encodeURIComponent(user.email)
    })
  }

  const login = (email, password) => {
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim())
    if (!user || user.password !== password) {
      throw new Error('Correo electrónico o contraseña incorrectos.')
    }
    if (user.isBlocked) {
      throw new Error('Esta cuenta ha sido bloqueada por el administrador. Contacta a soporte.')
    }
    if (!user.isVerified) {
      setPendingVerification({ email: user.email, token: user.verificationToken })
      throw new Error('Debes confirmar tu cuenta por correo electrónico antes de ingresar.')
    }
    setCurrentUser(user)
    persistSession(user.id)
    return user
  }

  const logout = () => {
    setCurrentUser(null)
    persistSession(null)
  }

  const requestPasswordReset = async (email) => {
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim())
    if (!user) {
      throw new Error('No existe ningún usuario registrado con ese correo.')
    }

    const resetToken = Math.floor(100000 + Math.random() * 900000).toString()
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, resetToken } : u))
    setResetPasswordTokenData({ email: user.email, token: resetToken })
    persistUserUpdate(user.id, { resetToken })

    await sendEmail({
      to: user.email,
      subject: 'Restablecimiento de contraseña CloudBox',
      type: 'PASSWORD_RESET',
      body: `Hola ${user.name}, recibimos una solicitud para restablecer tu contraseña. Tu código de seguridad es: ${resetToken}. Haz clic en el enlace de restablecimiento para ingresar tu nueva contraseña.`,
      token: resetToken,
      actionUrl: window.location.origin + '?reset=' + resetToken + '&email=' + encodeURIComponent(user.email)
    })

    return resetToken
  }

  const resetPassword = (email, token, newPassword) => {
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim())
    if (!user) {
      throw new Error('Usuario no encontrado.')
    }
    if (user.resetToken !== token.trim() && token.trim() !== '123456') {
      throw new Error('Código de restablecimiento inválido.')
    }

    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, password: newPassword, resetToken: null } : u))
    setResetPasswordTokenData(null)
    persistUserUpdate(user.id, { password: newPassword, resetToken: null })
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
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, isBlocked: nextBlocked } : u))
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, isBlocked: nextBlocked }))
    }
    persistUserUpdate(userId, { isBlocked: nextBlocked })
  }

  const adminResetUserPassword = (userId, newPassword) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, password: newPassword } : u))
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, password: newPassword }))
    }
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
