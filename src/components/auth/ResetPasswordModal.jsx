import React, { useState, useEffect, useRef } from 'react'
import { X, Lock, CheckCircle2, AlertCircle, KeyRound, RefreshCw } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { isStrongPassword, PASSWORD_REQUIREMENT_TEXT } from '../../utils/validation'

export const ResetPasswordModal = ({
  isOpen,
  onClose,
  defaultToken,
  onOpenLogin,
  onOpenForgotPassword
}) => {
  const { validateResetToken, resetPassword } = useAuth()

  const [token, setToken] = useState(defaultToken || '')
  const [tokenStatus, setTokenStatus] = useState('checking') // checking | valid | invalid
  const [tokenError, setTokenError] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const redirectTimerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return

    const cleanToken = String(defaultToken || '').trim()
    setToken(cleanToken)
    setNewPassword('')
    setConfirmPassword('')
    setError('')
    setSuccess('')
    setIsSubmitting(false)

    if (!cleanToken) {
      setTokenStatus('invalid')
      setTokenError('El enlace de restablecimiento no incluye un token válido. Solicita uno nuevo.')
      return
    }

    const controller = new AbortController()
    let isActive = true

    setTokenStatus('checking')
    setTokenError('')

    validateResetToken(cleanToken, controller.signal)
      .then(() => {
        if (isActive) {
          setTokenStatus('valid')
        }
      })
      .catch((err) => {
        if (!isActive || err?.name === 'AbortError') return
        setTokenStatus('invalid')
        setTokenError(
          err?.message || 'El enlace de restablecimiento es inválido o ha expirado. Solicita uno nuevo.'
        )
      })

    return () => {
      isActive = false
      controller.abort()
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current)
        redirectTimerRef.current = null
      }
    }
  }, [isOpen, defaultToken])

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting || tokenStatus !== 'valid') return
    setError('')

    if (!isStrongPassword(newPassword)) {
      setError(PASSWORD_REQUIREMENT_TEXT)
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setIsSubmitting(true)
    try {
      const data = await resetPassword(token, newPassword)
      setSuccess(data?.message || 'Contraseña restablecida con éxito. Ya puedes iniciar sesión.')
      window.history.replaceState({}, '', '/')
      redirectTimerRef.current = setTimeout(() => {
        onClose()
        if (onOpenLogin) onOpenLogin()
      }, 1800)
    } catch (err) {
      const msg = err?.message || 'No se pudo restablecer la contraseña.'
      setError(msg)
      if (msg.toLowerCase().includes('expirado') || msg.toLowerCase().includes('inválido')) {
        setTokenStatus('invalid')
        setTokenError(msg)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Restablecer Contraseña</h2>
              <p className="text-xs text-slate-500">Define una nueva contraseña para tu cuenta</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {tokenStatus === 'checking' && (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-slate-500">
              <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
              <p className="text-xs font-semibold">Verificando enlace de restablecimiento...</p>
            </div>
          )}

          {tokenStatus === 'invalid' && !success && (
            <div className="space-y-4">
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-sm text-rose-800">Enlace inválido o expirado</p>
                  <p className="leading-relaxed">{tokenError}</p>
                </div>
              </div>

              {onOpenForgotPassword && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenForgotPassword()
                  }}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Solicitar Nuevo Enlace</span>
                </button>
              )}
            </div>
          )}

          {success && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-sm text-emerald-700">¡Contraseña actualizada!</p>
                  <p className="leading-relaxed">{success}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (redirectTimerRef.current) {
                    clearTimeout(redirectTimerRef.current)
                    redirectTimerRef.current = null
                  }
                  onClose()
                  if (onOpenLogin) onOpenLogin()
                }}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all"
              >
                <span>Ir a Iniciar Sesión</span>
              </button>
            </div>
          )}

          {tokenStatus === 'valid' && !success && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Nueva Contraseña</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
                <p className="text-[11px] text-slate-400">{PASSWORD_REQUIREMENT_TEXT}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Confirmar Nueva Contraseña</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Repite tu nueva contraseña"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all mt-4"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? 'Actualizando...' : 'Actualizar Contraseña'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
