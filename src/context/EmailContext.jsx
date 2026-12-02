import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { apiRequest } from '../utils/api'

const EmailContext = createContext(null)

export const EmailProvider = ({ children }) => {
  const [emails, setEmails] = useState([])
  const [activeEmail, setActiveEmail] = useState(null)
  const [isInboxOpen, setIsInboxOpen] = useState(false)
  const [lastNotification, setLastNotification] = useState(null)
  const notifyTimerRef = useRef(null)

  useEffect(() => {
    let isMounted = true
    const loadEmailData = async () => {
      try {
        const dbEmails = await apiRequest('/emails')
        if (isMounted) {
          setEmails(dbEmails)
        }
      } catch (e) {
      }
    }
    loadEmailData()
    return () => {
      isMounted = false
      if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current)
    }
  }, [])

  const dismissNotification = () => {
    if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current)
    setLastNotification(null)
  }

  const openEmailInInbox = (emailObj) => {
    if (emailObj) {
      setActiveEmail(emailObj)
      if (!emailObj.isRead) {
        markAsRead(emailObj.id)
      }
    }
    setIsInboxOpen(true)
    dismissNotification()
  }

  const sendEmail = async ({ to, subject, type, body, token, actionUrl }) => {
    const payload = {
      id: 'email_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      to,
      from: 'onboarding@resend.dev',
      subject,
      type,
      body,
      token,
      actionUrl,
      isRead: false,
      sentAt: new Date().toISOString()
    }

    let savedEmail = payload
    try {
      savedEmail = await apiRequest('/send-email', {
        method: 'POST',
        body: JSON.stringify(payload)
      })
    } catch (e) {
      try {
        savedEmail = await apiRequest('/emails', {
          method: 'POST',
          body: JSON.stringify({
            ...payload,
            deliveryStatus: 'error',
            deliveryNote: 'Reinicia npm run dev para habilitar /api/send-email con Resend.'
          })
        })
      } catch (err) {
      }
    }

    setEmails(prev => [savedEmail, ...prev])
    setLastNotification(savedEmail)
    if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current)
    notifyTimerRef.current = setTimeout(() => {
      setLastNotification(null)
    }, 10000)

    return savedEmail
  }

  const markAsRead = async (emailId) => {
    setEmails(prev => prev.map(em => em.id === emailId ? { ...em, isRead: true } : em))
    try {
      await apiRequest(`/emails/${emailId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead: true })
      })
    } catch (e) {
    }
  }

  const deleteEmail = async (emailId) => {
    setEmails(prev => prev.filter(em => em.id !== emailId))
    if (activeEmail?.id === emailId) {
      setActiveEmail(null)
    }
    try {
      await apiRequest(`/emails/${emailId}`, { method: 'DELETE' })
    } catch (e) {
    }
  }

  const clearAllEmails = async () => {
    setEmails([])
    setActiveEmail(null)
    try {
      await apiRequest('/emails', { method: 'DELETE' })
    } catch (e) {
    }
  }

  const unreadCount = emails.filter(e => !e.isRead).length

  return (
    <EmailContext.Provider
      value={{
        emails,
        activeEmail,
        setActiveEmail,
        isInboxOpen,
        setIsInboxOpen,
        lastNotification,
        dismissNotification,
        openEmailInInbox,
        sendEmail,
        markAsRead,
        deleteEmail,
        clearAllEmails,
        unreadCount
      }}
    >
      {children}
    </EmailContext.Provider>
  )
}

export const useEmail = () => {
  const context = useContext(EmailContext)
  if (!context) throw new Error('useEmail must be used within EmailProvider')
  return context
}
