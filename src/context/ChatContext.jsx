import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from 'react'
import { apiRequest } from '../utils/api'
import { useAuth } from './AuthContext'

const ChatContext = createContext(null)

const POLL_INTERVAL_MS = 5000
const TOAST_DURATION_MS = 7000

const lastReadStorageKey = (userId) => `cloudbox_chat_last_read_${userId}`

const readLastRead = (userId) => {
  if (!userId) return {}
  try {
    const raw = window.localStorage.getItem(lastReadStorageKey(userId))
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch (e) {
    return {}
  }
}

const writeLastRead = (userId, value) => {
  if (!userId) return
  try {
    window.localStorage.setItem(lastReadStorageKey(userId), JSON.stringify(value))
  } catch (e) {
  }
}

export const ChatProvider = ({ children }) => {
  const { currentUser } = useAuth()
  const [messages, setMessages] = useState([])
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [lastReadByUser, setLastReadByUser] = useState({})
  const [incomingToast, setIncomingToast] = useState(null)

  const currentUserId = currentUser?.id || null
  const isAdmin = currentUser?.role === 'admin'

  const isChatOpenRef = useRef(isChatOpen)
  const selectedUserIdRef = useRef(selectedUserId)
  const lastReadRef = useRef(lastReadByUser)
  const messagesRef = useRef(messages)
  const knownIdsRef = useRef(null)

  useEffect(() => {
    isChatOpenRef.current = isChatOpen
  }, [isChatOpen])
  useEffect(() => {
    selectedUserIdRef.current = selectedUserId
  }, [selectedUserId])
  useEffect(() => {
    lastReadRef.current = lastReadByUser
  }, [lastReadByUser])
  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  const isReceived = useCallback(
    (m) => Boolean(currentUserId) && m.recipientId === currentUserId && m.senderId !== currentUserId,
    [currentUserId]
  )

  const isUnread = useCallback(
    (m, lastRead) => {
      if (!isReceived(m) || m.isModerated) return false
      const seenAt = lastRead[m.senderId]
      return !seenAt || new Date(m.createdAt) > new Date(seenAt)
    },
    [isReceived]
  )

  const persistLastRead = useCallback(
    (updater) => {
      setLastReadByUser(prev => {
        const next = updater(prev)
        if (next === prev) return prev
        lastReadRef.current = next
        writeLastRead(currentUserId, next)
        return next
      })
    },
    [currentUserId]
  )

  const markConversationAsRead = useCallback(
    (otherUserId, sourceMessages) => {
      if (!currentUserId || !otherUserId) return
      const list = sourceMessages || messagesRef.current
      const latest = list
        .filter(m => m.senderId === otherUserId && m.recipientId === currentUserId)
        .reduce((max, m) => (!max || new Date(m.createdAt) > new Date(max) ? m.createdAt : max), null)
      if (!latest) return
      persistLastRead(prev => {
        const current = prev[otherUserId]
        if (current && new Date(current) >= new Date(latest)) return prev
        return { ...prev, [otherUserId]: latest }
      })
    },
    [currentUserId, persistLastRead]
  )

  const markAllChatAsRead = useCallback(() => {
    if (!currentUserId) return
    persistLastRead(prev => {
      const next = { ...prev }
      let changed = false
      messagesRef.current.forEach(m => {
        if (m.recipientId === currentUserId && m.senderId !== currentUserId) {
          const current = next[m.senderId]
          if (!current || new Date(current) < new Date(m.createdAt)) {
            next[m.senderId] = m.createdAt
            changed = true
          }
        }
      })
      return changed ? next : prev
    })
  }, [currentUserId, persistLastRead])

  const loadMessages = useCallback(async () => {
    if (!currentUserId) {
      setMessages([])
      return
    }
    try {
      // El admin carga todo (moderación); los demás solo sus conversaciones 1 a 1
      const path = isAdmin ? '/chat-messages' : `/chat-messages?userId=${encodeURIComponent(currentUserId)}`
      const dbMessages = await apiRequest(path)
      setMessages(dbMessages)

      // Detección de mensajes entrantes nuevos (solo después de la primera carga)
      if (knownIdsRef.current === null) {
        knownIdsRef.current = new Set(dbMessages.map(m => m.id))
        return
      }

      const known = knownIdsRef.current
      const fresh = dbMessages.filter(
        m =>
          !known.has(m.id) &&
          m.recipientId === currentUserId &&
          m.senderId !== currentUserId &&
          !m.isModerated
      )
      dbMessages.forEach(m => known.add(m.id))

      if (fresh.length > 0) {
        const latest = fresh[fresh.length - 1]
        const viewingThatConversation =
          isChatOpenRef.current && selectedUserIdRef.current === latest.senderId
        if (!isChatOpenRef.current) {
          setIncomingToast({
            id: latest.id,
            senderId: latest.senderId,
            senderName: latest.senderName,
            senderAvatar: latest.senderAvatar,
            text: latest.text,
            extraCount: fresh.length - 1
          })
        }
        if (viewingThatConversation) {
          markConversationAsRead(latest.senderId, dbMessages)
        }
      }
    } catch (e) {
    }
  }, [currentUserId, isAdmin, markConversationAsRead])

  // Cambio de usuario: reinicia estado y carga marca de última lectura desde localStorage
  useEffect(() => {
    knownIdsRef.current = null
    setSelectedUserId(null)
    setIncomingToast(null)
    const stored = readLastRead(currentUserId)
    lastReadRef.current = stored
    setLastReadByUser(stored)
  }, [currentUserId])

  // Carga inicial y polling continuo mientras haya sesión (sin reiniciar selectedUserId)
  useEffect(() => {
    if (!currentUserId) {
      setMessages([])
      return
    }
    loadMessages()
    const timer = setInterval(loadMessages, POLL_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [currentUserId, loadMessages])

  // Si se está viendo una conversación con el chat abierto, se marca como leída
  useEffect(() => {
    if (isChatOpen && selectedUserId) {
      markConversationAsRead(selectedUserId)
    }
  }, [isChatOpen, selectedUserId, messages, markConversationAsRead])

  // Abrir el chat descarta el aviso emergente
  useEffect(() => {
    if (isChatOpen) setIncomingToast(null)
  }, [isChatOpen])

  useEffect(() => {
    if (!incomingToast) return
    const timer = setTimeout(() => setIncomingToast(null), TOAST_DURATION_MS)
    return () => clearTimeout(timer)
  }, [incomingToast])

  const unreadChatCount = useMemo(
    () => messages.filter(m => isUnread(m, lastReadByUser)).length,
    [messages, lastReadByUser, isUnread]
  )

  const getUnreadCountForUser = useCallback(
    (otherUserId) =>
      messages.filter(m => m.senderId === otherUserId && isUnread(m, lastReadByUser)).length,
    [messages, lastReadByUser, isUnread]
  )

  const dismissIncomingToast = () => setIncomingToast(null)

  const openConversationWith = (otherUserId) => {
    setSelectedUserId(otherUserId)
    setIsChatOpen(true)
    setIncomingToast(null)
  }

  const getConversation = useCallback(
    (otherUserId) => {
      if (!currentUserId || !otherUserId) return []
      return messages
        .filter(
          m =>
            (m.senderId === currentUserId && m.recipientId === otherUserId) ||
            (m.senderId === otherUserId && m.recipientId === currentUserId)
        )
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    },
    [messages, currentUserId]
  )

  const sendMessage = async ({ text, recipientId }) => {
    if (!currentUserId) throw new Error('Debes iniciar sesión para chatear.')
    if (!recipientId) throw new Error('Selecciona un usuario para iniciar la conversación.')
    if (!text || !text.trim()) return null

    const saved = await apiRequest('/chat-messages', {
      method: 'POST',
      body: JSON.stringify({
        senderId: currentUserId,
        recipientId,
        text: text.trim()
      })
    })
    if (knownIdsRef.current) knownIdsRef.current.add(saved.id)
    setMessages(prev => [...prev, saved])
    return saved
  }

  const adminDeleteMessage = (messageId) => {
    setMessages(prev => prev.map(m => (m.id === messageId ? { ...m, isModerated: true } : m)))
    apiRequest(`/chat-messages/${messageId}`, { method: 'DELETE' }).catch(() => {})
  }

  const adminFlagMessage = (messageId) => {
    const target = messages.find(m => m.id === messageId)
    if (!target) return
    const nextModerated = !target.isModerated
    setMessages(prev => prev.map(m => (m.id === messageId ? { ...m, isModerated: nextModerated } : m)))
    apiRequest(`/chat-messages/${messageId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isModerated: nextModerated })
    }).catch(() => {})
  }

  return (
    <ChatContext.Provider
      value={{
        messages,
        isChatOpen,
        setIsChatOpen,
        selectedUserId,
        setSelectedUserId,
        getConversation,
        refreshMessages: loadMessages,
        sendMessage,
        adminDeleteMessage,
        adminFlagMessage,
        lastReadByUser,
        unreadChatCount,
        getUnreadCountForUser,
        markConversationAsRead,
        markAllChatAsRead,
        incomingToast,
        dismissIncomingToast,
        openConversationWith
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
