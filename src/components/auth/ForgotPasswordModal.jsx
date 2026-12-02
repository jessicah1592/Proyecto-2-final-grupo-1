import React, { useState, useEffect } from 'react'
import { X, Mail, AlertCircle, CheckCircle2, ArrowRight, Inbox, KeyRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useEmail } from '../../context/EmailContext'

export const ForgotPasswordModal = ({ isOpen, onClose, onOpenLogin, onOpenResetPassword }) => {
  const { requestPasswordReset } = useAuth()
  const { emails, openEmailInInbox, setIsInboxOpen } = useEmail()

  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sentEmailSuccess, setSentEmailSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setError('')
      setSentEmailSuccess(false)
      setIsLoading(false)
    }
  }, [isOpen])

  if (!isOpen) return null

  const latestResetEmail = emails.find(
    e => e.to?.toLowerCase() === email.toLowerCase().trim() && e.type === 'PASSWORD_RESET'
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      await requestPasswordReset(email)
      setSentEmailSuccess(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenInbox = () => {
    onClose()
    if (latestResetEmail) {
      openEmailInInbox(latestResetEmail)
    } else {
      setIsInboxOpen(true)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Recuperar Contraseña</h2>
            <p className="text-xs text-slate-500">Enviaremos un enlace de restablecimiento vía Resend</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {sentEmailSuccess ? (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2 text-xs text-emerald-800">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>¡Correo de recuperación enviado!</span>
                </div>
                <p className="leading-relaxed">
                  Hemos despachado el enlace de restablecimiento y código de seguridad a <span className="font-bold">{email}</span> vía Resend. Revisa tu bandeja de entrada o el registro de envíos.
                </p>
                {latestResetEmail?.deliveryNote && (
                  <p className="text-[11px] font-medium pt-1 border-t border-emerald-200/70">
                    {latestResetEmail.deliveryNote}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleOpenInbox}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all"
              >
                <Inbox className="w-4 h-4" />
                <span>Ver Registro de Envío Resend</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose()
                  if (onOpenResetPassword) {
                    onOpenResetPassword(email, '')
                  }
                }}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <KeyRound className="w-4 h-4" />
                <span>Ya tengo mi código de restablecimiento</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Correo Electrónico Registrado</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="usuario@ejemplo.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all"
              >
                {isLoading ? 'Enviando vía Resend...' : 'Enviar Enlace de Restablecimiento'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="text-center pt-2 text-xs text-slate-500">
            ¿Recordaste tu contraseña?{' '}
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenLogin()
              }}
              className="text-indigo-600 font-bold hover:underline"
            >
              Volver al inicio de sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
