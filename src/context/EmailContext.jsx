import React, { createContext, useContext, useState, useEffect } from 'react'
import { apiRequest } from '../utils/api'

const EmailContext = createContext(null)

export const EmailProvider = ({ children }) => {
  const [emails, setEmails] = useState([])
  const [activeEmail, setActiveEmail] = useState(null)
  const [isInboxOpen, setIsInboxOpen] = useState(false)
  const [emailServiceConfig, setEmailServiceConfigState] = useState({
    serviceId: '',
    templateId: '',
    publicKey: ''
  })

  useEffect(() => {
    let isMounted = true
    const loadEmailData = async () => {
      try {
        const [dbEmails, dbConfig] = await Promise.all([
          apiRequest('/emails'),
          apiRequest('/email-config')
        ])
        if (isMounted) {
          setEmails(dbEmails)
          if (dbConfig) setEmailServiceConfigState(dbConfig)
        }
      } catch (e) {
      }
    }
    loadEmailData()
    return () => {
      isMounted = false
    }
  }, [])

  const setEmailServiceConfig = async (nextConfig) => {
    setEmailServiceConfigState(nextConfig)
    try {
      await apiRequest('/email-config', {
        method: 'PUT',
        body: JSON.stringify(nextConfig)
      })
    } catch (e) {
    }
  }

  const sendEmail = async ({ to, subject, type, body, token, actionUrl }) => {
    const newEmail = {
      id: 'email_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      to,
      from: 'CloudBox Auth <soporte@cloudbox.com>',
      subject,
      type,
      body,
      token,
      actionUrl,
      isRead: false,
      sentAt: new Date().toISOString()
    }

    setEmails(prev => [newEmail, ...prev])

    try {
      await apiRequest('/emails', {
        method: 'POST',
        body: JSON.stringify(newEmail)
      })
    } catch (e) {
    }

    if (emailServiceConfig.serviceId && emailServiceConfig.templateId && emailServiceConfig.publicKey) {
      try {
        await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: emailServiceConfig.serviceId,
            template_id: emailServiceConfig.templateId,
            user_id: emailServiceConfig.publicKey,
            template_params: {
              to_email: to,
              subject: subject,
              message: body,
              verification_code: token || '',
              action_link: actionUrl || ''
            }
          })
        })
      } catch (err) {
      }
    }

    return newEmail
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
        sendEmail,
        markAsRead,
        deleteEmail,
        clearAllEmails,
        unreadCount,
        emailServiceConfig,
        setEmailServiceConfig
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
