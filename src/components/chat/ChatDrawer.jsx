import React, { useState, useRef, useEffect } from 'react'
import {
  X,
  Send,
  MessageSquare,
  ShieldAlert,
  Trash2,
  AlertTriangle,
  ArrowLeft,
  Lock,
  Search
} from 'lucide-react'
import { useChat } from '../../context/ChatContext'
import { useAuth } from '../../context/AuthContext'

export const ChatToast = () => {
  const { incomingToast, dismissIncomingToast, openConversationWith, isChatOpen } = useChat()

  if (!incomingToast || isChatOpen) return null

  return (
    <div className="fixed bottom-4 right-4 z-[60] max-w-xs w-full bg-white rounded-2xl shadow-2xl border border-indigo-200 p-3.5 animate-in slide-in-from-bottom-5 duration-200">
      <div className="flex items-start gap-3">
        <img
          src={incomingToast.senderAvatar}
          alt={incomingToast.senderName}
          className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-800 truncate">
              Nuevo mensaje de {incomingToast.senderName}
            </p>
            <button
              onClick={dismissIncomingToast}
              className="p-0.5 text-slate-400 hover:text-slate-600 rounded shrink-0"
              title="Cerrar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{incomingToast.text}</p>
          {incomingToast.extraCount > 0 && (
            <p className="text-[10px] text-slate-400 mt-0.5">
              y {incomingToast.extraCount} mensaje(s) más
            </p>
          )}
          <button
            onClick={() => openConversationWith(incomingToast.senderId)}
            className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 rounded-lg transition-colors"
          >
            <MessageSquare className="w-3 h-3" />
            <span>Abrir conversación</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export const ChatDrawer = () => {
  const { currentUser, users, refreshUsers } = useAuth()
  const {
    isChatOpen,
    setIsChatOpen,
    selectedUserId,
    setSelectedUserId,
    getConversation,
    getUnreadCountForUser,
    markConversationAsRead,
    refreshMessages,
    sendMessage,
    adminDeleteMessage,
    adminFlagMessage
  } = useChat()

  const [inputText, setInputText] = useState('')
  const [search, setSearch] = useState('')
  const [sendError, setSendError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef(null)

  const isAdmin = currentUser?.role === 'admin'
  const otherUsers = users.filter(u => currentUser && u.id !== currentUser.id)
  const filteredUsers = otherUsers.filter(
    u =>
      (u.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(search.toLowerCase())
  )
  const selectedUser = otherUsers.find(u => u.id === selectedUserId) || null
  const conversation = selectedUser ? getConversation(selectedUser.id) : []

  // Historial no disponible si alguno de los dos usuarios (no admin) está bloqueado
  const involvesAdmin = isAdmin || selectedUser?.role === 'admin'
  const historyUnavailable = Boolean(
    selectedUser && !involvesAdmin && (selectedUser.isBlocked || currentUser?.isBlocked)
  )
  const canSend = Boolean(selectedUser && !selectedUser.isBlocked && !currentUser?.isBlocked)

  useEffect(() => {
    if (isChatOpen) {
      refreshMessages()
      refreshUsers()
    }
  }, [isChatOpen])

  useEffect(() => {
    if (isChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [conversation.length, isChatOpen, selectedUserId])

  useEffect(() => {
    setSendError('')
  }, [selectedUserId])

  if (!isChatOpen) return null

  const handleSend = async (e) => {
    e.preventDefault()
    if (!inputText.trim() || !currentUser || !selectedUser || isSending) return
    setSendError('')
    setIsSending(true)
    try {
      await sendMessage({ text: inputText, recipientId: selectedUser.id })
      setInputText('')
    } catch (err) {
      setSendError(err.message || 'No se pudo enviar el mensaje.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 w-96 max-w-[calc(100vw-2rem)] h-[540px] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-200">
      <div className="p-4 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {selectedUser ? (
            <button
              onClick={() => setSelectedUserId(null)}
              className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 shrink-0"
              title="Volver a la lista de usuarios"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
          )}
          <div className="min-w-0">
            {selectedUser ? (
              <>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm truncate">{selectedUser.name}</h3>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      selectedUser.isBlocked ? 'bg-rose-400' : 'bg-emerald-400'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-indigo-100 truncate">
                  {selectedUser.isBlocked ? 'Cuenta bloqueada' : 'Conversación privada'}
                </p>
              </>
            ) : (
              <>
                <h3 className="font-bold text-sm">Mensajes Directos</h3>
                <p className="text-[11px] text-indigo-100">Chat privado entre usuarios</p>
              </>
            )}
          </div>
        </div>

        <button
          onClick={() => setIsChatOpen(false)}
          className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {!currentUser ? (
        <div className="flex-1 flex items-center justify-center text-center p-6 text-xs text-slate-400 bg-slate-50/50">
          Inicia sesión para chatear con otros usuarios.
        </div>
      ) : !selectedUser ? (
        <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/50">
          <div className="p-3 border-b border-slate-100 bg-white">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar usuario..."
                className="w-full pl-8 pr-3 py-2 bg-slate-100 rounded-xl text-xs outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredUsers.length === 0 ? (
              <p className="text-center py-12 text-slate-400 text-xs">No hay usuarios disponibles.</p>
            ) : (
              filteredUsers.map(u => {
                const lastMsg = getConversation(u.id).slice(-1)[0]
                const unread = getUnreadCountForUser(u.id)
                return (
                  <button
                    key={u.id}
                    onClick={() => {
                      setSelectedUserId(u.id)
                      markConversationAsRead(u.id)
                    }}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all ${
                      unread > 0
                        ? 'bg-indigo-50 border border-indigo-200 shadow-sm hover:bg-indigo-100/70'
                        : 'hover:bg-white hover:shadow-sm border border-transparent'
                    }`}
                  >
                    <img
                      src={u.avatar}
                      alt={u.name}
                      className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-800 truncate">{u.name}</span>
                        {u.role === 'admin' && (
                          <span className="text-[9px] bg-rose-600 text-white uppercase font-bold px-1.5 rounded">
                            Admin
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[11px] truncate ${
                          unread > 0 ? 'text-slate-800 font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {lastMsg && !(u.isBlocked && u.role !== 'admin' && !isAdmin)
                          ? lastMsg.isModerated
                            ? 'Este mensaje ha sido eliminado por el equipo de moderación'
                            : lastMsg.text
                          : u.email}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {unread > 0 && (
                        <span className="flex h-4 min-w-[1rem] px-1 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                          {unread > 99 ? '99+' : unread}
                        </span>
                      )}
                      {u.isBlocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                          <Lock className="w-3 h-3" />
                          Bloqueado
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                          Activo
                        </span>
                      )}
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
            {historyUnavailable ? (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-rose-800">Historial no disponible</p>
                  <p className="leading-relaxed">
                    {currentUser.isBlocked
                      ? 'Tu cuenta está bloqueada, por lo que no puedes acceder al historial de conversaciones.'
                      : `La cuenta de ${selectedUser.name} está bloqueada. El historial volverá a estar disponible cuando ambas cuentas estén activas.`}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {selectedUser.isBlocked && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>La cuenta de {selectedUser.name} está bloqueada. No se pueden enviar mensajes nuevos.</span>
                  </div>
                )}
                {conversation.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs">
                    No hay mensajes aún. ¡Comienza la conversación con {selectedUser.name}!
                  </div>
                ) : (
                  conversation.map(msg => {
                    const isMe = msg.senderId === currentUser.id
                    const senderUser = users.find(u => u.id === msg.senderId)
                    const displayAvatar = senderUser?.avatar || msg.senderAvatar
                    const displayName = senderUser?.name || msg.senderName
                    return (
                      <div
                        key={msg.id}
                        className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : 'flex-row'} items-start group`}
                      >
                        <img
                          src={displayAvatar}
                          alt={displayName}
                          className="w-7 h-7 rounded-lg object-cover ring-1 ring-slate-200 shrink-0 mt-0.5"
                        />

                        <div className={`max-w-[78%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-[10px] font-bold text-slate-600 truncate max-w-[120px]">
                              {displayName}
                            </span>
                            <span className="text-[9px] text-slate-400">
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>

                          <div
                            className={`p-3 rounded-2xl text-xs relative ${
                              msg.isModerated
                                ? 'bg-rose-50 text-rose-700 border border-rose-200 italic'
                                : isMe
                                ? 'bg-indigo-600 text-white rounded-tr-none shadow-sm'
                                : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-none shadow-sm'
                            }`}
                          >
                            {msg.isModerated ? (
                              <span className="flex items-center gap-1 text-[11px]">
                                <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />
                                Este mensaje ha sido eliminado por el equipo de moderación
                              </span>
                            ) : (
                              <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                            )}

                            {isAdmin && (
                              <div className="mt-1.5 pt-1 border-t border-slate-100 flex items-center gap-2 justify-end">
                                <button
                                  onClick={() => adminFlagMessage(msg.id)}
                                  title="Alternar moderación"
                                  className="text-[10px] font-semibold text-amber-600 hover:text-amber-800 flex items-center gap-1"
                                >
                                  <ShieldAlert className="w-3 h-3" />
                                  <span>{msg.isModerated ? 'Restaurar' : 'Moderar'}</span>
                                </button>
                                <button
                                  onClick={() => adminDeleteMessage(msg.id)}
                                  title="Eliminar mensaje definitivamente"
                                  className="text-[10px] font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Eliminar</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          {sendError && (
            <div className="px-3 py-2 bg-rose-50 border-t border-rose-200 text-[11px] text-rose-700">
              {sendError}
            </div>
          )}

          <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder={canSend ? `Mensaje para ${selectedUser.name}...` : 'Mensajería no disponible'}
              disabled={!canSend}
              className="flex-1 px-3.5 py-2 bg-slate-100 rounded-xl text-xs outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!canSend || !inputText.trim() || isSending}
              className="p-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white rounded-xl shadow-sm transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}
    </div>
  )
}
