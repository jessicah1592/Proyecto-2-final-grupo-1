import React, { createContext, useContext, useState, useEffect } from 'react'
import { generateId } from '../utils/helpers'
import { apiRequest } from '../utils/api'

const ChatContext = createContext(null)

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([])
  const [activeTab, setActiveTab] = useState('general')
  const [isChatOpen, setIsChatOpen] = useState(false)

  useEffect(() => {
    let isMounted = true
    const loadMessages = async () => {
      try {
        const dbMessages = await apiRequest('/chat-messages')
        if (isMounted) setMessages(dbMessages)
      } catch (e) {
      }
    }
    loadMessages()
    return () => {
      isMounted = false
    }
  }, [])

  const sendMessage = ({ text, senderId, senderName, senderAvatar, channelId = 'general' }) => {
    if (!text || !text.trim()) return

    const newMessage = {
      id: generateId(),
      senderId,
      senderName,
      senderAvatar,
      channelId,
      text: text.trim(),
      isModerated: false,
      createdAt: new Date().toISOString()
    }

    setMessages(prev => [...prev, newMessage])
    apiRequest('/chat-messages', {
      method: 'POST',
      body: JSON.stringify(newMessage)
    }).catch(() => {})
    return newMessage
  }

  const adminDeleteMessage = (messageId) => {
    setMessages(prev => prev.filter(m => m.id !== messageId))
    apiRequest(`/chat-messages/${messageId}`, { method: 'DELETE' }).catch(() => {})
  }

  const adminFlagMessage = (messageId) => {
    const target = messages.find(m => m.id === messageId)
    if (!target) return
    const nextModerated = !target.isModerated
    setMessages(prev => prev.map(m => m.id === messageId ? { ...m, isModerated: nextModerated } : m))
    apiRequest(`/chat-messages/${messageId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isModerated: nextModerated })
    }).catch(() => {})
  }

  return (
    <ChatContext.Provider
      value={{
        messages,
        activeTab,
        setActiveTab,
        isChatOpen,
        setIsChatOpen,
        sendMessage,
        adminDeleteMessage,
        adminFlagMessage
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export const useChat = () => {
  const context = useContext(ChatContext)
  if (!context) throw new Error('useChat must be used within ChatProvider')
  return context
}
