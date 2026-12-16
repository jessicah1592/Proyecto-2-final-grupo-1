import React, { useState } from 'react'
import { X, User, FileText, Upload, Check, Save, AlertCircle, Trash2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { AVATAR_PRESETS } from '../../utils/helpers'
import {
  hasAllowedFullNameCharacters,
  isValidFullName,
  isAllowedAvatarFile
} from '../../utils/validation'

export const ProfileModal = ({ isOpen, onClose }) => {
  const { currentUser, updateProfile, deleteAccount } = useAuth()
  if (!isOpen || !currentUser) return null

  const [name, setName] = useState(currentUser.name || '')
  const [nameInputInvalid, setNameInputInvalid] = useState(false)
  const [bio, setBio] = useState(currentUser.bio || '')
  const [avatar, setAvatar] = useState(currentUser.avatar || AVATAR_PRESETS[0])
  const [error, setError] = useState('')
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (!isAllowedAvatarFile(file)) {
        setError('La foto de perfil debe estar en formato .jpg o .png.')
        return
      }
      if (file.size > 2 * 1024 * 1024) {
        setError('La imagen de perfil no debe superar 2 MB')
        return
      }
      setError('')
      const reader = new FileReader()
      reader.onload = (event) => {
        setAvatar(event.target.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSave = (e) => {
    e.preventDefault()
    setError('')
    if (!isValidFullName(name)) {
      setError('El nombre solo puede contener letras, guiones (-), guiones bajos (_), puntos (.) y espacios.')
      return
    }
    updateProfile({ name, bio, avatar })
    setSavedSuccess(true)
    setTimeout(() => {
      setSavedSuccess(false)
      onClose()
    }, 1200)
  }

  const handleDeleteAccount = async () => {
    setDeleteError('')
    if (!deletePassword) {
      setDeleteError('Ingresa tu contraseña para continuar.')
      return
    }
    if (deleteConfirmation !== 'CONFIRMAR') {
      setDeleteError('Escribe CONFIRMAR exactamente en mayúsculas.')
      return
    }

    setIsDeletingAccount(true)
    try {
      await deleteAccount(deletePassword, deleteConfirmation)
      setDeletePassword('')
      setDeleteConfirmation('')
      onClose()
    } catch (err) {
      setDeleteError(err.message || 'No se pudo eliminar la cuenta. Inténtalo de nuevo.')
    } finally {
      setIsDeletingAccount(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] shadow-2xl border border-slate-100 overflow-y-auto animate-in fade-in zoom-in-95">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Mi Perfil de Usuario</h2>
            <p className="text-xs text-slate-500">Personaliza tu foto de perfil y biografía</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-4">
            <img
              src={avatar}
              alt="Avatar"
              className="w-16 h-16 rounded-2xl object-cover ring-2 ring-indigo-500/30 shadow-md"
            />
            <div className="flex-1 space-y-1.5">
              <span className="text-xs font-bold text-slate-700 block">Cambiar foto de perfil</span>
              <div className="flex items-center gap-1.5">
                {AVATAR_PRESETS.slice(0, 4).map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAvatar(preset)}
                    className={`w-7 h-7 rounded-lg overflow-hidden border-2 ${
                      avatar === preset ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-transparent'
                    }`}
                  >
                    <img src={preset} alt="preset" className="w-full h-full object-cover" />
                  </button>
                ))}
                <label className="cursor-pointer px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1 ml-1">
                  <Upload className="w-3 h-3" />
                  <span>Subir</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Nombre de Usuario</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={e => {
                  const value = e.target.value
                  if (hasAllowedFullNameCharacters(value)) {
                    setName(value)
                    setNameInputInvalid(false)
                  } else {
                    setNameInputInvalid(true)
                  }
                }}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              />
            </div>
            {nameInputInvalid && (
              <p className="text-xs font-semibold text-rose-600">
                Solo se permiten letras, números, guiones (-), guiones bajos (_), puntos (.) y espacios.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Breve Descripción Personal (Biografía)</label>
            <div className="relative">
              <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <textarea
                rows={3}
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder="Escribe algo sobre ti..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 resize-none"
              />
            </div>
          </div>

          <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 text-xs text-indigo-900 flex justify-between items-center">
            <div>
              <p className="font-semibold">{currentUser.email}</p>
              <p className="text-[11px] text-indigo-600 capitalize">Plan {currentUser.plan} • {currentUser.role === 'admin' ? 'Administrador' : 'Usuario Estándar'}</p>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all"
          >
            {savedSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>¡Cambios Guardados!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Guardar Cambios</span>
              </>
            )}
          </button>

          <div className="pt-2 border-t border-slate-100">
            {!isDeleteConfirmationOpen ? (
              <button
                type="button"
                onClick={() => {
                  setDeleteError('')
                  setIsDeleteConfirmationOpen(true)
                }}
                className="w-full py-2.5 text-rose-700 hover:bg-rose-50 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Eliminar mi cuenta
              </button>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                  <p className="font-bold">Esta acción es permanente y no se puede deshacer.</p>
                  <p className="mt-1">Se eliminarán tu cuenta, archivos, carpetas, enlaces compartidos y mensajes asociados.</p>
                </div>

                {deleteError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>{deleteError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="delete-account-password" className="text-xs font-bold text-slate-700">Contraseña actual</label>
                  <input
                    id="delete-account-password"
                    type="password"
                    autoComplete="current-password"
                    value={deletePassword}
                    onChange={e => setDeletePassword(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-rose-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="delete-account-confirmation" className="text-xs font-bold text-slate-700">
                    Escribe <span className="font-mono">CONFIRMAR</span> para continuar
                  </label>
                  <input
                    id="delete-account-confirmation"
                    type="text"
                    autoComplete="off"
                    value={deleteConfirmation}
                    onChange={e => setDeleteConfirmation(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-rose-500"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDeleteConfirmationOpen(false)
                      setDeletePassword('')
                      setDeleteConfirmation('')
                      setDeleteError('')
                    }}
                    disabled={isDeletingAccount}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-sm disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={isDeletingAccount}
                    className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-sm disabled:opacity-50"
                  >
                    {isDeletingAccount ? 'Eliminando...' : 'Eliminar definitivamente'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}