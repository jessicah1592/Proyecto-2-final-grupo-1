import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { apiRequest } from '../utils/api'

const EmailContext = createContext(null)

export const EmailProvider = ({ children }) => {
  const [emails, setEmails] = useState([])
  const [activeEmail, setActiveEmail] = useState(null)
  const [isInboxOpen, setIsInboxOpen] = useState(false)
  const [lastNotification, setLastNotification] = useState(null)
  const notifyTimerRef = useRef(null)
  const emailsRef = useRef([])
  const hasLoadedRef = useRef(false)

  useEffect(() => {
    emailsRef.current = emails
  }, [emails])

  useEffect(() => {
    return () => {
      if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current)
    }
  }, [])

  const loadEmails = async () => {
    try {
      const dbEmails = await apiRequest('/emails')
      emailsRef.current = dbEmails
      hasLoadedRef.current = true
      setEmails(dbEmails)
      return dbEmails
    } catch (e) {
      return []
    }
  }

  const clearLocalEmails = () => {
    emailsRef.current = []
    hasLoadedRef.current = false
    setEmails([])
    setActiveEmail(null)
    setIsInboxOpen(false)
    dismissNotification()
  }

  const dismissNotification = () => {
    if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current)
    setLastNotification(null)
  }

  const addEmailRecord = (emailRecord) => {
    if (!emailRecord) return
    setEmails(prev => [emailRecord, ...prev.filter(e => e.id !== emailRecord.id)])
    setLastNotification(emailRecord)
    if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current)
    notifyTimerRef.current = setTimeout(() => {
      setLastNotification(null)
    }, 10000)
  }

  // Recarga el buzón desde el servidor y avisa si llegó una notificación de moderación para `notifyTo`
  const refreshEmails = async (notifyTo) => {
    if (!hasLoadedRef.current) return
    try {
      const dbEmails = await apiRequest('/emails')
      const knownIds = new Set(emailsRef.current.map(e => e.id))
      const fresh = dbEmails.filter(e => !knownIds.has(e.id))
      emailsRef.current = dbEmails
      setEmails(dbEmails)
      if (notifyTo) {
        const target = fresh.find(
          e => e.type === 'MODERATION' && (e.to || '').toLowerCase() === String(notifyTo).toLowerCase()
        )
        if (target) {
          setLastNotification(target)
          if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current)
          notifyTimerRef.current = setTimeout(() => setLastNotification(null), 10000)
        }
      }
    } catch (e) {
    }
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
      subject,
      type,
      body,
      token,
      actionUrl,
      isRead: false,
      sentAt: new Date().toISOString()
    }

    const savedEmail = await apiRequest('/send-email', {
      method: 'POST',
      body: JSON.stringify(payload)
    })

    addEmailRecord(savedEmail)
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
        addEmailRecord,
        loadEmails,
        clearLocalEmails,
        refreshEmails,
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
