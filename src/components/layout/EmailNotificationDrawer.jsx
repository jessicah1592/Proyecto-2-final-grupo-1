import React, { useState } from 'react'
import {
  X,
  Mail,
  Trash2,
  CheckCircle,
  KeyRound,
  ExternalLink,
  Copy,
  Clock,
  ShieldCheck,
  Inbox,
  AlertTriangle
} from 'lucide-react'
import { useEmail } from '../../context/EmailContext'
import { formatDate } from '../../utils/helpers'

export const EmailToast = () => {
  const { lastNotification, dismissNotification, openEmailInInbox } = useEmail()

  if (!lastNotification) return null

  const isSent = lastNotification.deliveryStatus === 'sent'

  return (
    <div className="fixed top-20 right-4 z-[60] max-w-sm w-full bg-white rounded-2xl shadow-2xl border border-indigo-200 p-4 animate-in slide-in-from-right duration-200">
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
          isSent ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'
        }`}>
          <Mail className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
              isSent ? 'text-emerald-700 bg-emerald-50' : 'text-amber-700 bg-amber-50'
            }`}>
              {isSent ? 'Enviado vía Gmail' : 'Aviso Gmail SMTP'}
            </span>
            <button
              onClick={dismissNotification}
              className="p-0.5 text-slate-400 hover:text-slate-600 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs font-bold text-slate-800 mt-1 truncate">{lastNotification.subject}</p>
          <p className="text-[11px] text-slate-500 truncate">Para: {lastNotification.to}</p>
          {lastNotification.deliveryNote && (
            <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{lastNotification.deliveryNote}</p>
          )}
          <button
            onClick={() => openEmailInInbox(lastNotification)}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>Ver Detalle del Correo</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export const EmailNotificationDrawer = ({ onConfirmToken, onResetToken }) => {
  const {
    emails,
    activeEmail,
    setActiveEmail,
    isInboxOpen,
    setIsInboxOpen,
    markAsRead,
    deleteEmail,
    clearAllEmails
  } = useEmail()

  const [copiedToken, setCopiedToken] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState(false)

  if (!isInboxOpen) return null

  const handleSelectEmail = (em) => {
    setActiveEmail(em)
    if (!em.isRead) {
      markAsRead(em.id)
    }
  }

  const copyToClipboard = (text, mode = 'token') => {
    navigator.clipboard.writeText(text)
    if (mode === 'url') {
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2000)
    } else {
      setCopiedToken(true)
      setTimeout(() => setCopiedToken(false), 2000)
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsInboxOpen(false)
      }}
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-sm flex justify-end"
    >
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base">Buzón y Registro de Correos</h2>
              <p className="text-xs text-slate-500">Envíos reales vía Gmail SMTP (confirmación y restablecimiento)</p>
            </div>
          </div>

          <button
            onClick={() => setIsInboxOpen(false)}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto flex flex-col">
          {activeEmail ? (
            <div className="p-5 flex-1 flex flex-col">
              <button
                onClick={() => setActiveEmail(null)}
                className="self-start text-xs text-indigo-600 hover:text-indigo-800 font-semibold mb-4 flex items-center gap-1"
              >
                &larr; Volver a la lista de correos
              </button>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-sm space-y-4">
                <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 px-5 py-3 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-200" />
                    <span className="font-bold text-sm">CloudBox Gmail Mail</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/20">
                    {activeEmail.type}
                  </span>
                </div>

                <div className="px-5 pb-5 space-y-4">
                  <div className="border-b border-slate-200 pb-3">
                    <h3 className="text-base font-bold text-slate-900 mb-1.5">{activeEmail.subject}</h3>
                    <div className="text-xs text-slate-500 space-y-0.5">
                      <p><span className="font-semibold text-slate-600">De:</span> {activeEmail.from}</p>
                      <p><span className="font-semibold text-slate-600">Para:</span> {activeEmail.to}</p>
                      <p className="flex items-center gap-1 text-[11px] text-slate-400 pt-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{formatDate(activeEmail.sentAt)}</span>
                      </p>
                    </div>

                    {activeEmail.deliveryNote && (
                      <div className={`mt-2.5 p-2 rounded-lg text-[11px] flex items-start gap-1.5 border ${
                        activeEmail.deliveryStatus === 'sent'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {activeEmail.deliveryStatus === 'sent' ? (
                          <CheckCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        )}
                        <span>{activeEmail.deliveryNote}</span>
                      </div>
                    )}
                  </div>

                  <div className="py-1 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {activeEmail.body}
                  </div>

                  {activeEmail.token && (
                    <div className="p-3.5 bg-white border border-indigo-100 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-500 font-medium">Código de verificación:</span>
                        <button
                          onClick={() => copyToClipboard(activeEmail.token, 'token')}
                          className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedToken ? 'Copiado!' : 'Copiar código'}
                        </button>
                      </div>
                      <div className="text-2xl font-mono font-bold text-indigo-600 tracking-wider text-center py-1 bg-indigo-50/50 rounded-lg border border-indigo-100">
                        {activeEmail.token}
                      </div>
                    </div>
                  )}

                  {activeEmail.actionUrl && (
                    <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500">Enlace directo incluido en el correo:</span>
                        <button
                          onClick={() => copyToClipboard(activeEmail.actionUrl, 'url')}
                          className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedUrl ? 'Enlace copiado!' : 'Copiar enlace'}
                        </button>
                      </div>
                      <a
                        href={activeEmail.actionUrl}
                        onClick={(e) => {
                          e.preventDefault()
                          if (activeEmail.type === 'VERIFICATION' && onConfirmToken) {
                            onConfirmToken(activeEmail.to, activeEmail.token)
                            setIsInboxOpen(false)
                          } else if (activeEmail.type === 'PASSWORD_RESET' && onResetToken) {
                            onResetToken(activeEmail.to, activeEmail.token)
                            setIsInboxOpen(false)
                          }
                        }}
                        className="text-xs text-indigo-600 hover:underline break-all flex items-center gap-1 font-mono"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{activeEmail.actionUrl}</span>
                      </a>
                    </div>
                  )}

                  {activeEmail.type === 'VERIFICATION' && (
                    <button
                      onClick={() => {
                        if (onConfirmToken) onConfirmToken(activeEmail.to, activeEmail.token)
                        setIsInboxOpen(false)
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md shadow-emerald-200 transition-all"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Confirmar Cuenta Ahora</span>
                    </button>
                  )}

                  {activeEmail.type === 'PASSWORD_RESET' && activeEmail.token && (
                    <button
                      onClick={() => {
                        if (onResetToken) onResetToken(activeEmail.to, activeEmail.token)
                        setIsInboxOpen(false)
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 transition-all"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>Abrir Enlace de Restablecimiento</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-auto pt-4 flex justify-end">
                <button
                  onClick={() => deleteEmail(activeEmail.id)}
                  className="flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-800 font-semibold px-3 py-1.5 rounded-lg hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Eliminar este correo</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 space-y-2.5 flex-1">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Total de correos: {emails.length}</span>
                {emails.length > 0 && (
                  <button
                    onClick={clearAllEmails}
                    className="text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    Vaciar registro
                  </button>
                )}
              </div>

              {emails.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <Mail className="w-12 h-12 mx-auto stroke-1 text-slate-300 mb-2" />
                  <p className="font-semibold text-sm">Bandeja vacía</p>
                  <p className="text-xs">Los correos enviados vía Gmail aparecerán aquí.</p>
                </div>
              ) : (
                emails.map(em => (
                  <div
                    key={em.id}
                    onClick={() => handleSelectEmail(em)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      em.isRead
                        ? 'bg-white border-slate-200 hover:border-slate-300'
                        : 'bg-indigo-50/50 border-indigo-200 hover:bg-indigo-50 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        {!em.isRead && (
                          <span className="w-2 h-2 rounded-full bg-indigo-600" />
                        )}
                        <span className="text-xs font-bold text-slate-800">{em.from}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">{formatDate(em.sentAt)}</span>
                    </div>

                    <h4 className="text-xs font-semibold text-slate-900 truncate mb-1">{em.subject}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{em.body}</p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 truncate">
                        {em.to}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                        em.deliveryStatus === 'sent'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {em.deliveryStatus === 'sent' ? 'Gmail OK' : 'Gmail Info'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
