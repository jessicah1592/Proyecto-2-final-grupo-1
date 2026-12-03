This file is a merged representation of a subset of the codebase, containing files not matching ignore patterns, combined into a single document by Repomix.

# File Summary

## Purpose
This file contains a packed representation of a subset of the repository's contents that is considered the most important context.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching these patterns are excluded: img/**, **/package-lock.json
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
````
database/
  cloudbox.sqlite
server/
  db.js
  index.js
src/
  components/
    admin/
      AdminDashboard.jsx
    auth/
      ForgotPasswordModal.jsx
      LoginModal.jsx
      ProfileModal.jsx
      RegisterModal.jsx
      ResetPasswordModal.jsx
      VerifyModal.jsx
    chat/
      ChatDrawer.jsx
    files/
      Breadcrumbs.jsx
      FileCard.jsx
      FileDetailsModal.jsx
      FileList.jsx
      FilePreviewModal.jsx
      FileUploadModal.jsx
      MoveCopyModal.jsx
    folders/
      CreateFolderModal.jsx
      FolderCard.jsx
    layout/
      EmailNotificationDrawer.jsx
      Navbar.jsx
      Sidebar.jsx
    plans/
      PaymentModal.jsx
      UpgradeModal.jsx
    shares/
      PublicShareView.jsx
      ShareLinksModal.jsx
    stats/
      StatsDashboard.jsx
    trash/
      TrashView.jsx
  context/
    AuthContext.jsx
    ChatContext.jsx
    EmailContext.jsx
    FileContext.jsx
  data/
    initialData.js
  utils/
    api.js
    helpers.js
  App.jsx
  index.css
  main.jsx
.env.example
.gitignore
index.html
package.json
postcss.config.js
README.md
tailwind.config.js
vite.config.js
````

# Files

## File: src/components/admin/AdminDashboard.jsx
````javascript
import React, { useState } from 'react'
import {
  ShieldAlert,
  Users,
  FileText,
  Folder,
  MessageSquare,
  Lock,
  Unlock,
  KeyRound,
  Trash2,
  CheckCircle2,
  Eye,
  AlertTriangle,
  Search,
  HardDrive
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFiles } from '../../context/FileContext'
import { useChat } from '../../context/ChatContext'
import { formatBytes, formatDate } from '../../utils/helpers'

export const AdminDashboard = ({ onPreviewFile }) => {
  const {
    users,
    adminToggleBlockUser,
    adminResetUserPassword,
    adminUpdateUserPlan
  } = useAuth()

  const {
    files,
    folders,
    getUserStorageUsed,
    adminRestrictFile,
    adminUnrestrictFile,
    adminDeleteFilePermanently,
    adminDeleteFolderPermanently
  } = useFiles()

  const {
    messages,
    adminDeleteMessage,
    adminFlagMessage
  } = useChat()

  const [activeTab, setActiveTab] = useState('users')
  const [searchTerm, setSearchTerm] = useState('')
  const [resettingUserId, setResettingUserId] = useState(null)
  const [newPasswordInput, setNewPasswordInput] = useState('')
  const [restrictingFileId, setRestrictingFileId] = useState(null)
  const [restrictionReason, setRestrictionReason] = useState('')

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredFiles = files.filter(f =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleResetPasswordSubmit = (userId) => {
    if (!newPasswordInput.trim()) return
    adminResetUserPassword(userId, newPasswordInput.trim())
    setResettingUserId(null)
    setNewPasswordInput('')
    alert('Contraseña actualizada con éxito.')
  }

  const handleRestrictFileSubmit = (fileId) => {
    if (!restrictionReason.trim()) return
    adminRestrictFile(fileId, restrictionReason.trim())
    setRestrictingFileId(null)
    setRestrictionReason('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-800">Panel de Control de Administración</h1>
              <span className="text-[10px] bg-rose-600 text-white uppercase font-bold px-2 py-0.5 rounded">
                Super Admin
              </span>
            </div>
            <p className="text-xs text-slate-500">Moderación de contenido, auditoría de archivos y control de usuarios</p>
          </div>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'users' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Usuarios ({users.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('files')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'files' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Archivos ({files.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('folders')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'folders' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            <span>Carpetas ({folders.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'chat' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat ({messages.length})</span>
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder={`Buscar en ${activeTab}...`}
          className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500 shadow-sm"
        />
      </div>

      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Usuario</th>
                  <th className="p-4">Plan / Almacenamiento</th>
                  <th className="p-4">Rol</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4 text-right">Acciones de Moderación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map(user => {
                  const used = getUserStorageUsed(user.id)
                  const userFilesCount = files.filter(f => f.userId === user.id && !f.isDeleted).length
                  return (
                    <tr key={user.id} className="hover:bg-slate-50/60">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-9 h-9 rounded-xl object-cover ring-1 ring-slate-200"
                          />
                          <div>
                            <p className="font-bold text-slate-800">{user.name}</p>
                            <p className="text-slate-400 text-[11px]">{user.email}</p>
                            <p className="text-[10px] text-slate-500 italic line-clamp-1 max-w-xs">{user.bio}</p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="font-semibold text-slate-700 capitalize">Plan {user.plan}</span>
                        <p className="text-[11px] text-slate-400">
                          {formatBytes(used)} de {formatBytes(user.storageLimit)} ({userFilesCount} archivos)
                        </p>
                      </td>

                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          user.role === 'admin' ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {user.role}
                        </span>
                      </td>

                      <td className="p-4">
                        {user.isBlocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                            <Lock className="w-3 h-3" />
                            Bloqueado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" />
                            Activo
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => adminToggleBlockUser(user.id)}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                              user.isBlocked
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                            }`}
                          >
                            {user.isBlocked ? 'Desbloquear' : 'Bloquear'}
                          </button>

                          <button
                            onClick={() => setResettingUserId(user.id)}
                            className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold text-[11px] flex items-center gap-1"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Restablecer Clave</span>
                          </button>
                        </div>

                        {resettingUserId === user.id && (
                          <div className="mt-2 p-2 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2 justify-end">
                            <input
                              type="text"
                              placeholder="Nueva contraseña..."
                              value={newPasswordInput}
                              onChange={e => setNewPasswordInput(e.target.value)}
                              className="px-2 py-1 bg-white border border-slate-200 rounded text-xs outline-none"
                            />
                            <button
                              onClick={() => handleResetPasswordSubmit(user.id)}
                              className="px-2 py-1 bg-indigo-600 text-white rounded text-xs font-bold"
                            >
                              Guardar
                            </button>
                            <button
                              onClick={() => setResettingUserId(null)}
                              className="px-2 py-1 bg-slate-200 text-slate-600 rounded text-xs"
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'files' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Archivo</th>
                  <th className="p-4">Propietario</th>
                  <th className="p-4">Tamaño</th>
                  <th className="p-4">Estado de Moderación</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFiles.map(file => {
                  const owner = users.find(u => u.id === file.userId)
                  return (
                    <tr key={file.id} className="hover:bg-slate-50/60">
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-5 h-5 text-indigo-500 shrink-0" />
                          <div className="truncate max-w-xs">
                            <p className="font-bold text-slate-800 truncate">{file.name}</p>
                            <p className="text-[11px] text-slate-400">{formatDate(file.createdAt)}</p>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 font-semibold text-slate-700">
                        {owner?.name || 'Usuario'} ({owner?.email})
                      </td>

                      <td className="p-4 text-slate-600 font-mono">
                        {formatBytes(file.size)}
                      </td>

                      <td className="p-4">
                        {file.isRestricted ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 flex items-center gap-1 w-fit">
                            <ShieldAlert className="w-3 h-3" />
                            Restringido: {file.restrictionReason}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700 w-fit">
                            Aprobado
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onPreviewFile(file)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
                            title="Previsualizar"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {file.isRestricted ? (
                            <button
                              onClick={() => adminUnrestrictFile(file.id)}
                              className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg font-bold text-[11px]"
                            >
                              Habilitar
                            </button>
                          ) : (
                            <button
                              onClick={() => setRestrictingFileId(file.id)}
                              className="px-2.5 py-1 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-lg font-bold text-[11px]"
                            >
                              Restringir
                            </button>
                          )}

                          <button
                            onClick={() => {
                              if (confirm(`¿Eliminar definitivamente "${file.name}" de la plataforma?`)) {
                                adminDeleteFilePermanently(file.id)
                              }
                            }}
                            className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg"
                            title="Eliminar permanentemente"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {restrictingFileId === file.id && (
                          <div className="mt-2 p-2 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2 justify-end">
                            <input
                              type="text"
                              placeholder="Motivo de la restricción..."
                              value={restrictionReason}
                              onChange={e => setRestrictionReason(e.target.value)}
                              className="px-2 py-1 bg-white border border-slate-200 rounded text-xs outline-none"
                            />
                            <button
                              onClick={() => handleRestrictFileSubmit(file.id)}
                              className="px-2 py-1 bg-rose-600 text-white rounded text-xs font-bold"
                            >
                              Aplicar
                            </button>
                            <button
                              onClick={() => setRestrictingFileId(null)}
                              className="px-2 py-1 bg-slate-200 text-slate-600 rounded text-xs"
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'folders' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Carpeta</th>
                  <th className="p-4">Propietario</th>
                  <th className="p-4">Fecha Creación</th>
                  <th className="p-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {folders.map(folder => {
                  const owner = users.find(u => u.id === folder.userId)
                  const containedFiles = files.filter(f => f.folderId === folder.id && !f.isDeleted).length
                  return (
                    <tr key={folder.id} className="hover:bg-slate-50/60">
                      <td className="p-4 flex items-center gap-2.5">
                        <Folder className="w-5 h-5 text-indigo-500 shrink-0" />
                        <div>
                          <p className="font-bold text-slate-800">{folder.name}</p>
                          <p className="text-[11px] text-slate-400">{containedFiles} archivos contenidos</p>
                        </div>
                      </td>

                      <td className="p-4 font-semibold text-slate-700">
                        {owner?.name || 'Usuario'} ({owner?.email})
                      </td>

                      <td className="p-4 text-slate-500">
                        {formatDate(folder.createdAt)}
                      </td>

                      <td className="p-4 text-right">
                        <button
                          onClick={() => {
                            if (confirm(`¿Eliminar definitivamente la carpeta "${folder.name}" y todo su contenido?`)) {
                              adminDeleteFolderPermanently(folder.id)
                            }
                          }}
                          className="px-3 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs rounded-lg inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar Definitivamente</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'chat' && (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Emisor</th>
                  <th className="p-4">Mensaje</th>
                  <th className="p-4">Fecha / Hora</th>
                  <th className="p-4">Estado</th>
                  <th className="p-4 text-right">Acciones de Moderación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {messages.map(msg => (
                  <tr key={msg.id} className="hover:bg-slate-50/60">
                    <td className="p-4 font-bold text-slate-800 flex items-center gap-2">
                      <img src={msg.senderAvatar} alt={msg.senderName} className="w-6 h-6 rounded-md object-cover" />
                      <span>{msg.senderName}</span>
                    </td>

                    <td className="p-4 max-w-md text-slate-700">
                      {msg.text}
                    </td>

                    <td className="p-4 text-slate-400">
                      {formatDate(msg.createdAt)}
                    </td>

                    <td className="p-4">
                      {msg.isModerated ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                          Moderado
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">
                          Visible
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => adminFlagMessage(msg.id)}
                          className="px-2 py-1 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded text-xs font-semibold"
                        >
                          {msg.isModerated ? 'Restaurar' : 'Marcar Inapropiado'}
                        </button>
                        <button
                          onClick={() => adminDeleteMessage(msg.id)}
                          className="p-1 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded"
                          title="Eliminar mensaje definitivamente"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
````

## File: src/components/auth/ProfileModal.jsx
````javascript
import React, { useState } from 'react'
import { X, User, FileText, Upload, Check, Save } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { AVATAR_PRESETS } from '../../utils/helpers'

export const ProfileModal = ({ isOpen, onClose }) => {
  const { currentUser, updateProfile } = useAuth()
  if (!isOpen || !currentUser) return null

  const [name, setName] = useState(currentUser.name || '')
  const [bio, setBio] = useState(currentUser.bio || '')
  const [avatar, setAvatar] = useState(currentUser.avatar || AVATAR_PRESETS[0])
  const [savedSuccess, setSavedSuccess] = useState(false)

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setAvatar(event.target.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSave = (e) => {
    e.preventDefault()
    updateProfile({ name, bio, avatar })
    setSavedSuccess(true)
    setTimeout(() => {
      setSavedSuccess(false)
      onClose()
    }, 1200)
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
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
                    accept="image/*"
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
                onChange={e => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              />
            </div>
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
        </form>
      </div>
    </div>
  )
}
````

## File: src/components/auth/RegisterModal.jsx
````javascript
import React, { useState } from 'react'
import { X, User, Mail, Lock, FileText, Image as ImageIcon, Upload, AlertCircle, ArrowRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { AVATAR_PRESETS } from '../../utils/helpers'

export const RegisterModal = ({ isOpen, onClose, onOpenLogin, onOpenVerify }) => {
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [bio, setBio] = useState('')
  const [avatar, setAvatar] = useState(AVATAR_PRESETS[0])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  if (!isOpen) return null

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError('La imagen de perfil no debe superar 2 MB')
        return
      }
      const reader = new FileReader()
      reader.onload = (event) => {
        setAvatar(event.target.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }

    setIsLoading(true)
    try {
      await register({ name, email, password, bio, avatar })
      onClose()
      if (onOpenVerify) {
        onOpenVerify(email)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Crear Nueva Cuenta</h2>
            <p className="text-xs text-slate-500">Únete a CloudBox y gestiona tus archivos personales</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">Foto de Perfil</label>
            <div className="flex items-center gap-4">
              <img
                src={avatar}
                alt="Avatar seleccionado"
                className="w-16 h-16 rounded-2xl object-cover ring-2 ring-indigo-500/30 shadow-sm"
              />
              <div className="flex-1 space-y-1.5">
                <span className="text-[11px] text-slate-500 block">Elige un avatar o sube uno propio:</span>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    {AVATAR_PRESETS.slice(0, 4).map((preset, index) => (
                      <button
                        type="button"
                        key={index}
                        onClick={() => setAvatar(preset)}
                        className={`w-7 h-7 rounded-lg overflow-hidden border-2 transition-transform hover:scale-105 ${
                          avatar === preset ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-transparent'
                        }`}
                      >
                        <img src={preset} alt="preset" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>

                  <label className="cursor-pointer px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Subir</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Nombre Completo</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ej. Jessica Hernández"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Correo Electrónico (Para verificación real)</label>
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
            <p className="text-[11px] text-slate-400">Te enviaremos un correo con el código de confirmación de cuenta.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Breve Descripción Personal (Biografía)</label>
            <div className="relative">
              <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <textarea
                rows={2}
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder="Cuéntanos un poco sobre ti o tu área de trabajo..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white resize-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Contraseña</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Confirmar Contraseña</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all mt-4"
          >
            {isLoading ? 'Registrando cuenta...' : 'Crear Cuenta y Enviar Correo'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="pt-2 text-center text-xs text-slate-500">
            ¿Ya tienes una cuenta?{' '}
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenLogin()
              }}
              className="text-indigo-600 font-bold hover:underline"
            >
              Inicia sesión aquí
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
````

## File: src/components/chat/ChatDrawer.jsx
````javascript
import React, { useState, useRef, useEffect } from 'react'
import {
  X,
  Send,
  MessageSquare,
  ShieldAlert,
  Trash2,
  Users,
  AlertTriangle,
  Smile
} from 'lucide-react'
import { useChat } from '../../context/ChatContext'
import { useAuth } from '../../context/AuthContext'
import { formatDate } from '../../utils/helpers'

export const ChatDrawer = () => {
  const { currentUser } = useAuth()
  const {
    messages,
    isChatOpen,
    setIsChatOpen,
    sendMessage,
    adminDeleteMessage,
    adminFlagMessage
  } = useChat()

  const [inputText, setInputText] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (isChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isChatOpen])

  if (!isChatOpen) return null

  const handleSend = (e) => {
    e.preventDefault()
    if (!inputText.trim() || !currentUser) return

    sendMessage({
      text: inputText,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
      channelId: 'general'
    })

    setInputText('')
  }

  const isAdmin = currentUser?.role === 'admin'

  return (
    <div className="fixed bottom-4 right-4 z-40 w-96 max-w-[calc(100vw-2rem)] h-[540px] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-200">
      <div className="p-4 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-sm">Chat Comunitario</h3>
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            </div>
            <p className="text-[11px] text-indigo-100">Comunicación activa entre usuarios</p>
          </div>
        </div>

        <button
          onClick={() => setIsChatOpen(false)}
          className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
        {messages.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            No hay mensajes aún. ¡Comienza la conversación!
          </div>
        ) : (
          messages.map(msg => {
            const isMe = currentUser && msg.senderId === currentUser.id
            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : 'flex-row'} items-start group`}
              >
                <img
                  src={msg.senderAvatar}
                  alt={msg.senderName}
                  className="w-7 h-7 rounded-lg object-cover ring-1 ring-slate-200 shrink-0 mt-0.5"
                />

                <div className={`max-w-[78%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[10px] font-bold text-slate-600 truncate max-w-[120px]">
                      {msg.senderName}
                    </span>
                    <span className="text-[9px] text-slate-400">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                        <AlertTriangle className="w-3 h-3 text-rose-500" />
                        [Mensaje retirado por moderación]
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
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          placeholder={currentUser ? 'Escribe un mensaje...' : 'Inicia sesión para chatear'}
          disabled={!currentUser}
          className="flex-1 px-3.5 py-2 bg-slate-100 rounded-xl text-xs outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500 transition-all"
        />
        <button
          type="submit"
          disabled={!currentUser || !inputText.trim()}
          className="p-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white rounded-xl shadow-sm transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
````

## File: src/components/files/Breadcrumbs.jsx
````javascript
import React from 'react'
import { ChevronRight, Home, Folder, Plus, UploadCloud, LayoutGrid, List, Filter } from 'lucide-react'
import { useFiles } from '../../context/FileContext'

export const Breadcrumbs = ({ onNewFolder, onUpload }) => {
  const {
    folders,
    currentFolderId,
    setCurrentFolderId,
    viewMode,
    setViewMode,
    fileTypeFilter,
    setFileTypeFilter
  } = useFiles()

  const buildTrail = () => {
    if (!currentFolderId) return []
    const trail = []
    let curr = folders.find(f => f.id === currentFolderId)
    while (curr) {
      trail.unshift(curr)
      curr = folders.find(f => f.id === curr.parentId)
    }
    return trail
  }

  const trail = buildTrail()

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
      <div className="flex items-center gap-1.5 flex-wrap text-sm">
        <button
          onClick={() => setCurrentFolderId(null)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors ${
            !currentFolderId ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Mis Archivos</span>
        </button>

        {trail.map((folder, index) => {
          const isLast = index === trail.length - 1
          return (
            <React.Fragment key={folder.id}>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              <button
                onClick={() => setCurrentFolderId(folder.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  isLast ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Folder className="w-3.5 h-3.5" style={{ color: folder.color || '#6366f1' }} />
                <span>{folder.name}</span>
              </button>
            </React.Fragment>
          )
        })}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs">
          <select
            value={fileTypeFilter}
            onChange={(e) => setFileTypeFilter(e.target.value)}
            className="bg-transparent text-slate-700 font-medium px-2 py-1 outline-none cursor-pointer"
          >
            <option value="all">Todos los tipos</option>
            <option value="image">Imágenes</option>
            <option value="video">Videos</option>
            <option value="audio">Audios</option>
            <option value="document">Documentos / PDF</option>
            <option value="code">Código / Texto</option>
          </select>
        </div>

        <div className="flex items-center bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setViewMode('grid')}
            title="Vista en Cuadrícula"
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            title="Vista en Lista"
            className={`p-1.5 rounded-lg transition-colors ${
              viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onNewFolder}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Carpeta</span>
        </button>

        <button
          onClick={onUpload}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-colors"
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span>Subir Archivo</span>
        </button>
      </div>
    </div>
  )
}
````

## File: src/components/files/FileCard.jsx
````javascript
import React, { useState } from 'react'
import {
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileCode,
  FileArchive,
  File,
  MoreVertical,
  Eye,
  Download,
  Share2,
  Trash2,
  Copy,
  FolderInput,
  Info,
  ShieldAlert,
  Link2
} from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { formatBytes, formatDate, downloadBlob } from '../../utils/helpers'

export const FileCard = ({ file, isListView, onPreview, onDetails, onShare, onMoveCopy }) => {
  const { deleteFile, downloadLinks } = useFiles()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const activeLinks = downloadLinks.filter(l => l.targetType === 'file' && l.targetId === file.id)

  const getFileIcon = () => {
    switch (file.type) {
      case 'image':
        return <FileImage className="w-6 h-6 text-rose-500" />
      case 'video':
        return <FileVideo className="w-6 h-6 text-indigo-500" />
      case 'audio':
        return <FileAudio className="w-6 h-6 text-purple-500" />
      case 'pdf':
        return <FileText className="w-6 h-6 text-red-600" />
      case 'document-text':
      case 'code':
        return <FileCode className="w-6 h-6 text-emerald-600" />
      case 'archive':
        return <FileArchive className="w-6 h-6 text-amber-500" />
      default:
        return <File className="w-6 h-6 text-slate-500" />
    }
  }

  const handleDownload = (e) => {
    e.stopPropagation()
    downloadBlob(file.url || file.content, file.name, file.mimeType)
  }

  const handleDelete = (e) => {
    e.stopPropagation()
    setIsMenuOpen(false)
    if (confirm(`¿Enviar "${file.name}" a la papelera? Sus enlaces asociados quedarán deshabilitados.`)) {
      deleteFile(file.id)
    }
  }

  if (isListView) {
    return (
      <div
        onClick={onPreview}
        className="group flex items-center justify-between p-3 bg-white hover:bg-indigo-50/40 border border-slate-200 rounded-xl transition-all cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
            {getFileIcon()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-slate-800 text-xs sm:text-sm truncate group-hover:text-indigo-600">
                {file.name}
              </h4>
              {file.isRestricted && (
                <span className="text-[10px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded flex items-center gap-1 shrink-0">
                  <ShieldAlert className="w-3 h-3" />
                  Restringido
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              {formatBytes(file.size)} • {formatDate(file.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 ml-4">
          {activeLinks.length > 0 && (
            <span className="hidden sm:flex items-center gap-1 text-[11px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full font-semibold">
              <Link2 className="w-3 h-3" />
              {activeLinks.length}
            </span>
          )}

          <button
            onClick={handleDownload}
            title="Descargar archivo"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation()
              onShare()
            }}
            title="Enlaces de descarga"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <div className="relative" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div
                className="absolute right-0 mt-1 w-44 bg-white rounded-xl shadow-xl border border-slate-100 py-1 z-30 animate-in fade-in zoom-in-95"
                onMouseLeave={() => setIsMenuOpen(false)}
              >
                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onPreview()
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <Eye className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Previsualizar</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onDetails()
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                  <span>Ver Detalles</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onMoveCopy('move')
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <FolderInput className="w-3.5 h-3.5 text-slate-400" />
                  <span>Mover a otra carpeta</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onMoveCopy('copy')
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Duplicar archivo</span>
                </button>

                <div className="border-t border-slate-100 my-1" />

                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 text-left font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar archivo</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      onClick={onPreview}
      className="group relative bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between mb-3">
          <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:scale-105 transition-transform">
            {getFileIcon()}
          </div>

          <div className="relative" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div
                className="absolute right-0 mt-1 w-44 bg-white rounded-xl shadow-xl border border-slate-100 py-1 z-30 animate-in fade-in zoom-in-95"
                onMouseLeave={() => setIsMenuOpen(false)}
              >
                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onPreview()
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <Eye className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Previsualizar</span>
                </button>

                <button
                  onClick={(e) => {
                    setIsMenuOpen(false)
                    handleDownload(e)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Descargar</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onShare()
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <Share2 className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Enlaces ({activeLinks.length})</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onDetails()
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <Info className="w-3.5 h-3.5 text-slate-400" />
                  <span>Detalles</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onMoveCopy('move')
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <FolderInput className="w-3.5 h-3.5 text-slate-400" />
                  <span>Mover a otra carpeta</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onMoveCopy('copy')
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Duplicar archivo</span>
                </button>

                <div className="border-t border-slate-100 my-1" />

                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 text-left font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar archivo</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {file.type === 'image' && file.url && (
          <div className="w-full h-28 mb-2 rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
            <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
          </div>
        )}

        <h4 className="font-bold text-slate-800 text-sm group-hover:text-indigo-600 transition-colors line-clamp-2">
          {file.name}
        </h4>

        {file.isRestricted && (
          <div className="mt-1 inline-flex items-center gap-1 text-[10px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded">
            <ShieldAlert className="w-3 h-3" />
            <span>Restringido por moderación</span>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>{formatBytes(file.size)}</span>
        <div className="flex items-center gap-1.5">
          {activeLinks.length > 0 && (
            <span className="flex items-center gap-0.5 text-indigo-600 font-semibold bg-indigo-50 px-1.5 py-0.5 rounded">
              <Link2 className="w-3 h-3" />
              {activeLinks.length}
            </span>
          )}
          <span>{formatDate(file.createdAt)}</span>
        </div>
      </div>
    </div>
  )
}
````

## File: src/components/files/FileDetailsModal.jsx
````javascript
import React from 'react'
import { X, Info, HardDrive, Calendar, FileType, User, Folder, Download, Link2, ShieldAlert } from 'lucide-react'
import { formatBytes, formatDate, downloadBlob } from '../../utils/helpers'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'

export const FileDetailsModal = ({ file, isOpen, onClose }) => {
  const { folders, downloadLinks } = useFiles()
  const { users } = useAuth()

  if (!isOpen || !file) return null

  const parentFolder = folders.find(f => f.id === file.folderId)
  const owner = users.find(u => u.id === file.userId)
  const activeLinks = downloadLinks.filter(l => l.targetType === 'file' && l.targetId === file.id)

  const handleDownload = () => {
    downloadBlob(file.url || file.content, file.name, file.mimeType)
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Detalles del Archivo</h2>
              <p className="text-xs text-slate-500">Información técnica y metadatos</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
            <h3 className="font-bold text-slate-800 text-sm break-all">{file.name}</h3>
            <span className="inline-block mt-1 text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 font-bold">
              {file.mimeType || 'application/octet-stream'}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-slate-400" />
                <span>Tamaño:</span>
              </span>
              <span className="font-bold text-slate-800">{formatBytes(file.size)} ({file.size.toLocaleString()} bytes)</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <FileType className="w-4 h-4 text-slate-400" />
                <span>Categoría:</span>
              </span>
              <span className="font-semibold text-slate-800 uppercase">{file.type}</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Fecha de Subida:</span>
              </span>
              <span className="font-semibold text-slate-800">{formatDate(file.createdAt)}</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Folder className="w-4 h-4 text-slate-400" />
                <span>Ubicación actual:</span>
              </span>
              <span className="font-semibold text-slate-800">{parentFolder ? parentFolder.name : 'Raíz (Mis Archivos)'}</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <User className="w-4 h-4 text-slate-400" />
                <span>Propietario:</span>
              </span>
              <span className="font-semibold text-slate-800">{owner ? owner.name : 'Usuario'}</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Download className="w-4 h-4 text-slate-400" />
                <span>Descargas directas:</span>
              </span>
              <span className="font-semibold text-slate-800">{file.downloadsCount || 0} descargas</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-slate-400" />
                <span>Enlaces de descarga activos:</span>
              </span>
              <span className="font-bold text-indigo-600">{activeLinks.length} enlace(s)</span>
            </div>

            {file.isRestricted && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <div>
                  <p className="font-bold">Restringido por el Administrador</p>
                  <p className="text-[11px] text-rose-600">{file.restrictionReason || 'Contenido sujeto a moderación.'}</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              onClick={handleDownload}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar Archivo</span>
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
````

## File: src/components/files/FileList.jsx
````javascript
import React, { useState } from 'react'
import {
  FolderPlus,
  UploadCloud,
  Folder as FolderIcon,
  FileQuestion,
  FileText,
  Search,
  Sparkles
} from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'
import { Breadcrumbs } from './Breadcrumbs'
import { FolderCard } from '../folders/FolderCard'
import { FileCard } from './FileCard'

export const FileList = ({
  onNewFolder,
  onUpload,
  onEditFolder,
  onShareTarget,
  onMoveCopy,
  onPreviewFile,
  onDetailsFile
}) => {
  const { currentUser } = useAuth()
  const {
    files,
    folders,
    currentFolderId,
    setCurrentFolderId,
    searchQuery,
    fileTypeFilter,
    viewMode
  } = useFiles()

  const [isDragOverArea, setIsDragOverArea] = useState(false)

  if (!currentUser) return null

  const userFolders = folders.filter(f => f.userId === currentUser.id && !f.isDeleted)
  const userFiles = files.filter(f => f.userId === currentUser.id && !f.isDeleted)

  const currentSubfolders = userFolders.filter(f => {
    if (searchQuery.trim()) {
      return f.name.toLowerCase().includes(searchQuery.toLowerCase())
    }
    return f.parentId === currentFolderId
  })

  const currentFiles = userFiles.filter(f => {
    if (searchQuery.trim()) {
      const matchSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchType = fileTypeFilter === 'all' || f.type === fileTypeFilter || (fileTypeFilter === 'document' && (f.type === 'pdf' || f.type === 'document-text' || f.type === 'document-office'))
      return matchSearch && matchType
    }

    const inFolder = f.folderId === currentFolderId
    let matchType = true
    if (fileTypeFilter !== 'all') {
      if (fileTypeFilter === 'document') {
        matchType = ['pdf', 'document-text', 'document-office'].includes(f.type)
      } else if (fileTypeFilter === 'code') {
        matchType = ['code', 'document-text'].includes(f.type)
      } else {
        matchType = f.type === fileTypeFilter
      }
    }

    return inFolder && matchType
  })

  const isEmpty = currentSubfolders.length === 0 && currentFiles.length === 0

  return (
    <div className="space-y-6">
      <Breadcrumbs onNewFolder={onNewFolder} onUpload={onUpload} />

      {isEmpty ? (
        <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-slate-200 max-w-lg mx-auto my-12 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-4">
            <FolderIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Esta carpeta está vacía</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto mb-6">
            Comienza subiendo tus archivos o crea subcarpetas para organizar tu información de forma segura.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={onNewFolder}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
            >
              <FolderPlus className="w-4 h-4 text-slate-500" />
              <span>Nueva Carpeta</span>
            </button>
            <button
              onClick={onUpload}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-200 flex items-center gap-1.5 transition-colors"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Subir Archivo</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {currentSubfolders.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FolderIcon className="w-3.5 h-3.5" />
                <span>Carpetas ({currentSubfolders.length})</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {currentSubfolders.map(folder => (
                  <FolderCard
                    key={folder.id}
                    folder={folder}
                    onOpen={() => setCurrentFolderId(folder.id)}
                    onEdit={() => onEditFolder(folder)}
                    onShare={() => onShareTarget({ type: 'folder', item: folder })}
                  />
                ))}
              </div>
            </div>
          )}

          {currentFiles.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                <span>Archivos ({currentFiles.length})</span>
              </h2>

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {currentFiles.map(file => (
                    <FileCard
                      key={file.id}
                      file={file}
                      isListView={false}
                      onPreview={() => onPreviewFile(file)}
                      onDetails={() => onDetailsFile(file)}
                      onShare={() => onShareTarget({ type: 'file', item: file })}
                      onMoveCopy={(mode) => onMoveCopy(file, mode)}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {currentFiles.map(file => (
                    <FileCard
                      key={file.id}
                      file={file}
                      isListView={true}
                      onPreview={() => onPreviewFile(file)}
                      onDetails={() => onDetailsFile(file)}
                      onShare={() => onShareTarget({ type: 'file', item: file })}
                      onMoveCopy={(mode) => onMoveCopy(file, mode)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
````

## File: src/components/files/FileUploadModal.jsx
````javascript
import React, { useState, useRef } from 'react'
import { X, UploadCloud, File, AlertCircle, CheckCircle2, HardDrive } from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'
import { formatBytes } from '../../utils/helpers'

export const FileUploadModal = ({ isOpen, onClose }) => {
  const { currentUser } = useAuth()
  const { currentFolderId, folders, uploadFile, getUserStorageUsed } = useFiles()

  const [selectedFiles, setSelectedFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const fileInputRef = useRef(null)

  if (!isOpen || !currentUser) return null

  const currentFolder = folders.find(f => f.id === currentFolderId)
  const usedBytes = getUserStorageUsed(currentUser.id)
  const remainingBytes = Math.max(0, currentUser.storageLimit - usedBytes)

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(Array.from(e.dataTransfer.files))
    }
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesSelected(Array.from(e.target.files))
    }
  }

  const handleFilesSelected = (filesList) => {
    setError('')
    const totalSelectedSize = filesList.reduce((sum, f) => sum + f.size, 0)
    if (totalSelectedSize > remainingBytes) {
      setError(`El total seleccionado (${formatBytes(totalSelectedSize)}) supera tu espacio disponible (${formatBytes(remainingBytes)}). Amplía tu plan para subir más.`)
      return
    }
    setSelectedFiles(prev => [...prev, ...filesList])
  }

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleUploadSubmit = async () => {
    if (selectedFiles.length === 0) {
      setError('Por favor selecciona al menos un archivo para subir.')
      return
    }

    setIsUploading(true)
    setError('')

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i]
        await new Promise((resolve, reject) => {
          const reader = new FileReader()

          if (file.type.startsWith('text/') || file.name.endsWith('.json') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
            reader.readAsText(file)
            reader.onload = (e) => {
              try {
                uploadFile({
                  name: file.name,
                  size: file.size,
                  mimeType: file.type || 'text/plain',
                  content: e.target.result,
                  url: null,
                  folderId: currentFolderId,
                  userId: currentUser.id,
                  userStorageLimit: currentUser.storageLimit
                })
                resolve()
              } catch (err) {
                reject(err)
              }
            }
          } else {
            reader.readAsDataURL(file)
            reader.onload = (e) => {
              try {
                uploadFile({
                  name: file.name,
                  size: file.size,
                  mimeType: file.type || 'application/octet-stream',
                  content: null,
                  url: e.target.result,
                  folderId: currentFolderId,
                  userId: currentUser.id,
                  userStorageLimit: currentUser.storageLimit
                })
                resolve()
              } catch (err) {
                reject(err)
              }
            }
          }

          reader.onerror = () => reject(new Error('Error al leer el archivo del dispositivo.'))
        })

        setProgress(Math.round(((i + 1) / selectedFiles.length) * 100))
      }

      setTimeout(() => {
        setIsUploading(false)
        setSelectedFiles([])
        setProgress(0)
        onClose()
      }, 500)
    } catch (err) {
      setError(err.message)
      setIsUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Subir Archivos</h2>
              <p className="text-xs text-slate-500">
                Destino: {currentFolder ? `Carpeta "${currentFolder.name}"` : 'Raíz (Mis Archivos)'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/70 scale-[0.99]'
                : 'border-slate-300 hover:border-indigo-400 bg-slate-50/60 hover:bg-slate-50'
            }`}
          >
            <input
              type="file"
              multiple
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />
            <UploadCloud className="w-12 h-12 text-indigo-500 mx-auto mb-3 animate-bounce" />
            <p className="text-sm font-bold text-slate-700">
              Haz clic para seleccionar o arrastra archivos aquí
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Imágenes, audios, videos, documentos PDF, textos o cualquier archivo
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-100/70 p-2.5 rounded-xl">
            <span className="flex items-center gap-1.5">
              <HardDrive className="w-4 h-4 text-slate-400" />
              <span>Espacio disponible en tu cuenta:</span>
            </span>
            <span className="font-bold text-slate-700">{formatBytes(remainingBytes)}</span>
          </div>

          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block">
                Archivos seleccionados ({selectedFiles.length})
              </span>
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {selectedFiles.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2 bg-slate-50 rounded-xl border border-slate-200 text-xs"
                  >
                    <div className="flex items-center gap-2 truncate flex-1">
                      <File className="w-4 h-4 text-indigo-500 shrink-0" />
                      <span className="truncate font-medium text-slate-700">{f.name}</span>
                      <span className="text-slate-400 shrink-0">({formatBytes(f.size)})</span>
                    </div>
                    <button
                      onClick={() => removeFile(i)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isUploading && (
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-xs text-indigo-700 font-semibold">
                <span>Subiendo archivos...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-indigo-600 h-full rounded-full transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleUploadSubmit}
              disabled={isUploading || selectedFiles.length === 0}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold text-xs rounded-xl shadow-md shadow-indigo-200"
            >
              {isUploading ? 'Procesando...' : `Subir ${selectedFiles.length} Archivo(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
````

## File: src/components/files/MoveCopyModal.jsx
````javascript
import React, { useState } from 'react'
import { X, Folder, FolderInput, Copy, AlertCircle, Check } from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'
import { formatBytes } from '../../utils/helpers'

export const MoveCopyModal = ({ file, mode = 'move', isOpen, onClose }) => {
  const { currentUser } = useAuth()
  const { folders, moveFile, duplicateFile } = useFiles()

  const [selectedFolderId, setSelectedFolderId] = useState(file?.folderId || null)
  const [operationMode, setOperationMode] = useState(mode)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  if (!isOpen || !file || !currentUser) return null

  const userFolders = folders.filter(f => f.userId === currentUser.id && !f.isDeleted)

  const handleAction = () => {
    setError('')
    try {
      if (operationMode === 'move') {
        if (selectedFolderId === file.folderId) {
          setError('El archivo ya se encuentra en esta carpeta.')
          return
        }
        moveFile(file.id, selectedFolderId)
        setSuccess('¡Archivo movido con éxito!')
      } else {
        duplicateFile(file.id, selectedFolderId, currentUser.id, currentUser.storageLimit)
        setSuccess('¡Copia creada con éxito (espacio adicional asignado)!')
      }

      setTimeout(() => {
        setSuccess('')
        onClose()
      }, 1000)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              {operationMode === 'move' ? <FolderInput className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                {operationMode === 'move' ? 'Mover Archivo' : 'Duplicar Archivo'}
              </h2>
              <p className="text-xs text-slate-500 truncate max-w-[200px]">{file.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2 text-xs text-emerald-700">
              <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setOperationMode('move')}
              className={`flex-1 py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                operationMode === 'move' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <FolderInput className="w-3.5 h-3.5" />
              <span>Mover (Quitar de la actual)</span>
            </button>
            <button
              onClick={() => setOperationMode('copy')}
              className={`flex-1 py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                operationMode === 'copy' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicar (+{formatBytes(file.size)})</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Selecciona Carpeta de Destino:</label>
            <div className="max-h-56 overflow-y-auto space-y-1 border border-slate-200 rounded-xl p-2 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setSelectedFolderId(null)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors ${
                  selectedFolderId === null
                    ? 'bg-indigo-100 text-indigo-800 font-bold border border-indigo-200'
                    : 'hover:bg-white text-slate-700'
                }`}
              >
                <Folder className="w-4 h-4 text-slate-400" />
                <span>Raíz (Mis Archivos)</span>
              </button>

              {userFolders.map(folder => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setSelectedFolderId(folder.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors ${
                    selectedFolderId === folder.id
                      ? 'bg-indigo-100 text-indigo-800 font-bold border border-indigo-200'
                      : 'hover:bg-white text-slate-700'
                  }`}
                >
                  <Folder className="w-4 h-4" style={{ color: folder.color || '#6366f1' }} />
                  <span className="truncate">{folder.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAction}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm"
            >
              {operationMode === 'move' ? 'Confirmar Movimiento' : 'Crear Duplicado'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
````

## File: src/components/folders/CreateFolderModal.jsx
````javascript
import React, { useState, useEffect } from 'react'
import { X, Folder, Palette, Check } from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'

const COLOR_OPTIONS = [
  '#4f46e5',
  '#0284c7',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#64748b'
]

export const CreateFolderModal = ({ isOpen, onClose, folderToEdit }) => {
  const { currentUser } = useAuth()
  const { currentFolderId, createFolder, renameFolder } = useFiles()

  const [name, setName] = useState('')
  const [color, setColor] = useState(COLOR_OPTIONS[0])
  const [error, setError] = useState('')

  useEffect(() => {
    if (folderToEdit) {
      setName(folderToEdit.name)
      setColor(folderToEdit.color || COLOR_OPTIONS[0])
    } else {
      setName('')
      setColor(COLOR_OPTIONS[0])
    }
  }, [folderToEdit, isOpen])

  if (!isOpen) return null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Por favor ingresa un nombre para la carpeta.')
      return
    }

    if (folderToEdit) {
      renameFolder(folderToEdit.id, name)
    } else {
      createFolder({
        name,
        parentId: currentFolderId,
        color,
        userId: currentUser.id
      })
    }

    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
              style={{ backgroundColor: color }}
            >
              <Folder className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                {folderToEdit ? 'Renombrar Carpeta' : 'Nueva Carpeta'}
              </h2>
              <p className="text-xs text-slate-500">
                {folderToEdit ? 'Actualiza el nombre' : 'Organiza tus archivos personales'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <p className="text-xs text-rose-600">{error}</p>}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Nombre de la Carpeta</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Ej: Proyectos 2026"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {!folderToEdit && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-slate-400" />
                <span>Color Distintivo</span>
              </label>
              <div className="flex items-center gap-2 pt-1">
                {COLOR_OPTIONS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 shadow-sm"
                    style={{ backgroundColor: c }}
                  >
                    {color === c && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm"
            >
              {folderToEdit ? 'Guardar Cambios' : 'Crear Carpeta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
````

## File: src/components/folders/FolderCard.jsx
````javascript
import React, { useState } from 'react'
import { Folder, MoreVertical, Share2, Trash2, Edit2, FolderOpen, Link2 } from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { formatDate } from '../../utils/helpers'

export const FolderCard = ({ folder, onOpen, onEdit, onShare }) => {
  const { files, folders, deleteFolder, downloadLinks } = useFiles()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const filesCount = files.filter(f => f.folderId === folder.id && !f.isDeleted).length
  const subfoldersCount = folders.filter(f => f.parentId === folder.id && !f.isDeleted).length

  const activeLinksCount = downloadLinks.filter(l => l.targetType === 'folder' && l.targetId === folder.id).length

  const handleDelete = (e) => {
    e.stopPropagation()
    setIsMenuOpen(false)
    if (confirm(`¿Enviar a la papelera la carpeta "${folder.name}" y todos los archivos contenidos?`)) {
      deleteFolder(folder.id)
    }
  }

  return (
    <div
      onDoubleClick={onOpen}
      onClick={onOpen}
      className="group relative bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
            style={{ backgroundColor: `${folder.color || '#6366f1'}15`, color: folder.color || '#6366f1' }}
          >
            <Folder className="w-6 h-6 fill-current" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm group-hover:text-indigo-600 transition-colors line-clamp-1 max-w-[140px] sm:max-w-[180px]">
              {folder.name}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {filesCount} archivos {subfoldersCount > 0 ? `• ${subfoldersCount} carpetas` : ''}
            </p>
          </div>
        </div>

        <div className="relative" onClick={e => e.stopPropagation()}>
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {isMenuOpen && (
            <div
              className="absolute right-0 mt-1 w-44 bg-white rounded-xl shadow-xl border border-slate-100 py-1 z-30 animate-in fade-in zoom-in-95"
              onMouseLeave={() => setIsMenuOpen(false)}
            >
              <button
                onClick={() => {
                  setIsMenuOpen(false)
                  onOpen()
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
              >
                <FolderOpen className="w-3.5 h-3.5 text-indigo-500" />
                <span>Abrir carpeta</span>
              </button>

              <button
                onClick={() => {
                  setIsMenuOpen(false)
                  onShare()
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
              >
                <Share2 className="w-3.5 h-3.5 text-indigo-500" />
                <span>Generar enlaces ({activeLinksCount})</span>
              </button>

              <button
                onClick={() => {
                  setIsMenuOpen(false)
                  onEdit()
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
              >
                <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Renombrar carpeta</span>
              </button>

              <div className="border-t border-slate-100 my-1" />

              <button
                onClick={handleDelete}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 text-left font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Mover a papelera</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>Creada: {formatDate(folder.createdAt)}</span>
        {activeLinksCount > 0 && (
          <span className="flex items-center gap-1 text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-full">
            <Link2 className="w-3 h-3" />
            {activeLinksCount} enlaces
          </span>
        )}
      </div>
    </div>
  )
}
````

## File: src/components/layout/Navbar.jsx
````javascript
import React, { useState } from 'react'
import {
  Cloud,
  Search,
  Bell,
  Mail,
  MessageSquare,
  ShieldAlert,
  User,
  LogOut,
  ChevronDown,
  Sparkles,
  Zap,
  BarChart3,
  HardDrive
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFiles } from '../../context/FileContext'
import { useEmail } from '../../context/EmailContext'
import { useChat } from '../../context/ChatContext'
import { formatBytes } from '../../utils/helpers'

export const Navbar = ({
  onOpenLogin,
  onOpenRegister,
  onOpenProfile,
  onOpenUpgrade,
  activeView,
  setActiveView
}) => {
  const { currentUser, logout, users, switchAccountQuick } = useAuth()
  const { searchQuery, setSearchQuery, getUserStorageUsed } = useFiles()
  const { unreadCount, setIsInboxOpen } = useEmail()
  const { isChatOpen, setIsChatOpen } = useChat()

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isSwitchAccountOpen, setIsSwitchAccountOpen] = useState(false)

  const usedBytes = currentUser ? getUserStorageUsed(currentUser.id) : 0
  const maxBytes = currentUser ? currentUser.storageLimit : 1
  const percentUsed = Math.min(100, Math.round((usedBytes / maxBytes) * 100))

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6">
      <div className="flex items-center gap-4">
        <button
          onClick={() => setActiveView('files')}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform">
            <Cloud className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-lg text-slate-800 tracking-tight">CloudBox</span>
              <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded border border-indigo-200">
                Pro
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">Gestión Segura en la Nube</p>
          </div>
        </button>
      </div>

      <div className="flex-1 max-w-xl mx-4 sm:mx-8">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar archivos por nombre o tipo..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-100 hover:bg-slate-200/70 focus:bg-white border border-transparent focus:border-indigo-400 rounded-xl outline-none transition-all duration-200"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={() => setIsInboxOpen(true)}
          title="Buzón de Correos del Sistema"
          className="relative p-2.5 rounded-xl text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
        >
          <Mail className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          title="Chat Comunitario"
          className={`relative p-2.5 rounded-xl transition-colors ${
            isChatOpen ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-indigo-600 hover:bg-indigo-50'
          }`}
        >
          <MessageSquare className="w-5 h-5" />
        </button>

        {currentUser ? (
          <div className="relative">
            <button
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-lg object-cover ring-2 ring-indigo-500/30"
              />
              <div className="hidden md:block text-left text-xs">
                <p className="font-semibold text-slate-700 truncate max-w-[120px]">{currentUser.name}</p>
                <p className="text-slate-400 capitalize">{currentUser.role === 'admin' ? 'Administrador' : `Plan ${currentUser.plan}`}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {isUserMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                onMouseLeave={() => setIsUserMenuOpen(false)}
              >
                <div className="px-4 py-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-11 h-11 rounded-xl object-cover ring-2 ring-indigo-500/20"
                    />
                    <div className="flex-1 overflow-hidden">
                      <p className="font-bold text-sm text-slate-800 truncate">{currentUser.name}</p>
                      <p className="text-xs text-slate-400 truncate">{currentUser.email}</p>
                      <span className={`inline-block text-[10px] uppercase font-bold mt-1 px-2 py-0.5 rounded-full ${
                        currentUser.role === 'admin'
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                      }`}>
                        {currentUser.role === 'admin' ? 'Super Administrador' : `Plan ${currentUser.plan}`}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>Espacio usado</span>
                      <span className="font-semibold text-slate-700">{formatBytes(usedBytes)} de {formatBytes(maxBytes)}</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          percentUsed > 85 ? 'bg-rose-500' : percentUsed > 60 ? 'bg-amber-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${percentUsed}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="py-1 text-sm text-slate-600">
                  <button
                    onClick={() => {
                      onOpenProfile()
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>Mi Perfil & Biografía</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenUpgrade()
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left text-indigo-600 font-medium"
                  >
                    <Zap className="w-4 h-4 text-indigo-500" />
                    <span>Ampliar Almacenamiento</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveView('stats')
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left"
                  >
                    <BarChart3 className="w-4 h-4 text-slate-400" />
                    <span>Estadísticas de Uso</span>
                  </button>

                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => {
                        setActiveView('admin')
                        setIsUserMenuOpen(false)
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-rose-50 text-left text-rose-600 font-medium"
                    >
                      <ShieldAlert className="w-4 h-4 text-rose-500" />
                      <span>Panel Administrador</span>
                    </button>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-2 px-2">
                  <div className="relative">
                    <button
                      onClick={() => setIsSwitchAccountOpen(!isSwitchAccountOpen)}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg"
                    >
                      <span>Cambiar de cuenta rápida</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>

                    {isSwitchAccountOpen && (
                      <div className="mt-1 bg-slate-50 p-1 rounded-xl border border-slate-200/70 space-y-1">
                        {users.map(u => (
                          <button
                            key={u.id}
                            onClick={() => {
                              switchAccountQuick(u.id)
                              setIsSwitchAccountOpen(false)
                              setIsUserMenuOpen(false)
                            }}
                            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs ${
                              u.id === currentUser.id ? 'bg-indigo-100 text-indigo-800 font-bold' : 'hover:bg-white text-slate-700'
                            }`}
                          >
                            <img src={u.avatar} alt={u.name} className="w-5 h-5 rounded-md object-cover" />
                            <span className="truncate flex-1">{u.name}</span>
                            <span className="text-[10px] px-1 bg-slate-200 text-slate-600 rounded">
                              {u.role === 'admin' ? 'Admin' : u.plan}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      logout()
                      setIsUserMenuOpen(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 mt-1 text-sm text-rose-600 hover:bg-rose-50 rounded-xl text-left"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenLogin}
              className="px-3.5 py-1.5 text-sm font-semibold text-slate-700 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Iniciar Sesión
            </button>
            <button
              onClick={onOpenRegister}
              className="px-3.5 py-1.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition-colors"
            >
              Registrarse
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
````

## File: src/components/layout/Sidebar.jsx
````javascript
import React, { useState } from 'react'
import {
  Folder,
  FolderPlus,
  UploadCloud,
  HardDrive,
  Trash2,
  BarChart2,
  CreditCard,
  ShieldAlert,
  ChevronRight,
  ChevronDown,
  Plus,
  Zap,
  FolderTree
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFiles } from '../../context/FileContext'
import { formatBytes } from '../../utils/helpers'

export const Sidebar = ({ activeView, setActiveView, onOpenUpgrade }) => {
  const { currentUser } = useAuth()
  const {
    folders,
    files,
    currentFolderId,
    setCurrentFolderId,
    getUserStorageUsed,
    setIsUploadModalOpen,
    setIsCreateFolderModalOpen
  } = useFiles()

  const [isNewMenuOpen, setIsNewMenuOpen] = useState(false)
  const [expandedFolders, setExpandedFolders] = useState({})

  const userFolders = currentUser
    ? folders.filter(f => f.userId === currentUser.id && !f.isDeleted)
    : []

  const userTrashCount = currentUser
    ? files.filter(f => f.userId === currentUser.id && f.isDeleted).length +
      folders.filter(f => f.userId === currentUser.id && f.isDeleted).length
    : 0

  const usedBytes = currentUser ? getUserStorageUsed(currentUser.id) : 0
  const maxBytes = currentUser ? currentUser.storageLimit : 1
  const percentUsed = Math.min(100, Math.round((usedBytes / maxBytes) * 100))

  const toggleFolderExpand = (folderId, e) => {
    e.stopPropagation()
    setExpandedFolders(prev => ({ ...prev, [folderId]: !prev[folderId] }))
  }

  const renderFolderHierarchy = (parentId = null, depth = 0) => {
    const list = userFolders.filter(f => f.parentId === parentId)
    if (list.length === 0) return null

    return (
      <div className={`space-y-0.5 ${depth > 0 ? 'ml-3 pl-2 border-l border-slate-200' : ''}`}>
        {list.map(f => {
          const hasChildren = userFolders.some(child => child.parentId === f.id)
          const isExpanded = !!expandedFolders[f.id]
          const isCurrent = currentFolderId === f.id && activeView === 'files'

          return (
            <div key={f.id}>
              <div
                onClick={() => {
                  setCurrentFolderId(f.id)
                  setActiveView('files')
                }}
                className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  isCurrent
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={(e) => toggleFolderExpand(f.id, e)}
                      className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-600"
                    >
                      {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
                  ) : (
                    <span className="w-3.5" />
                  )}
                  <Folder
                    className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110"
                    style={{ color: f.color || '#6366f1' }}
                  />
                  <span className="truncate">{f.name}</span>
                </div>
              </div>

              {hasChildren && isExpanded && renderFolderHierarchy(f.id, depth + 1)}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between h-[calc(100vh-4rem)] sticky top-16 shrink-0 select-none">
      <div className="p-4 space-y-5 overflow-y-auto">
        <div className="relative">
          <button
            onClick={() => setIsNewMenuOpen(!isNewMenuOpen)}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm shadow-md shadow-indigo-200 hover:shadow-lg transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Nuevo Elemento</span>
            <ChevronDown className="w-4 h-4 ml-auto" />
          </button>

          {isNewMenuOpen && (
            <div
              className="absolute left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-40 animate-in fade-in zoom-in-95"
              onMouseLeave={() => setIsNewMenuOpen(false)}
            >
              <button
                onClick={() => {
                  setIsUploadModalOpen(true)
                  setIsNewMenuOpen(false)
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 text-left"
              >
                <UploadCloud className="w-4 h-4 text-indigo-500" />
                <span>Subir Archivo</span>
              </button>

              <button
                onClick={() => {
                  setIsCreateFolderModalOpen(true)
                  setIsNewMenuOpen(false)
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 text-left"
              >
                <FolderPlus className="w-4 h-4 text-indigo-500" />
                <span>Nueva Carpeta</span>
              </button>
            </div>
          )}
        </div>

        <nav className="space-y-1">
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Navegación
          </p>

          <button
            onClick={() => {
              setCurrentFolderId(null)
              setActiveView('files')
            }}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeView === 'files' && currentFolderId === null
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <HardDrive className="w-4 h-4" />
            <span>Mis Archivos</span>
          </button>

          <button
            onClick={() => setActiveView('trash')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeView === 'trash'
                ? 'bg-rose-50 text-rose-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-3">
              <Trash2 className="w-4 h-4" />
              <span>Papelera</span>
            </div>
            {userTrashCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">
                {userTrashCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveView('stats')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeView === 'stats'
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            <span>Estadísticas de Uso</span>
          </button>

          <button
            onClick={() => setActiveView('plans')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeView === 'plans'
                ? 'bg-indigo-50 text-indigo-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Planes de Almacenamiento</span>
          </button>

          {currentUser?.role === 'admin' && (
            <button
              onClick={() => setActiveView('admin')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                activeView === 'admin'
                  ? 'bg-rose-100 text-rose-800'
                  : 'text-rose-600 hover:bg-rose-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>Panel Administrador</span>
              </div>
              <span className="text-[10px] bg-rose-600 text-white uppercase px-1.5 py-0.5 rounded font-bold">
                Admin
              </span>
            </button>
          )}
        </nav>

        <div>
          <div className="flex items-center justify-between px-3 mb-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <FolderTree className="w-3.5 h-3.5" />
              <span>Estructura de Carpetas</span>
            </div>
            <button
              onClick={() => setIsCreateFolderModalOpen(true)}
              title="Crear subcarpeta"
              className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="max-h-56 overflow-y-auto px-1">
            {renderFolderHierarchy(null)}
            {userFolders.length === 0 && (
              <p className="px-3 py-2 text-xs text-slate-400 italic">No hay carpetas creadas</p>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-slate-200 bg-slate-50/50">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Almacenamiento</span>
            <span className="text-slate-500 font-medium">{percentUsed}%</span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                percentUsed > 85 ? 'bg-rose-500' : percentUsed > 60 ? 'bg-amber-500' : 'bg-indigo-600'
              }`}
              style={{ width: `${percentUsed}%` }}
            />
          </div>

          <p className="text-[11px] text-slate-400">
            {formatBytes(usedBytes)} de {formatBytes(maxBytes)} utilizados
          </p>

          <button
            onClick={onOpenUpgrade}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs rounded-xl transition-colors"
          >
            <Zap className="w-3.5 h-3.5 text-indigo-600" />
            <span>Ampliar Capacidad</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
````

## File: src/components/plans/PaymentModal.jsx
````javascript
import React, { useState } from 'react'
import { X, CreditCard, Lock, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export const PaymentModal = ({ plan, isOpen, onClose }) => {
  const { currentUser, upgradeUserPlan } = useAuth()

  const [cardNumber, setCardNumber] = useState('')
  const [cardHolder, setCardHolder] = useState(currentUser?.name || '')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  if (!isOpen || !plan || !currentUser) return null

  const formatCardInput = (value) => {
    const raw = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '')
    const parts = []
    for (let i = 0; i < raw.length && i < 16; i += 4) {
      parts.push(raw.substring(i, i + 4))
    }
    return parts.join(' ')
  }

  const handleCardChange = (e) => {
    setCardNumber(formatCardInput(e.target.value))
  }

  const handleExpiryChange = (e) => {
    let val = e.target.value.replace(/[^0-9]/g, '')
    if (val.length > 2) {
      val = val.substring(0, 2) + '/' + val.substring(2, 4)
    }
    setExpiry(val)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setIsProcessing(true)

    setTimeout(() => {
      upgradeUserPlan(currentUser.id, plan.id, plan.sizeBytes)
      setIsProcessing(false)
      setIsSuccess(true)

      setTimeout(() => {
        setIsSuccess(false)
        onClose()
      }, 2000)
    }, 1500)
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Método de Pago Simulado</h2>
              <p className="text-xs text-slate-500">Ampliación a {plan.name} ({plan.sizeText})</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md shadow-emerald-100 animate-bounce">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">¡Pago Confirmado!</h3>
            <p className="text-xs text-slate-500">
              Tu cuenta ahora cuenta con <span className="font-bold text-indigo-600">{plan.sizeText}</span> de almacenamiento disponible.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="p-3.5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-2xl shadow-md space-y-3">
              <div className="flex items-center justify-between text-indigo-200 text-xs">
                <span>Tarjeta de Crédito / Débito</span>
                <span className="font-bold tracking-wider uppercase">{plan.name}</span>
              </div>
              <div className="font-mono text-base tracking-widest py-1">
                {cardNumber || '•••• •••• •••• ••••'}
              </div>
              <div className="flex justify-between text-xs text-indigo-100">
                <span className="truncate max-w-[160px] uppercase">{cardHolder || 'NOMBRE TITULAR'}</span>
                <span>EXP: {expiry || 'MM/AA'}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Nombre en la Tarjeta</label>
              <input
                type="text"
                required
                value={cardHolder}
                onChange={e => setCardHolder(e.target.value)}
                placeholder="Como aparece en la tarjeta"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Número de Tarjeta</label>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={19}
                  value={cardNumber}
                  onChange={handleCardChange}
                  placeholder="4111 2222 3333 4444"
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Expiración</label>
                <input
                  type="text"
                  required
                  maxLength={5}
                  value={expiry}
                  onChange={handleExpiryChange}
                  placeholder="MM/AA"
                  className="w-full px-3.5 py-2 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">CVC / CVV</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    maxLength={4}
                    value={cvc}
                    onChange={e => setCvc(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="123"
                    className="w-full pl-8 pr-3 py-2 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">Total a Pagar (Simulado):</span>
              <span className="font-bold text-slate-800 text-sm">${plan.price} USD</span>
            </div>

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-xl font-bold text-xs shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isProcessing ? 'Procesando pago simulado...' : `Confirmar y Pagar $${plan.price}`}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
````

## File: src/components/plans/UpgradeModal.jsx
````javascript
import React from 'react'
import { X, Check, Zap, Sparkles } from 'lucide-react'
import { STORAGE_PLANS } from '../../data/initialData'
import { useAuth } from '../../context/AuthContext'

export const UpgradeModal = ({ isOpen, onClose, onSelectPlanToPay }) => {
  const { currentUser } = useAuth()
  if (!isOpen || !currentUser) return null

  const handleChoosePlan = (plan) => {
    onClose()
    onSelectPlanToPay(plan)
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 my-6">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Planes de Almacenamiento</h2>
            <p className="text-xs text-slate-500">
              Amplía la capacidad de tu nube y desbloquea funciones avanzadas
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STORAGE_PLANS.map(plan => {
              const isCurrent = currentUser.plan === plan.id
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-3xl p-6 flex flex-col justify-between border-2 transition-all ${
                    plan.popular
                      ? 'border-indigo-600 bg-indigo-50/20 shadow-xl shadow-indigo-100'
                      : isCurrent
                      ? 'border-emerald-500 bg-emerald-50/10'
                      : 'border-slate-200 bg-white hover:border-indigo-300'
                  }`}
                >
                  {plan.popular && (
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      Más Popular
                    </span>
                  )}

                  {isCurrent && (
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full shadow-md">
                      Plan Actual
                    </span>
                  )}

                  <div>
                    <h3 className="font-bold text-base text-slate-800">{plan.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{plan.tagline}</p>

                    <div className="my-5 pb-5 border-b border-slate-100">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-slate-900">${plan.price}</span>
                        <span className="text-xs text-slate-400">/ mes</span>
                      </div>
                      <span className="inline-block mt-2 font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                        {plan.sizeText} de Almacenamiento
                      </span>
                    </div>

                    <ul className="space-y-2.5 text-xs text-slate-600 mb-6">
                      {plan.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    disabled={isCurrent}
                    onClick={() => handleChoosePlan(plan)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                      isCurrent
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : plan.popular
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-200'
                        : 'bg-slate-900 hover:bg-slate-800 text-white shadow-md'
                    }`}
                  >
                    {isCurrent ? (
                      <span>Plan en Uso</span>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        <span>Elegir {plan.name}</span>
                      </>
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
````

## File: src/components/shares/ShareLinksModal.jsx
````javascript
import React, { useState } from 'react'
import {
  X,
  Share2,
  Lock,
  Calendar,
  Copy,
  Check,
  Trash2,
  Plus,
  ExternalLink,
  Shield,
  Clock,
  Link,
  Folder,
  File
} from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'
import { formatDate } from '../../utils/helpers'

export const ShareLinksModal = ({ target, isOpen, onClose }) => {
  const { currentUser } = useAuth()
  const { downloadLinks, createDownloadLink, revokeDownloadLink } = useFiles()

  const [title, setTitle] = useState('')
  const [password, setPassword] = useState('')
  const [hasPassword, setHasPassword] = useState(false)
  const [includePasswordInUrl, setIncludePasswordInUrl] = useState(false)
  const [hasExpiration, setHasExpiration] = useState(false)
  const [expiresAt, setExpiresAt] = useState('')
  const [copiedLinkId, setCopiedLinkId] = useState(null)
  const [error, setError] = useState('')

  if (!isOpen || !target || !currentUser) return null

  const { type, item } = target
  const activeLinks = downloadLinks.filter(l => l.targetType === type && l.targetId === item.id)

  const handleCreateLink = (e) => {
    e.preventDefault()
    setError('')

    if (hasPassword && !password.trim()) {
      setError('Por favor define la contraseña para el enlace.')
      return
    }

    if (hasExpiration && !expiresAt) {
      setError('Por favor selecciona una fecha de expiración.')
      return
    }

    createDownloadLink({
      targetType: type,
      targetId: item.id,
      title: title || (type === 'folder' ? `Carpeta ${item.name}` : `Archivo ${item.name}`),
      password: hasPassword ? password.trim() : null,
      includePasswordInUrl,
      expiresAt: hasExpiration ? new Date(expiresAt).toISOString() : null,
      userId: currentUser.id
    })

    setTitle('')
    setPassword('')
    setHasPassword(false)
    setIncludePasswordInUrl(false)
    setHasExpiration(false)
    setExpiresAt('')
  }

  const getFullShareUrl = (link) => {
    const origin = window.location.origin + window.location.pathname
    let url = `${origin}?share=${link.token}`
    if (link.includePasswordInUrl && link.password) {
      url += `&pwd=${encodeURIComponent(link.password)}`
    }
    return url
  }

  const copyLinkToClipboard = (link) => {
    const url = getFullShareUrl(link)
    navigator.clipboard.writeText(url)
    setCopiedLinkId(link.id)
    setTimeout(() => setCopiedLinkId(null), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 my-6">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Enlaces de Descarga</h2>
              <p className="text-xs text-slate-500 truncate max-w-xs sm:max-w-md">
                {type === 'folder' ? 'Carpeta:' : 'Archivo:'} <span className="font-semibold text-slate-700">{item.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          <form onSubmit={handleCreateLink} className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-indigo-600" />
              <span>Generar Nuevo Enlace de Descarga</span>
            </h3>

            {error && <p className="text-xs text-rose-600">{error}</p>}

            <div>
              <label className="text-xs font-medium text-slate-600 mb-1 block">Etiqueta / Nombre del enlace (opcional)</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Ej. Enlace para profesor o cliente"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-2 pt-1 border-t border-slate-200/60">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasPassword}
                  onChange={e => setHasPassword(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <Lock className="w-3.5 h-3.5 text-indigo-500" />
                <span>Proteger este enlace con contraseña</span>
              </label>

              {hasPassword && (
                <div className="pl-5 space-y-2 animate-in fade-in">
                  <input
                    type="text"
                    required={hasPassword}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Escribe la clave de acceso..."
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
                  />

                  <div className="space-y-1">
                    <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="radio"
                        name="pwdMode"
                        checked={!includePasswordInUrl}
                        onChange={() => setIncludePasswordInUrl(false)}
                      />
                      <span>Entregar contraseña por separado (el destinatario la ingresa manualmente)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="radio"
                        name="pwdMode"
                        checked={includePasswordInUrl}
                        onChange={() => setIncludePasswordInUrl(true)}
                      />
                      <span>Incluir contraseña directamente en el enlace (acceso directo autenticado)</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2 pt-1 border-t border-slate-200/60">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasExpiration}
                  onChange={e => setHasExpiration(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <span>Establecer fecha y hora de expiración</span>
              </label>

              {hasExpiration && (
                <div className="pl-5 animate-in fade-in">
                  <input
                    type="datetime-local"
                    required={hasExpiration}
                    value={expiresAt}
                    onChange={e => setExpiresAt(e.target.value)}
                    className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
            >
              Generar Enlace
            </button>
          </form>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Enlaces Activos Simultáneos ({activeLinks.length})
              </h4>
            </div>

            {activeLinks.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400 italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                Aún no has generado ningún enlace de descarga para este elemento.
              </p>
            ) : (
              <div className="space-y-2.5">
                {activeLinks.map(link => {
                  const isExpired = link.expiresAt && new Date(link.expiresAt) < new Date()
                  return (
                    <div
                      key={link.id}
                      className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2.5"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h5 className="font-bold text-xs text-slate-800">{link.title}</h5>
                            {link.password ? (
                              <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                                <Lock className="w-3 h-3" />
                                Protegido
                              </span>
                            ) : (
                              <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.5 rounded border border-emerald-200">
                                Público
                              </span>
                            )}
                            {isExpired && (
                              <span className="text-[10px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded">
                                Expirado
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                            <span>Descargas: {link.downloadsCount || 0}</span>
                            <span>•</span>
                            <span>Expira: {link.expiresAt ? formatDate(link.expiresAt) : 'Sin expiración'}</span>
                          </div>
                          {link.password && (
                            <p className="text-[11px] text-slate-500 mt-1 font-mono">
                              Contraseña:{' '}
                              <span className="font-bold text-slate-700">{link.password}</span>
                              {link.includePasswordInUrl && (
                                <span className="text-[10px] ml-1.5 text-indigo-600 font-sans font-medium">(Incluida en el enlace)</span>
                              )}
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => revokeDownloadLink(link.id)}
                          title="Revocar este enlace"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          readOnly
                          value={getFullShareUrl(link)}
                          className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-600 outline-none truncate"
                        />
                        <button
                          onClick={() => copyLinkToClipboard(link)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          {copiedLinkId === link.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-600">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                        <a
                          href={getFullShareUrl(link)}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl shrink-0"
                          title="Abrir vista pública en nueva pestaña"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
````

## File: src/components/stats/StatsDashboard.jsx
````javascript
import React from 'react'
import {
  BarChart3,
  HardDrive,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  Share2,
  Download,
  Folder,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  TrendingUp
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFiles } from '../../context/FileContext'
import { formatBytes } from '../../utils/helpers'

export const StatsDashboard = ({ onOpenUpgrade }) => {
  const { currentUser } = useAuth()
  const { files, folders, downloadLinks, getUserStorageUsed } = useFiles()

  if (!currentUser) return null

  const userFiles = files.filter(f => f.userId === currentUser.id && !f.isDeleted)
  const userFolders = folders.filter(f => f.userId === currentUser.id && !f.isDeleted)
  const userLinks = downloadLinks.filter(l => l.userId === currentUser.id)

  const usedBytes = getUserStorageUsed(currentUser.id)
  const maxBytes = currentUser.storageLimit
  const percentUsed = Math.min(100, Math.round((usedBytes / maxBytes) * 100))

  const totalDownloads = userLinks.reduce((sum, l) => sum + (l.downloadsCount || 0), 0) +
    userFiles.reduce((sum, f) => sum + (f.downloadsCount || 0), 0)

  const typeBreakdown = {
    images: userFiles.filter(f => f.type === 'image'),
    videos: userFiles.filter(f => f.type === 'video'),
    audios: userFiles.filter(f => f.type === 'audio'),
    documents: userFiles.filter(f => f.type === 'pdf' || f.type === 'document-text' || f.type === 'code' || f.type === 'document-office'),
    others: userFiles.filter(f => !['image', 'video', 'audio', 'pdf', 'document-text', 'code', 'document-office'].includes(f.type))
  }

  const calculateSize = (list) => list.reduce((sum, item) => sum + item.size, 0)

  const categories = [
    {
      label: 'Imágenes',
      icon: <FileImage className="w-5 h-5 text-rose-500" />,
      color: 'bg-rose-500',
      bgColor: 'bg-rose-50',
      count: typeBreakdown.images.length,
      size: calculateSize(typeBreakdown.images)
    },
    {
      label: 'Videos',
      icon: <FileVideo className="w-5 h-5 text-indigo-500" />,
      color: 'bg-indigo-600',
      bgColor: 'bg-indigo-50',
      count: typeBreakdown.videos.length,
      size: calculateSize(typeBreakdown.videos)
    },
    {
      label: 'Audios',
      icon: <FileAudio className="w-5 h-5 text-purple-500" />,
      color: 'bg-purple-600',
      bgColor: 'bg-purple-50',
      count: typeBreakdown.audios.length,
      size: calculateSize(typeBreakdown.audios)
    },
    {
      label: 'Documentos & PDF',
      icon: <FileText className="w-5 h-5 text-blue-500" />,
      color: 'bg-blue-600',
      bgColor: 'bg-blue-50',
      count: typeBreakdown.documents.length,
      size: calculateSize(typeBreakdown.documents)
    },
    {
      label: 'Otros Archivos',
      icon: <Layers className="w-5 h-5 text-slate-500" />,
      color: 'bg-slate-500',
      bgColor: 'bg-slate-50',
      count: typeBreakdown.others.length,
      size: calculateSize(typeBreakdown.others)
    }
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Panel de Estadísticas y Uso</h1>
            <p className="text-xs text-slate-500">Métricas en tiempo real de tu cuenta y archivos</p>
          </div>
        </div>

        <button
          onClick={onOpenUpgrade}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-200 flex items-center gap-2 self-start sm:self-auto transition-transform hover:scale-105"
        >
          <span>Ampliar Plan de Almacenamiento</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Total de Archivos</span>
            <FileText className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{userFiles.length}</p>
          <p className="text-[11px] text-slate-400">Activos en tu nube</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Carpetas Creadas</span>
            <Folder className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{userFolders.length}</p>
          <p className="text-[11px] text-slate-400">Estructura jerárquica</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Enlaces Activos</span>
            <Share2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{userLinks.length}</p>
          <p className="text-[11px] text-slate-400">Protegidos o públicos</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Descargas Totales</span>
            <Download className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{totalDownloads}</p>
          <p className="text-[11px] text-slate-400">Generadas por terceros</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-indigo-600" />
              <span>Desglose por Tipo de Archivo</span>
            </h2>
            <span className="text-xs text-slate-400">Capacidad: {formatBytes(maxBytes)}</span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex">
            {categories.map((cat, idx) => {
              const catPercent = usedBytes > 0 ? (cat.size / usedBytes) * 100 : 0
              return (
                <div
                  key={idx}
                  className={`${cat.color} h-full transition-all`}
                  style={{ width: `${catPercent}%` }}
                  title={`${cat.label}: ${formatBytes(cat.size)}`}
                />
              )
            })}
          </div>

          <div className="divide-y divide-slate-100 pt-2">
            {categories.map((cat, idx) => {
              const catPercent = usedBytes > 0 ? Math.round((cat.size / usedBytes) * 100) : 0
              return (
                <div key={idx} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${cat.bgColor}`}>
                      {cat.icon}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{cat.label}</p>
                      <p className="text-[11px] text-slate-400">{cat.count} archivo(s)</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-800">{formatBytes(cat.size)}</p>
                    <p className="text-[11px] text-slate-400">{catPercent}% del espacio usado</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-800">Estado de tu Plan</h2>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                Plan {currentUser.plan}
              </span>
            </div>

            <div className="text-center py-4">
              <div className="relative inline-flex items-center justify-center">
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="52"
                    stroke="#e2e8f0"
                    strokeWidth="12"
                    fill="transparent"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="52"
                    stroke="#4f46e5"
                    strokeWidth="12"
                    strokeDasharray={326.7}
                    strokeDashoffset={326.7 - (326.7 * percentUsed) / 100}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-2xl font-bold text-slate-800">{percentUsed}%</span>
                  <span className="text-[10px] text-slate-400 block uppercase font-semibold">Usado</span>
                </div>
              </div>

              <p className="text-xs font-semibold text-slate-700 mt-2">
                {formatBytes(usedBytes)} de {formatBytes(maxBytes)}
              </p>
              <p className="text-[11px] text-slate-400">
                {formatBytes(Math.max(0, maxBytes - usedBytes))} disponibles
              </p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-2">
            <div className="flex items-center gap-2 text-indigo-700 font-bold">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>Seguridad de Almacenamiento</span>
            </div>
            <p className="text-slate-500 leading-relaxed text-[11px]">
              Tus archivos están respaldados y encriptados en la nube con acceso exclusivo desde tu cuenta.
            </p>
            <button
              onClick={onOpenUpgrade}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-center shadow-sm"
            >
              Mejorar Plan
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
````

## File: src/components/trash/TrashView.jsx
````javascript
import React from 'react'
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  Folder,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileCode,
  File,
  CheckCircle2
} from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'
import { formatBytes, formatDate } from '../../utils/helpers'

export const TrashView = () => {
  const { currentUser } = useAuth()
  const {
    files,
    folders,
    restoreFile,
    restoreFolder,
    emptyTrash
  } = useFiles()

  if (!currentUser) return null

  const deletedFiles = files.filter(f => f.userId === currentUser.id && f.isDeleted)
  const deletedFolders = folders.filter(f => f.userId === currentUser.id && f.isDeleted)

  const totalItems = deletedFiles.length + deletedFolders.length
  const totalTrashSize = deletedFiles.reduce((sum, f) => sum + f.size, 0)

  const handleEmptyTrash = () => {
    if (confirm(`¿Estás seguro de que deseas vaciar la papelera? Se borrarán permanentemente ${totalItems} elementos y se liberará espacio de tu cuenta. Esta acción no se puede deshacer.`)) {
      emptyTrash(currentUser.id)
    }
  }

  const getFileIcon = (file) => {
    switch (file.type) {
      case 'image':
        return <FileImage className="w-5 h-5 text-rose-500" />
      case 'video':
        return <FileVideo className="w-5 h-5 text-indigo-500" />
      case 'audio':
        return <FileAudio className="w-5 h-5 text-purple-500" />
      case 'pdf':
        return <FileText className="w-5 h-5 text-red-600" />
      case 'document-text':
      case 'code':
        return <FileCode className="w-5 h-5 text-emerald-600" />
      default:
        return <File className="w-5 h-5 text-slate-500" />
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">Papelera de Reciclaje</h1>
              <p className="text-xs text-slate-500">
                {totalItems} elementos en papelera ({formatBytes(totalTrashSize)})
              </p>
            </div>
          </div>
        </div>

        {totalItems > 0 && (
          <button
            onClick={handleEmptyTrash}
            className="flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-200 transition-all self-start sm:self-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>Vaciar Papelera Permanentemente</span>
          </button>
        )}
      </div>

      {totalItems === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm max-w-lg mx-auto my-8">
          <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-300">
            <Trash2 className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">La papelera está vacía</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
            Los archivos y carpetas que elimines se mantendrán aquí hasta que decidas restaurarlos o vaciar la papelera.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {deletedFolders.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Carpetas Eliminadas ({deletedFolders.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {deletedFolders.map(folder => (
                  <div
                    key={folder.id}
                    className="p-4 bg-white rounded-2xl border border-rose-200 shadow-sm flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3 truncate mr-2">
                      <Folder className="w-6 h-6 text-rose-400 shrink-0" />
                      <div className="truncate">
                        <p className="font-bold text-xs text-slate-800 truncate">{folder.name}</p>
                        <p className="text-[11px] text-slate-400">Eliminada: {formatDate(folder.deletedAt)}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => restoreFolder(folder.id)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-semibold text-xs rounded-xl flex items-center gap-1.5 shrink-0 transition-colors"
                      title="Restaurar carpeta y su contenido"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restaurar</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {deletedFiles.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Archivos Eliminados ({deletedFiles.length})
              </h3>
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                {deletedFiles.map(file => (
                  <div
                    key={file.id}
                    className="p-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="flex items-center gap-3 truncate mr-3">
                      <div className="p-2 rounded-lg bg-slate-100 shrink-0">
                        {getFileIcon(file)}
                      </div>
                      <div className="truncate">
                        <p className="font-semibold text-xs text-slate-800 truncate">{file.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {formatBytes(file.size)} • Eliminado: {formatDate(file.deletedAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => restoreFile(file.id)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-semibold text-xs rounded-xl flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restaurar</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
````

## File: src/index.css
````css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-slate-50 text-slate-800 antialiased font-sans selection:bg-indigo-600 selection:text-white;
  }
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f5f9;
}

::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}
````

## File: src/main.jsx
````javascript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
````

## File: index.html
````html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CloudBox - Gestión Segura de Archivos en la Nube</title>
  </head>
  <body class="bg-slate-50 text-slate-800 antialiased selection:bg-indigo-500 selection:text-white">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
````

## File: postcss.config.js
````javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
````

## File: tailwind.config.js
````javascript
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b'
        }
      }
    },
  },
  plugins: [],
}
````

## File: src/components/auth/LoginModal.jsx
````javascript
import React, { useState } from 'react'
import { X, Lock, Mail, AlertCircle, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export const LoginModal = ({ isOpen, onClose, onOpenRegister, onOpenForgotPassword, onOpenVerify }) => {
  const { login, users } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)
    try {
      await login(email, password)
      onClose()
    } catch (err) {
      setError(err.message)
      if (err.message.includes('confirmar tu cuenta')) {
        setTimeout(() => {
          onClose()
          if (onOpenVerify) onOpenVerify(email)
        }, 1500)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuickLogin = async (demoEmail, demoPassword) => {
    setEmail(demoEmail)
    setPassword(demoPassword)
    setError('')
    setIsLoading(true)
    try {
      await login(demoEmail, demoPassword)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Iniciar Sesión</h2>
            <p className="text-xs text-slate-400">Ingresa a tu cuenta segura en CloudBox</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Correo Electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="ejemplo@correo.com"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">Contraseña</label>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenForgotPassword()
                }}
                className="text-xs text-indigo-600 hover:underline font-semibold"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all"
          >
            {isLoading ? 'Comprobando...' : 'Entrar a CloudBox'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="pt-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-2">
              Acceso Rápido para Pruebas
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@cloudbox.com', 'admin123')}
                className="p-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl text-center text-rose-700 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-rose-600" />
                <span className="text-[11px] font-bold block leading-tight">Admin</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('jessica@ceutec.edu', 'jessica123')}
                className="p-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl text-center text-indigo-700 transition-colors"
              >
                <UserCheck className="w-4 h-4 mx-auto mb-1 text-indigo-600" />
                <span className="text-[11px] font-bold block leading-tight">Jessica (Pro)</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('carlos@cloudbox.com', 'user123')}
                className="p-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-center text-slate-700 transition-colors"
              >
                <UserCheck className="w-4 h-4 mx-auto mb-1 text-slate-600" />
                <span className="text-[11px] font-bold block leading-tight">Carlos (Free)</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-500">
            ¿No tienes una cuenta aún?{' '}
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenRegister()
              }}
              className="text-indigo-600 font-bold hover:underline"
            >
              Regístrate aquí
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
````

## File: src/context/ChatContext.jsx
````javascript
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
````

## File: src/context/FileContext.jsx
````javascript
import React, { createContext, useContext, useState, useEffect } from 'react'
import { generateId, generateToken, getFileType } from '../utils/helpers'
import { apiRequest } from '../utils/api'

const FileContext = createContext(null)

export const FileProvider = ({ children }) => {
  const [files, setFiles] = useState([])
  const [folders, setFolders] = useState([])
  const [downloadLinks, setDownloadLinks] = useState([])
  const [isLoadingFiles, setIsLoadingFiles] = useState(true)

  const [currentFolderId, setCurrentFolderId] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [fileTypeFilter, setFileTypeFilter] = useState('all')
  const [viewMode, setViewMode] = useState('grid')
  const [previewFile, setPreviewFile] = useState(null)
  const [detailsFile, setDetailsFile] = useState(null)
  const [shareModalTarget, setShareModalTarget] = useState(null)
  const [moveCopyTarget, setMoveCopyTarget] = useState(null)
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false)

  useEffect(() => {
    let isMounted = true
    const loadFileData = async () => {
      try {
        const [dbFolders, dbFiles, dbLinks] = await Promise.all([
          apiRequest('/folders'),
          apiRequest('/files'),
          apiRequest('/download-links')
        ])
        if (isMounted) {
          setFolders(dbFolders)
          setFiles(dbFiles)
          setDownloadLinks(dbLinks)
        }
      } catch (e) {
      } finally {
        if (isMounted) setIsLoadingFiles(false)
      }
    }
    loadFileData()
    return () => {
      isMounted = false
    }
  }, [])

  const getUserStorageUsed = (userId) => {
    return files
      .filter(f => f.userId === userId && !f.isDeleted)
      .reduce((sum, file) => sum + (file.size || 0), 0)
  }

  const createFolder = ({ name, parentId, color = '#6366f1', userId }) => {
    const newFolder = {
      id: generateId(),
      name: name.trim(),
      userId,
      parentId: parentId || null,
      color,
      isDeleted: false,
      deletedAt: null,
      createdAt: new Date().toISOString()
    }
    setFolders(prev => [newFolder, ...prev])
    apiRequest('/folders', {
      method: 'POST',
      body: JSON.stringify(newFolder)
    }).catch(() => {})
    return newFolder
  }

  const renameFolder = (folderId, newName) => {
    const trimmed = newName.trim()
    setFolders(prev => prev.map(f => f.id === folderId ? { ...f, name: trimmed } : f))
    apiRequest(`/folders/${folderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name: trimmed })
    }).catch(() => {})
  }

  const getAllDescendantFolderIds = (folderId, allFolders = folders) => {
    let ids = [folderId]
    const children = allFolders.filter(f => f.parentId === folderId)
    children.forEach(child => {
      ids = [...ids, ...getAllDescendantFolderIds(child.id, allFolders)]
    })
    return ids
  }

  const deleteFolder = (folderId) => {
    const folderIdsToDelete = getAllDescendantFolderIds(folderId)
    const now = new Date().toISOString()

    setFolders(prev => prev.map(f => {
      if (folderIdsToDelete.includes(f.id)) {
        return { ...f, isDeleted: true, deletedAt: now }
      }
      return f
    }))

    const filesInFolders = files.filter(f => folderIdsToDelete.includes(f.folderId))
    const fileIdsToDelete = filesInFolders.map(f => f.id)

    setFiles(prev => prev.map(f => {
      if (folderIdsToDelete.includes(f.folderId)) {
        return { ...f, isDeleted: true, deletedAt: now }
      }
      return f
    }))

    setDownloadLinks(prev => prev.filter(l => {
      if (l.targetType === 'folder' && folderIdsToDelete.includes(l.targetId)) return false
      if (l.targetType === 'file' && fileIdsToDelete.includes(l.targetId)) return false
      return true
    }))

    if (currentFolderId && folderIdsToDelete.includes(currentFolderId)) {
      setCurrentFolderId(null)
    }

    folderIdsToDelete.forEach(id => {
      apiRequest(`/folders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isDeleted: true, deletedAt: now })
      }).catch(() => {})
      apiRequest(`/download-links/by-target/${id}`, { method: 'DELETE' }).catch(() => {})
    })

    fileIdsToDelete.forEach(fid => {
      apiRequest(`/files/${fid}`, {
        method: 'PATCH',
        body: JSON.stringify({ isDeleted: true, deletedAt: now })
      }).catch(() => {})
      apiRequest(`/download-links/by-target/${fid}`, { method: 'DELETE' }).catch(() => {})
    })
  }

  const restoreFolder = (folderId) => {
    const folderIdsToRestore = getAllDescendantFolderIds(folderId)
    const filesInFolders = files.filter(f => folderIdsToRestore.includes(f.folderId))

    setFolders(prev => prev.map(f => {
      if (folderIdsToRestore.includes(f.id)) {
        return { ...f, isDeleted: false, deletedAt: null }
      }
      return f
    }))

    setFiles(prev => prev.map(f => {
      if (folderIdsToRestore.includes(f.folderId)) {
        return { ...f, isDeleted: false, deletedAt: null }
      }
      return f
    }))

    folderIdsToRestore.forEach(id => {
      apiRequest(`/folders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isDeleted: false, deletedAt: null })
      }).catch(() => {})
    })

    filesInFolders.forEach(f => {
      apiRequest(`/files/${f.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isDeleted: false, deletedAt: null })
      }).catch(() => {})
    })
  }

  const uploadFile = ({ name, size, mimeType, content, url, folderId, userId, userStorageLimit }) => {
    const used = getUserStorageUsed(userId)
    if (used + size > userStorageLimit) {
      throw new Error('Almacenamiento insuficiente. Has alcanzado el límite de tu plan actual. Por favor amplía tu plan.')
    }

    const type = getFileType(name, mimeType)
    const newFile = {
      id: generateId(),
      name,
      userId,
      folderId: folderId || null,
      size,
      type,
      mimeType,
      content: content || null,
      url: url || null,
      isDeleted: false,
      deletedAt: null,
      isRestricted: false,
      restrictionReason: null,
      downloadsCount: 0,
      createdAt: new Date().toISOString()
    }

    setFiles(prev => [newFile, ...prev])
    apiRequest('/files', {
      method: 'POST',
      body: JSON.stringify(newFile)
    }).catch(() => {})
    return newFile
  }

  const deleteFile = (fileId) => {
    const now = new Date().toISOString()
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, isDeleted: true, deletedAt: now } : f))
    setDownloadLinks(prev => prev.filter(l => !(l.targetType === 'file' && l.targetId === fileId)))

    apiRequest(`/files/${fileId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isDeleted: true, deletedAt: now })
    }).catch(() => {})
    apiRequest(`/download-links/by-target/${fileId}`, { method: 'DELETE' }).catch(() => {})
  }

  const restoreFile = (fileId) => {
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, isDeleted: false, deletedAt: null } : f))
    apiRequest(`/files/${fileId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isDeleted: false, deletedAt: null })
    }).catch(() => {})
  }

  const emptyTrash = (userId) => {
    const deletedFiles = files.filter(f => f.userId === userId && f.isDeleted)
    const deletedFolders = folders.filter(f => f.userId === userId && f.isDeleted)
    const deletedFileIds = deletedFiles.map(f => f.id)
    const deletedFolderIds = deletedFolders.map(f => f.id)

    setFiles(prev => prev.filter(f => !(f.userId === userId && f.isDeleted)))
    setFolders(prev => prev.filter(f => !(f.userId === userId && f.isDeleted)))

    setDownloadLinks(prev => prev.filter(l => {
      if (l.targetType === 'file' && deletedFileIds.includes(l.targetId)) return false
      if (l.targetType === 'folder' && deletedFolderIds.includes(l.targetId)) return false
      return true
    }))

    deletedFileIds.forEach(fid => {
      apiRequest(`/files/${fid}`, { method: 'DELETE' }).catch(() => {})
      apiRequest(`/download-links/by-target/${fid}`, { method: 'DELETE' }).catch(() => {})
    })
    deletedFolderIds.forEach(foid => {
      apiRequest(`/folders/${foid}`, { method: 'DELETE' }).catch(() => {})
      apiRequest(`/download-links/by-target/${foid}`, { method: 'DELETE' }).catch(() => {})
    })
  }

  const moveFile = (fileId, targetFolderId) => {
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, folderId: targetFolderId || null } : f))
    apiRequest(`/files/${fileId}`, {
      method: 'PATCH',
      body: JSON.stringify({ folderId: targetFolderId || null })
    }).catch(() => {})
  }

  const duplicateFile = (fileId, targetFolderId, userId, userStorageLimit) => {
    const original = files.find(f => f.id === fileId)
    if (!original) return

    const used = getUserStorageUsed(userId)
    if (used + original.size > userStorageLimit) {
      throw new Error('No tienes suficiente almacenamiento para duplicar este archivo. Amplía tu plan para continuar.')
    }

    const nameParts = original.name.split('.')
    const ext = nameParts.length > 1 ? '.' + nameParts.pop() : ''
    const newName = nameParts.join('.') + ' (Copia)' + ext

    const copy = {
      ...original,
      id: generateId(),
      name: newName,
      folderId: targetFolderId || null,
      isDeleted: false,
      deletedAt: null,
      downloadsCount: 0,
      createdAt: new Date().toISOString()
    }

    setFiles(prev => [copy, ...prev])
    apiRequest('/files', {
      method: 'POST',
      body: JSON.stringify(copy)
    }).catch(() => {})
    return copy
  }

  const createDownloadLink = ({ targetType, targetId, title, password, includePasswordInUrl, expiresAt, userId }) => {
    const token = generateToken(10)
    const newLink = {
      id: generateId(),
      userId,
      targetType,
      targetId,
      title: title ? title.trim() : (targetType === 'folder' ? 'Enlace de Carpeta' : 'Enlace de Descarga'),
      token,
      password: password ? password.trim() : null,
      includePasswordInUrl: Boolean(includePasswordInUrl),
      expiresAt: expiresAt || null,
      downloadsCount: 0,
      createdAt: new Date().toISOString()
    }

    setDownloadLinks(prev => [newLink, ...prev])
    apiRequest('/download-links', {
      method: 'POST',
      body: JSON.stringify(newLink)
    }).catch(() => {})
    return newLink
  }

  const revokeDownloadLink = (linkId) => {
    setDownloadLinks(prev => prev.filter(l => l.id !== linkId))
    apiRequest(`/download-links/${linkId}`, { method: 'DELETE' }).catch(() => {})
  }

  const recordDownload = (linkId) => {
    const link = downloadLinks.find(l => l.id === linkId)
    if (!link) return

    const nextLinkCount = (link.downloadsCount || 0) + 1
    setDownloadLinks(prev => prev.map(l => l.id === linkId ? { ...l, downloadsCount: nextLinkCount } : l))
    apiRequest(`/download-links/${linkId}`, {
      method: 'PATCH',
      body: JSON.stringify({ downloadsCount: nextLinkCount })
    }).catch(() => {})

    if (link.targetType === 'file') {
      const targetFile = files.find(f => f.id === link.targetId)
      const nextFileCount = (targetFile?.downloadsCount || 0) + 1
      setFiles(prev => prev.map(f => f.id === link.targetId ? { ...f, downloadsCount: nextFileCount } : f))
      apiRequest(`/files/${link.targetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ downloadsCount: nextFileCount })
      }).catch(() => {})
    }
  }

  const adminRestrictFile = (fileId, reason) => {
    const textReason = reason || 'Restringido por moderación del administrador.'
    setFiles(prev => prev.map(f => f.id === fileId ? {
      ...f,
      isRestricted: true,
      restrictionReason: textReason
    } : f))
    apiRequest(`/files/${fileId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isRestricted: true, restrictionReason: textReason })
    }).catch(() => {})
  }

  const adminUnrestrictFile = (fileId) => {
    setFiles(prev => prev.map(f => f.id === fileId ? {
      ...f,
      isRestricted: false,
      restrictionReason: null
    } : f))
    apiRequest(`/files/${fileId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isRestricted: false, restrictionReason: null })
    }).catch(() => {})
  }

  const adminDeleteFilePermanently = (fileId) => {
    setFiles(prev => prev.filter(f => f.id !== fileId))
    setDownloadLinks(prev => prev.filter(l => !(l.targetType === 'file' && l.targetId === fileId)))
    apiRequest(`/files/${fileId}`, { method: 'DELETE' }).catch(() => {})
    apiRequest(`/download-links/by-target/${fileId}`, { method: 'DELETE' }).catch(() => {})
  }

  const adminDeleteFolderPermanently = (folderId) => {
    const folderIdsToDelete = getAllDescendantFolderIds(folderId)
    const filesToDelete = files.filter(f => folderIdsToDelete.includes(f.folderId))
    const fileIds = filesToDelete.map(f => f.id)

    setFolders(prev => prev.filter(f => !folderIdsToDelete.includes(f.id)))
    setFiles(prev => prev.filter(f => !folderIdsToDelete.includes(f.folderId)))
    setDownloadLinks(prev => prev.filter(l => {
      if (l.targetType === 'folder' && folderIdsToDelete.includes(l.targetId)) return false
      if (l.targetType === 'file' && fileIds.includes(l.targetId)) return false
      return true
    }))

    folderIdsToDelete.forEach(id => {
      apiRequest(`/folders/${id}`, { method: 'DELETE' }).catch(() => {})
      apiRequest(`/download-links/by-target/${id}`, { method: 'DELETE' }).catch(() => {})
    })
    fileIds.forEach(fid => {
      apiRequest(`/files/${fid}`, { method: 'DELETE' }).catch(() => {})
      apiRequest(`/download-links/by-target/${fid}`, { method: 'DELETE' }).catch(() => {})
    })
  }

  return (
    <FileContext.Provider
      value={{
        files,
        folders,
        downloadLinks,
        isLoadingFiles,
        currentFolderId,
        setCurrentFolderId,
        searchQuery,
        setSearchQuery,
        fileTypeFilter,
        setFileTypeFilter,
        viewMode,
        setViewMode,
        previewFile,
        setPreviewFile,
        detailsFile,
        setDetailsFile,
        shareModalTarget,
        setShareModalTarget,
        moveCopyTarget,
        setMoveCopyTarget,
        isUploadModalOpen,
        setIsUploadModalOpen,
        isCreateFolderModalOpen,
        setIsCreateFolderModalOpen,
        getUserStorageUsed,
        createFolder,
        renameFolder,
        deleteFolder,
        restoreFolder,
        uploadFile,
        deleteFile,
        restoreFile,
        emptyTrash,
        moveFile,
        duplicateFile,
        createDownloadLink,
        revokeDownloadLink,
        recordDownload,
        adminRestrictFile,
        adminUnrestrictFile,
        adminDeleteFilePermanently,
        adminDeleteFolderPermanently
      }}
    >
      {children}
    </FileContext.Provider>
  )
}

export const useFiles = () => {
  const context = useContext(FileContext)
  if (!context) throw new Error('useFiles must be used within FileProvider')
  return context
}
````

## File: src/data/initialData.js
````javascript
export const INITIAL_USERS = [
  {
    id: 'user-admin',
    name: 'Administrador CloudBox',
    email: 'admin@cloudbox.com',
    password: 'admin123',
    role: 'admin',
    bio: 'Superadministrador de la plataforma CloudBox. Moderación global, auditoría de archivos y control de usuarios.',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    plan: 'enterprise',
    storageLimit: 536870912000,
    isVerified: true,
    isBlocked: false,
    createdAt: '2026-01-01T10:00:00.000Z'
  },
  {
    id: 'user-jessica',
    name: 'Jessica Hernández',
    email: 'jessica@ceutec.edu',
    password: 'jessica123',
    role: 'user',
    bio: 'Estudiante de Ingeniería de Software en CEUTEC. Desarrollando soluciones web modernas y almacenamiento en la nube.',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80',
    plan: 'pro',
    storageLimit: 53687091200,
    isVerified: true,
    isBlocked: false,
    createdAt: '2026-02-15T08:30:00.000Z'
  },
  {
    id: 'user-carlos',
    name: 'Carlos Mendoza',
    email: 'carlos@cloudbox.com',
    password: 'user123',
    role: 'user',
    bio: 'Diseñador UI/UX y creador de contenidos digitales. Uso CloudBox para compartir recursos gráficos con clientes.',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    plan: 'free',
    storageLimit: 5368709120,
    isVerified: true,
    isBlocked: false,
    createdAt: '2026-03-01T11:00:00.000Z'
  }
]

export const INITIAL_FOLDERS = [
  {
    id: 'folder-1',
    name: 'Documentos Académicos',
    userId: 'user-jessica',
    parentId: null,
    color: '#4f46e5',
    isDeleted: false,
    deletedAt: null,
    createdAt: '2026-02-16T09:00:00.000Z'
  },
  {
    id: 'folder-2',
    name: 'Proyecto Ingeniería de Software',
    userId: 'user-jessica',
    parentId: 'folder-1',
    color: '#0284c7',
    isDeleted: false,
    deletedAt: null,
    createdAt: '2026-02-17T10:15:00.000Z'
  },
  {
    id: 'folder-3',
    name: 'Multimedia y Recursos',
    userId: 'user-jessica',
    parentId: null,
    color: '#10b981',
    isDeleted: false,
    deletedAt: null,
    createdAt: '2026-02-18T14:20:00.000Z'
  },
  {
    id: 'folder-4',
    name: 'Diseños y Brandbook',
    userId: 'user-carlos',
    parentId: null,
    color: '#f59e0b',
    isDeleted: false,
    deletedAt: null,
    createdAt: '2026-03-02T12:00:00.000Z'
  }
]

export const INITIAL_FILES = [
  {
    id: 'file-1',
    name: 'Especificacion_Requerimientos_Proyecto2.pdf',
    userId: 'user-jessica',
    folderId: 'folder-2',
    size: 2457600,
    type: 'pdf',
    mimeType: 'application/pdf',
    url: 'https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
    isDeleted: false,
    deletedAt: null,
    isRestricted: false,
    restrictionReason: null,
    downloadsCount: 14,
    createdAt: '2026-02-18T11:00:00.000Z'
  },
  {
    id: 'file-2',
    name: 'Arquitectura_del_Sistema_CloudBox.png',
    userId: 'user-jessica',
    folderId: 'folder-2',
    size: 1843200,
    type: 'image',
    mimeType: 'image/png',
    url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    isDeleted: false,
    deletedAt: null,
    isRestricted: false,
    restrictionReason: null,
    downloadsCount: 29,
    createdAt: '2026-02-19T14:30:00.000Z'
  },
  {
    id: 'file-3',
    name: 'Podcast_Presentacion_Tecnica.mp3',
    userId: 'user-jessica',
    folderId: 'folder-3',
    size: 6291456,
    type: 'audio',
    mimeType: 'audio/mpeg',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    isDeleted: false,
    deletedAt: null,
    isRestricted: false,
    restrictionReason: null,
    downloadsCount: 8,
    createdAt: '2026-02-20T16:00:00.000Z'
  },
  {
    id: 'file-4',
    name: 'Demo_Video_Promocional.mp4',
    userId: 'user-jessica',
    folderId: 'folder-3',
    size: 1128375,
    type: 'video',
    mimeType: 'video/mp4',
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    isDeleted: false,
    deletedAt: null,
    isRestricted: false,
    restrictionReason: null,
    downloadsCount: 42,
    createdAt: '2026-02-21T18:45:00.000Z'
  },
  {
    id: 'file-5',
    name: 'Configuracion_Servidor.json',
    userId: 'user-jessica',
    folderId: null,
    size: 4096,
    type: 'document-text',
    mimeType: 'application/json',
    content: JSON.stringify({
      appName: 'CloudBox Storage Pro',
      version: '2.5.0',
      cloudRegion: 'us-east-1',
      encryption: 'AES-256-GCM',
      maxUploadParallel: 4,
      features: {
        chat: true,
        downloadLinks: true,
        previewInApp: true,
        adminAudit: true
      }
    }, null, 2),
    url: null,
    isDeleted: false,
    deletedAt: null,
    isRestricted: false,
    restrictionReason: null,
    downloadsCount: 5,
    createdAt: '2026-02-22T08:00:00.000Z'
  },
  {
    id: 'file-6',
    name: 'Manual_Usuario_CloudBox.txt',
    userId: 'user-jessica',
    folderId: 'folder-1',
    size: 8192,
    type: 'document-text',
    mimeType: 'text/plain',
    content: `BIENVENIDO A CLOUDBOX

Plataforma integral de gestión de archivos personales, carpetas y enlaces seguros.

1. Subida de Archivos:
Arrastra y suelta tus archivos o haz clic en Subir Archivo.

2. Previsualización:
Podrás ver imágenes, reproducir audios y videos, y leer documentos directamente en la web.

3. Enlaces Compartidos:
Crea enlaces protegidos con contraseña y fechas de expiración independientes.

4. Papelera de Reciclaje:
Al eliminar carpetas o archivos, van a la papelera hasta que decidas vaciarla.`,
    url: null,
    isDeleted: false,
    deletedAt: null,
    isRestricted: false,
    restrictionReason: null,
    downloadsCount: 3,
    createdAt: '2026-02-22T09:30:00.000Z'
  },
  {
    id: 'file-7',
    name: 'Logotipo_Vectorial_CEUTEC.png',
    userId: 'user-carlos',
    folderId: 'folder-4',
    size: 940000,
    type: 'image',
    mimeType: 'image/png',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
    isDeleted: false,
    deletedAt: null,
    isRestricted: false,
    restrictionReason: null,
    downloadsCount: 19,
    createdAt: '2026-03-02T13:10:00.000Z'
  }
]

export const INITIAL_DOWNLOAD_LINKS = [
  {
    id: 'link-1',
    userId: 'user-jessica',
    targetType: 'file',
    targetId: 'file-1',
    title: 'Enlace para Evaluación Docente',
    token: 'doc-eval-2026',
    password: null,
    includePasswordInUrl: false,
    expiresAt: '2026-12-31T23:59:59.000Z',
    downloadsCount: 14,
    createdAt: '2026-02-18T12:00:00.000Z'
  },
  {
    id: 'link-2',
    userId: 'user-jessica',
    targetType: 'file',
    targetId: 'file-1',
    title: 'Enlace con Clave de Seguridad',
    token: 'doc-confidencial',
    password: 'secretoceutec',
    includePasswordInUrl: true,
    expiresAt: null,
    downloadsCount: 6,
    createdAt: '2026-02-18T15:00:00.000Z'
  },
  {
    id: 'link-3',
    userId: 'user-jessica',
    targetType: 'folder',
    targetId: 'folder-2',
    title: 'Descarga Completa Carpeta Proyecto',
    token: 'folder-proyecto2',
    password: 'react2026',
    includePasswordInUrl: false,
    expiresAt: '2026-12-30T00:00:00.000Z',
    downloadsCount: 9,
    createdAt: '2026-02-19T10:00:00.000Z'
  }
]

export const INITIAL_CHAT_MESSAGES = [
  {
    id: 'msg-1',
    senderId: 'user-admin',
    senderName: 'Administrador CloudBox',
    senderAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    channelId: 'general',
    text: '¡Bienvenidos a la plataforma CloudBox! Recuerden mantener un uso respetuoso del almacenamiento y compartir enlaces de forma segura.',
    isModerated: false,
    createdAt: '2026-02-15T09:00:00.000Z'
  },
  {
    id: 'msg-2',
    senderId: 'user-jessica',
    senderName: 'Jessica Hernández',
    senderAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80',
    channelId: 'general',
    text: 'Hola a todos, acabo de subir los recursos del Proyecto 2 de Ingeniería de Software para revisión.',
    isModerated: false,
    createdAt: '2026-02-18T11:30:00.000Z'
  },
  {
    id: 'msg-3',
    senderId: 'user-carlos',
    senderName: 'Carlos Mendoza',
    senderAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    channelId: 'general',
    text: 'Excelente Jessica, ya revisé los archivos compartidos mediante el enlace. La previsualización de video y documentos funciona excelente.',
    isModerated: false,
    createdAt: '2026-02-18T12:05:00.000Z'
  }
]

export const STORAGE_PLANS = [
  {
    id: 'free',
    name: 'Plan Básico',
    tagline: 'Ideal para uso personal cotidiano',
    sizeBytes: 5368709120,
    sizeText: '5 GB',
    price: 0,
    features: [
      '5 GB de almacenamiento en la nube',
      'Previsualización de imágenes y audio',
      'Enlaces de descarga básicos',
      'Acceso al chat de comunidad'
    ]
  },
  {
    id: 'pro',
    name: 'Plan Profesional',
    tagline: 'Para estudiantes y profesionales exigentes',
    sizeBytes: 53687091200,
    sizeText: '50 GB',
    price: 9.99,
    popular: true,
    features: [
      '50 GB de almacenamiento de alta velocidad',
      'Enlaces protegidos con contraseña ilimitados',
      'Fechas de expiración personalizadas',
      'Previsualización completa (Video, Audio, Docs, PDF)',
      'Soporte prioritario y panel analítico completo'
    ]
  },
  {
    id: 'enterprise',
    name: 'Plan Empresarial',
    tagline: 'Máxima capacidad sin restricciones',
    sizeBytes: 536870912000,
    sizeText: '500 GB',
    price: 24.99,
    features: [
      '500 GB de almacenamiento ultra rápido',
      'Múltiples enlaces simultáneos por archivo/carpeta',
      'Auditoría y estadísticas avanzadas en tiempo real',
      'Transferencia de archivos de gran tamaño',
      'Seguridad de nivel corporativo'
    ]
  }
]
````

## File: src/utils/api.js
````javascript
export const apiRequest = async (path, options = {}) => {
  const response = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  })

  if (!response.ok) {
    const text = await response.text()
    let message = text || `Error HTTP ${response.status}`
    try {
      const parsed = JSON.parse(text)
      if (parsed?.error) message = parsed.error
    } catch (e) {
    }
    const err = new Error(message)
    err.status = response.status
    throw err
  }

  return response.json()
}
````

## File: .env.example
````
PORT=5000
GMAIL_USER=tu_correo@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
````

## File: README.md
````markdown
# CloudBox - Plataforma de Gestión y Almacenamiento Seguro de Archivos

Sistema web desarrollado con **React**, **Vite** y **Tailwind CSS** para la gestión personal de archivos en la nube, carpetas jerárquicas, previsualización multimedia interactiva, enlaces de descarga seguros con contraseña y expiración, chat comunitario integrado, planes de almacenamiento con pago simulado y panel de administración integral.

---

## Características Implementadas

### 1. Registro y Autenticación de Usuarios
- Formulario de registro completo que permite ingresar nombre, correo, contraseña, biografía y selección de foto de perfil (avatares predefinidos o subida de imagen propia desde el dispositivo).
- Inicio de sesión con validación de credenciales, bloqueo de cuentas suspendidas y verificación obligatoria de correo.
- Confirmación de cuenta y recuperación de contraseña mediante despacho de correo electrónico con códigos de 6 dígitos y enlaces directos (`?verify=` y `?reset=`).
- Buzón interactivo de notificaciones y correos del sistema en tiempo real para visualizar los correos recibidos, con botón de confirmación en 1 clic y soporte opcional para integración con EmailJS.

### 2. Gestión de Archivos
- Carga de archivos desde el dispositivo mediante selector o arrastrar y soltar (Drag and Drop), con verificación de cuota de almacenamiento disponible.
- Visualización en cuadrícula (Grid) y en lista (List), con buscador en tiempo real y filtros por tipo de archivo.
- Consulta de metadatos detallados (nombre, tipo MIME, tamaño en bytes/MB, fecha y hora de subida, propietario, carpeta y contador de descargas).
- Previsualización directa en la aplicación sin necesidad de descarga:
  - **Imágenes**: visualizador con zoom y rotación 90°.
  - **Audio**: reproductor interactivo con controles de reproducción.
  - **Video**: reproductor de video HTML5 de alta definición.
  - **Documentos y Código**: visor de documentos PDF y visor de texto/código formateado.
- Descarga directa de archivos a la computadora.
- Eliminación a la papelera con deshabilitación automática de sus enlaces de descarga asociados.

### 3. Gestión de Carpetas
- Creación de carpetas personalizadas con paleta de colores distintivos y estructura en árbol (subcarpetas anidadas).
- Mover archivos entre carpetas (lo quita de la carpeta anterior).
- Duplicar archivos (crea una copia independiente que ocupa almacenamiento adicional dentro del plan del usuario).
- Al eliminar una carpeta, todos los archivos que contiene y sus enlaces de descarga asociados se trasladan a la papelera.
- Papelera de reciclaje con opción para restaurar elementos o vaciar permanentemente liberando espacio en la cuenta.

### 4. Panel de Administración y Moderación
- Vista exclusiva para el usuario administrador con permisos globales.
- Auditoría de todos los archivos de cualquier usuario de la plataforma.
- Restricción de archivos con motivo específico (bloquea la visualización pública) y eliminación definitiva.
- Moderación y eliminación definitiva de carpetas.
- Moderación del chat comunitario (marcar mensajes inapropiados o eliminarlos).
- Control de usuarios: bloqueo/desbloqueo de cuentas, restablecimiento directo de contraseñas y ajuste de cuotas de almacenamiento.

### 5. Enlaces de Descarga Múltiples y Personalizados
- Generación de enlaces de descarga tanto para archivos individuales como para carpetas completas.
- Múltiples enlaces simultáneos por archivo o carpeta, cada uno con su propio título, clave de acceso y fecha de expiración opcional.
- Dos modalidades de contraseña:
  - Incluida directamente en el enlace URL para acceso inmediato.
  - Entregada por separado, solicitando al destinatario ingresar la contraseña en el portal.
- Revocación independiente de cualquier enlace sin alterar los demás enlaces activos.
- Portal público de descarga (`?share=TOKEN`) con validación de clave, comprobación de expiración, previsualización y descarga individual o masiva de carpetas.

### 6. Chat Integrado
- Comunicación entre usuarios registrados con actualización inmediata.
- Identificación de usuario con avatar, nombre y hora.
- Herramientas de moderación en tiempo real para el administrador.

### 7. Planes de Almacenamiento y Pago Simulado
- Planes disponibles:
  - **Plan Básico**: 5 GB (Gratuito)
  - **Plan Profesional**: 50 GB ($9.99 / mes)
  - **Plan Empresarial**: 500 GB ($24.99 / mes)
- Formulario de pago simulado con tarjeta de crédito/débito, formateo automático y confirmación con actualización instantánea de la cuota de almacenamiento.

### 8. Panel de Estadísticas Personales
- Gráfico circular de porcentaje de almacenamiento utilizado vs total disponible.
- Desglose detallado por tipo de archivo (Imágenes, Videos, Audios, Documentos/PDF, Otros) con peso y porcentaje.
- Métricas de archivos totales, carpetas, enlaces activos y descargas acumuladas.

---

## Cuentas de Acceso Preconfiguradas para Pruebas

| Rol | Correo Electrónico | Contraseña | Plan |
| :--- | :--- | :--- | :--- |
| **Super Administrador** | `admin@cloudbox.com` | `admin123` | Empresarial (500 GB) |
| **Usuario Pro (Jessica)** | `jessica@ceutec.edu` | `jessica123` | Profesional (50 GB) |
| **Usuario Básico (Carlos)**| `carlos@cloudbox.com` | `user123` | Básico (5 GB) |

*Nota: La barra de navegación superior incluye un selector rápido de cuentas para alternar de forma instantánea entre perfiles sin necesidad de escribir las credenciales.*

---

## Base de Datos SQLite

El proyecto almacena toda la persistencia (usuarios, sesiones, carpetas, archivos, enlaces de descarga, mensajes de chat y correos) en una base de datos **SQLite** ubicada en `database/cloudbox.sqlite`, gestionada por el servidor Express (`server/index.js` y `server/db.js`).

## Instrucciones para Ejecutar el Proyecto

1. Instalar las dependencias (si no se han instalado):
```bash
npm install
```

2. Iniciar la aplicación completa (servidor SQLite en el puerto `5000` + frontend Vite en el puerto `3000`):
```bash
npm run dev
```

3. Abrir en el navegador en `http://localhost:3000`.

4. Para generar el paquete de producción:
```bash
npm run build
```
````

## File: vite.config.js
````javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true
      }
    }
  }
})
````

## File: src/components/auth/ForgotPasswordModal.jsx
````javascript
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
            <p className="text-xs text-slate-500">Enviaremos un enlace de restablecimiento vía Gmail</p>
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
                  Hemos despachado el enlace de restablecimiento y código de seguridad a <span className="font-bold">{email}</span> vía Gmail. Revisa tu bandeja de entrada o el registro de envíos.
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
                <span>Ver Registro de Correos</span>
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
                {isLoading ? 'Enviando vía Gmail...' : 'Enviar Enlace de Restablecimiento'}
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
````

## File: src/components/auth/ResetPasswordModal.jsx
````javascript
import React, { useState, useEffect } from 'react'
import { X, Lock, CheckCircle2, AlertCircle, KeyRound, Inbox } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useEmail } from '../../context/EmailContext'

export const ResetPasswordModal = ({ isOpen, onClose, targetEmail, defaultToken, onOpenLogin }) => {
  const { resetPassword } = useAuth()
  const { emails, openEmailInInbox, setIsInboxOpen } = useEmail()

  const [email, setEmail] = useState(targetEmail || '')
  const [token, setToken] = useState(defaultToken || '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (isOpen) {
      setEmail(targetEmail || '')
      setToken(defaultToken || '')
      setNewPassword('')
      setConfirmPassword('')
      setError('')
      setSuccess('')
    }
  }, [isOpen, targetEmail, defaultToken])

  if (!isOpen) return null

  const latestResetEmail = emails.find(
    e => e.to?.toLowerCase() === email.toLowerCase().trim() && e.type === 'PASSWORD_RESET'
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    if (newPassword.length < 6) {
      setError('La contraseña debe tener mínimo 6 caracteres.')
      return
    }

    try {
      await resetPassword(email, token, newPassword)
      setSuccess('Contraseña restablecida con éxito. Ya puedes iniciar sesión.')
      if (window.location.search.includes('reset=')) {
        window.history.replaceState({}, '', window.location.pathname)
      }
      setTimeout(() => {
        onClose()
        if (onOpenLogin) onOpenLogin()
      }, 1500)
    } catch (err) {
      setError(err.message)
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
              <p className="text-xs text-slate-500">Ingresa tu código y define tu nueva clave</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Correo Electrónico</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">Código de Seguridad (Enviado al correo)</label>
              <button
                type="button"
                onClick={() => latestResetEmail ? openEmailInInbox(latestResetEmail) : setIsInboxOpen(true)}
                className="text-[11px] text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
              >
                <Inbox className="w-3 h-3" />
                <span>Ver correo</span>
              </button>
            </div>
            <input
              type="text"
              required
              value={token}
              onChange={e => setToken(e.target.value)}
              placeholder="Código de 6 dígitos"
              className="w-full py-2.5 text-center font-mono text-xl tracking-widest bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Nueva Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Confirmar Nueva Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all mt-4"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Actualizar Contraseña</span>
          </button>
        </form>
      </div>
    </div>
  )
}
````

## File: src/components/auth/VerifyModal.jsx
````javascript
import React, { useState, useEffect } from 'react'
import { X, Mail, CheckCircle2, AlertCircle, RefreshCw, Inbox } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useEmail } from '../../context/EmailContext'

export const VerifyModal = ({ isOpen, onClose, targetEmail, defaultToken }) => {
  const { verifyAccount, resendVerificationEmail } = useAuth()
  const { emails, openEmailInInbox, setIsInboxOpen } = useEmail()

  const [email, setEmail] = useState(targetEmail || '')
  const [code, setCode] = useState(defaultToken || '')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isResending, setIsResending] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setEmail(targetEmail || '')
      setCode(defaultToken || '')
      setError('')
      setSuccess('')
    }
  }, [isOpen, targetEmail, defaultToken])

  if (!isOpen) return null

  const latestVerificationEmail = emails.find(
    e => e.to?.toLowerCase() === email.toLowerCase().trim() && e.type === 'VERIFICATION'
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await verifyAccount(email, code)
      setSuccess('¡Cuenta confirmada exitosamente! Bienvenido a CloudBox.')
      if (window.location.search.includes('verify=')) {
        window.history.replaceState({}, '', window.location.pathname)
      }
      setTimeout(() => {
        onClose()
      }, 1500)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleResend = async () => {
    setError('')
    setIsResending(true)
    try {
      await resendVerificationEmail(email)
      setSuccess('Se ha reenviado el correo de confirmación vía Gmail.')
      setTimeout(() => setSuccess(''), 4000)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsResending(false)
    }
  }

  const handleOpenInbox = () => {
    if (latestVerificationEmail) {
      openEmailInInbox(latestVerificationEmail)
    } else {
      setIsInboxOpen(true)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Confirmar Cuenta</h2>
              <p className="text-xs text-slate-500">Validación de correo electrónico vía Gmail</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Hemos enviado un correo electrónico vía Gmail a <span className="font-bold text-slate-800">{email}</span>. Revisa tu bandeja de entrada e ingresa el código de 6 dígitos o abre el enlace de confirmación.
          </p>

          {latestVerificationEmail?.deliveryNote && (
            <div className={`p-2.5 rounded-xl text-[11px] border ${
              latestVerificationEmail.deliveryStatus === 'sent'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              {latestVerificationEmail.deliveryNote}
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Código de Verificación</label>
            <input
              type="text"
              required
              maxLength={6}
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="000000"
              className="w-full py-3 text-center font-mono text-2xl tracking-widest bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm shadow-md shadow-emerald-200 flex items-center justify-center gap-2 transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Confirmar y Acceder</span>
          </button>

          <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-between items-center text-xs">
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
              <span>Reenviar correo</span>
            </button>

            <button
              type="button"
              onClick={handleOpenInbox}
              className="text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1.5 bg-indigo-50 px-3 py-1.5 rounded-lg"
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Ver Registro de Correos</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
````

## File: src/components/files/FilePreviewModal.jsx
````javascript
import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  X,
  Download,
  Share2,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Volume2,
  FileText,
  FileCode,
  ShieldAlert
} from 'lucide-react'
import { formatBytes, formatDate, downloadBlob, stopMediaElement } from '../../utils/helpers'

export const FilePreviewModal = ({ file, isOpen, onClose, onShare }) => {
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [mediaError, setMediaError] = useState(false)
  const mediaRef = useRef(null)

  const handleClose = useCallback(() => {
    stopMediaElement(mediaRef.current)
    onClose()
  }, [onClose])

  useEffect(() => {
    setZoom(1)
    setRotation(0)
    setMediaError(false)
    const currentMedia = mediaRef.current
    return () => {
      stopMediaElement(currentMedia)
    }
  }, [isOpen, file?.id])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, handleClose])

  if (!isOpen || !file) return null

  const handleDownload = () => {
    downloadBlob(file.url || file.content, file.name, file.mimeType)
  }

  const renderPreviewContent = () => {
    if (file.isRestricted) {
      return (
        <div className="p-12 text-center text-slate-400">
          <ShieldAlert className="w-16 h-16 text-rose-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-800">Archivo Restringido</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {file.restrictionReason || 'Este archivo ha sido restringido por el administrador y no está disponible para visualización pública.'}
          </p>
        </div>
      )
    }

    if (file.type === 'image') {
      return (
        <div className="flex flex-col items-center justify-center p-4 min-h-[360px] bg-slate-900/5 rounded-2xl relative overflow-hidden">
          <div className="flex items-center gap-2 mb-3 bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 text-xs shadow-sm">
            <button
              onClick={() => setZoom(prev => Math.min(prev + 0.25, 3))}
              className="p-1 hover:bg-slate-100 rounded text-slate-700"
              title="Acercar"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <span className="font-mono">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom(prev => Math.max(prev - 0.25, 0.5))}
              className="p-1 hover:bg-slate-100 rounded text-slate-700"
              title="Alejar"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <div className="w-px h-4 bg-slate-200" />
            <button
              onClick={() => setRotation(prev => (prev + 90) % 360)}
              className="p-1 hover:bg-slate-100 rounded text-slate-700"
              title="Rotar 90°"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-[60vh] max-w-full overflow-auto flex items-center justify-center p-2">
            <img
              src={file.url}
              alt={file.name}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transition: 'transform 0.2s ease-out'
              }}
              className="max-h-[50vh] object-contain rounded-lg shadow-lg select-none"
            />
          </div>
        </div>
      )
    }

    if (file.type === 'audio') {
      return (
        <div className="p-8 text-center bg-gradient-to-b from-indigo-50/50 to-purple-50/50 rounded-2xl border border-indigo-100">
          <div className="w-24 h-24 rounded-full bg-indigo-600 text-white flex items-center justify-center mx-auto mb-4 shadow-xl shadow-indigo-200">
            <Volume2 className="w-12 h-12" />
          </div>
          <h3 className="font-bold text-slate-800 text-base mb-1">{file.name}</h3>
          <p className="text-xs text-slate-400 mb-6">{formatBytes(file.size)} • Reproducción directa</p>

          <div className="max-w-md mx-auto">
            {mediaError ? (
              <p className="text-xs text-rose-600 font-medium bg-rose-50 border border-rose-200 rounded-xl p-3">
                No se pudo cargar o reproducir este archivo de audio.
              </p>
            ) : (
              <audio
                key={file.id}
                ref={mediaRef}
                src={file.url}
                controls
                autoPlay
                onError={() => setMediaError(true)}
                className="w-full outline-none"
              >
                Tu navegador no soporta el reproductor de audio.
              </audio>
            )}
          </div>
        </div>
      )
    }

    if (file.type === 'video') {
      return (
        <div className="bg-black rounded-2xl overflow-hidden shadow-2xl flex items-center justify-center">
          {mediaError ? (
            <div className="p-10 text-center text-rose-300 text-xs space-y-2">
              <p className="font-bold text-sm text-white">No se pudo reproducir el video</p>
              <p>El archivo multimedia no está disponible o el formato no es compatible con el navegador.</p>
            </div>
          ) : (
            <video
              key={file.id}
              ref={mediaRef}
              src={file.url}
              controls
              autoPlay
              onError={() => setMediaError(true)}
              className="w-full max-h-[65vh] object-contain outline-none"
            >
              Tu navegador no soporta la reproducción de video HTML5.
            </video>
          )}
        </div>
      )
    }

    if (file.type === 'pdf') {
      return (
        <div className="w-full h-[65vh] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 flex flex-col">
          <div className="p-2.5 bg-slate-800 text-white flex items-center justify-between text-xs px-4">
            <span className="font-mono flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-400" />
              {file.name}
            </span>
            <span className="text-slate-400">Visualizador PDF integrado</span>
          </div>
          <iframe
            src={`${file.url}#toolbar=1`}
            title={file.name}
            className="w-full flex-1 border-0"
          />
        </div>
      )
    }

    if (file.type === 'document-text' || file.type === 'code' || file.content) {
      return (
        <div className="rounded-2xl border border-slate-200 bg-slate-900 text-slate-100 overflow-hidden flex flex-col max-h-[60vh]">
          <div className="p-3 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between text-xs px-4">
            <span className="font-mono flex items-center gap-2 text-indigo-300">
              <FileCode className="w-4 h-4" />
              {file.name}
            </span>
            <span className="text-slate-400 font-mono">{formatBytes(file.size)}</span>
          </div>
          <pre className="p-4 font-mono text-xs overflow-auto leading-relaxed select-text flex-1">
            <code>{file.content || 'Sin contenido de texto disponible para visualizar.'}</code>
          </pre>
        </div>
      )
    }

    return (
      <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-200">
        <FileText className="w-16 h-16 text-slate-400 mx-auto mb-3" />
        <h3 className="font-bold text-slate-800 text-base">{file.name}</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          Este tipo de archivo ({file.mimeType || 'binario'}) no cuenta con visor interactivo en pantalla. Puedes descargarlo directamente a tu equipo.
        </p>
        <button
          onClick={handleDownload}
          className="mt-4 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>Descargar a mi dispositivo</span>
        </button>
      </div>
    )
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95">
        <div className="p-4 sm:px-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3 min-w-0 flex-1 mr-4">
            <h2 className="text-base font-bold text-slate-800 truncate">{file.name}</h2>
            <span className="text-xs text-slate-400 hidden sm:inline shrink-0">
              {formatBytes(file.size)} • {formatDate(file.createdAt)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onShare(file)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-xl transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Compartir</span>
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Descargar</span>
            </button>

            <button
              onClick={handleClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 flex-1 overflow-y-auto bg-slate-100/40">
          {renderPreviewContent()}
        </div>
      </div>
    </div>
  )
}
````

## File: src/components/layout/EmailNotificationDrawer.jsx
````javascript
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

                  {activeEmail.type === 'PASSWORD_RESET' && (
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
````

## File: src/components/shares/PublicShareView.jsx
````javascript
import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Cloud,
  Download,
  Lock,
  Calendar,
  AlertCircle,
  FileCheck,
  Folder,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileCode,
  ShieldCheck,
  KeyRound,
  ArrowRight,
  Eye
} from 'lucide-react'
import { formatBytes, formatDate, downloadBlob, stopMediaElement } from '../../utils/helpers'

export const PublicShareView = ({
  token,
  urlPassword,
  downloadLinks,
  files,
  folders,
  users,
  onRecordDownload,
  onClose
}) => {
  const link = downloadLinks.find(l => l.token === token)
  const [passwordInput, setPasswordInput] = useState(urlPassword || '')
  const [isUnlocked, setIsUnlocked] = useState(() => {
    if (!link) return false
    if (!link.password) return true
    if (urlPassword && urlPassword === link.password) return true
    return false
  })
  const [passwordError, setPasswordError] = useState('')
  const [previewingFile, setPreviewingFile] = useState(null)
  const mediaRef = useRef(null)

  const handleClose = useCallback(() => {
    stopMediaElement(mediaRef.current)
    onClose()
  }, [onClose])

  const isFolder = link?.targetType === 'folder'
  const folder = isFolder ? folders.find(f => f.id === link.targetId) : null
  const file = !isFolder && link ? files.find(f => f.id === link.targetId) : null

  useEffect(() => {
    const currentMedia = mediaRef.current
    return () => {
      stopMediaElement(currentMedia)
    }
  }, [isUnlocked, file?.id])

  if (!link) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl border border-slate-200">
          <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800">Enlace no encontrado</h2>
          <p className="text-xs text-slate-500 mt-2">
            El enlace de descarga que intentas abrir ha sido revocado o ya no existe.
          </p>
          <button
            onClick={onClose}
            className="mt-6 px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-xs shadow-md"
          >
            Volver a CloudBox
          </button>
        </div>
      </div>
    )
  }

  const isExpired = link.expiresAt && new Date(link.expiresAt) < new Date()
  if (isExpired) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl border border-slate-200">
          <Calendar className="w-16 h-16 text-amber-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800">Enlace Expirado</h2>
          <p className="text-xs text-slate-500 mt-2">
            Este enlace de descarga expiró el {formatDate(link.expiresAt)}. Solicita un nuevo enlace al propietario.
          </p>
          <button
            onClick={onClose}
            className="mt-6 px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-xs shadow-md"
          >
            Volver a CloudBox
          </button>
        </div>
      </div>
    )
  }

  const handlePasswordSubmit = (e) => {
    e.preventDefault()
    setPasswordError('')
    if (passwordInput.trim() === link.password) {
      setIsUnlocked(true)
    } else {
      setPasswordError('Contraseña incorrecta. Por favor intenta de nuevo.')
    }
  }

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-200">
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 text-center">Enlace Protegido con Contraseña</h2>
          <p className="text-xs text-slate-500 text-center mt-1 mb-6">
            El remitente protegió el acceso a este contenido. Ingresa la clave para continuar.
          </p>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {passwordError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                {passwordError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Contraseña de Acceso</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoFocus
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2"
            >
              <span>Desbloquear y Ver Contenido</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    )
  }

  const folderFiles = isFolder ? files.filter(f => f.folderId === folder?.id && !f.isDeleted) : []
  const owner = users.find(u => u.id === link.userId)

  const handleDownloadSingle = (targetFile) => {
    onRecordDownload(link.id)
    downloadBlob(targetFile.url || targetFile.content, targetFile.name, targetFile.mimeType)
  }

  const handleDownloadAllFolder = () => {
    folderFiles.forEach(f => {
      handleDownloadSingle(f)
    })
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
            <Cloud className="w-5 h-5" />
          </div>
          <span className="font-bold text-slate-800">CloudBox Share</span>
        </div>
        <button
          onClick={handleClose}
          className="text-xs text-indigo-600 hover:underline font-semibold"
        >
          Ir al Inicio de CloudBox
        </button>
      </header>

      <main className="max-w-3xl w-full mx-auto p-4 sm:p-6 my-auto">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                {isFolder ? <Folder className="w-8 h-8" /> : <FileCheck className="w-8 h-8" />}
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                  {isFolder ? 'Carpeta Compartida' : 'Archivo Compartido'}
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                  {isFolder ? folder?.name : file?.name}
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Compartido por <span className="font-semibold text-slate-600">{owner?.name || 'Usuario'}</span> • {formatDate(link.createdAt)}
                </p>
              </div>
            </div>

            {!isFolder && file && (
              <button
                onClick={() => handleDownloadSingle(file)}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 shrink-0 transition-transform hover:scale-105"
              >
                <Download className="w-5 h-5" />
                <span>Descargar ({formatBytes(file.size)})</span>
              </button>
            )}

            {isFolder && folderFiles.length > 0 && (
              <button
                onClick={handleDownloadAllFolder}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 shrink-0 transition-transform hover:scale-105"
              >
                <Download className="w-5 h-5" />
                <span>Descargar Todo ({folderFiles.length} archivos)</span>
              </button>
            )}
          </div>

          <div className="py-6">
            {!isFolder && file && (
              <div className="space-y-4">
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  {file.type === 'image' && file.url && (
                    <div className="max-h-96 overflow-hidden rounded-xl bg-slate-200 flex items-center justify-center mb-4">
                      <img src={file.url} alt={file.name} className="max-h-96 object-contain" />
                    </div>
                  )}

                  {file.type === 'audio' && file.url && (
                    <div className="p-4 text-center">
                      <audio ref={mediaRef} src={file.url} controls className="w-full" />
                    </div>
                  )}

                  {file.type === 'video' && file.url && (
                    <div className="rounded-xl overflow-hidden bg-black mb-4">
                      <video ref={mediaRef} src={file.url} controls className="w-full max-h-96 object-contain" />
                    </div>
                  )}

                  {(file.type === 'document-text' || file.content) && (
                    <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-xs max-h-80 overflow-auto">
                      <code>{file.content}</code>
                    </pre>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-3">
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">TAMAÑO</span>
                      <span className="font-bold text-slate-800">{formatBytes(file.size)}</span>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">TIPO</span>
                      <span className="font-bold text-slate-800 uppercase">{file.type}</span>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">DESCARGAS</span>
                      <span className="font-bold text-slate-800">{link.downloadsCount || 0}</span>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                      <span className="text-slate-400 block text-[10px]">SEGURIDAD</span>
                      <span className="font-bold text-emerald-600 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verificado
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isFolder && (
              <div className="space-y-3">
                <h3 className="font-bold text-slate-800 text-sm">
                  Archivos en esta carpeta ({folderFiles.length})
                </h3>

                {folderFiles.length === 0 ? (
                  <p className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                    Esta carpeta no contiene archivos públicos actualmente.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50">
                    {folderFiles.map(f => (
                      <div key={f.id} className="p-3.5 flex items-center justify-between hover:bg-white transition-colors">
                        <div className="flex items-center gap-3 truncate">
                          <FileText className="w-5 h-5 text-indigo-500 shrink-0" />
                          <div className="truncate">
                            <p className="text-xs font-semibold text-slate-800 truncate">{f.name}</p>
                            <p className="text-[11px] text-slate-400">{formatBytes(f.size)}</p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleDownloadSingle(f)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors shrink-0 ml-3"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Descargar</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="p-4 text-center text-xs text-slate-400">
        CloudBox Storage • Proyecto 2 de Ingeniería de Software
      </footer>
    </div>
  )
}
````

## File: src/context/AuthContext.jsx
````javascript
import React, { createContext, useContext, useState, useEffect } from 'react'
import { useEmail } from './EmailContext'
import { generateId } from '../utils/helpers'
import { apiRequest } from '../utils/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const { addEmailRecord } = useEmail()

  const [users, setUsers] = useState([])
  const [currentUser, setCurrentUser] = useState(null)
  const [isLoadingAuth, setIsLoadingAuth] = useState(true)
  const [pendingVerification, setPendingVerification] = useState(null)
  const [resetPasswordTokenData, setResetPasswordTokenData] = useState(null)

  useEffect(() => {
    let isMounted = true
    const loadAuthData = async () => {
      try {
        const [dbUsers, session] = await Promise.all([
          apiRequest('/users'),
          apiRequest('/session')
        ])
        if (isMounted) {
          setUsers(dbUsers)
          if (session?.currentUserId) {
            const found = dbUsers.find(u => u.id === session.currentUserId)
            setCurrentUser(found || null)
          }
        }
      } catch (e) {
      } finally {
        if (isMounted) setIsLoadingAuth(false)
      }
    }
    loadAuthData()
    return () => {
      isMounted = false
    }
  }, [])

  const persistSession = (userId) => {
    apiRequest('/session', {
      method: 'PUT',
      body: JSON.stringify({ currentUserId: userId || null })
    }).catch(() => {})
  }

  const persistUserUpdate = (userId, updates) => {
    apiRequest(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    }).catch(() => {})
  }

  const register = async ({ name, email, password, bio, avatar }) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        id: generateId(),
        name,
        email,
        password,
        bio,
        avatar,
        origin: window.location.origin
      })
    })

    setUsers(prev => [...prev, data.user])
    setPendingVerification({ email: data.user.email })
    if (data.emailRecord) {
      addEmailRecord(data.emailRecord)
    }

    return data.user
  }

  const verifyAccount = async (email, token) => {
    const data = await apiRequest('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ email, token })
    })

    setUsers(prev => prev.map(u => u.id === data.user.id ? data.user : u))
    setCurrentUser(data.user)
    setPendingVerification(null)
    return data.user
  }

  const resendVerificationEmail = async (email) => {
    const data = await apiRequest('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email, origin: window.location.origin })
    })

    setPendingVerification({ email })
    if (data.emailRecord) {
      addEmailRecord(data.emailRecord)
    }
  }

  const login = async (email, password) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      })
      setUsers(prev => prev.map(u => u.id === data.user.id ? data.user : u))
      setCurrentUser(data.user)
      return data.user
    } catch (err) {
      if (err.message.includes('confirmar tu cuenta')) {
        setPendingVerification({ email: email.toLowerCase().trim() })
      }
      throw err
    }
  }

  const logout = () => {
    setCurrentUser(null)
    persistSession(null)
  }

  const requestPasswordReset = async (email) => {
    const data = await apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email, origin: window.location.origin })
    })

    setResetPasswordTokenData({ email })
    if (data.emailRecord) {
      addEmailRecord(data.emailRecord)
    }

    return data
  }

  const resetPassword = async (email, token, newPassword) => {
    await apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, token, newPassword })
    })
    setResetPasswordTokenData(null)
  }

  const updateProfile = ({ name, bio, avatar }) => {
    if (!currentUser) return
    const updated = {
      ...currentUser,
      name: name ? name.trim() : currentUser.name,
      bio: bio !== undefined ? bio.trim() : currentUser.bio,
      avatar: avatar || currentUser.avatar
    }
    setUsers(prev => prev.map(u => u.id === currentUser.id ? updated : u))
    setCurrentUser(updated)
    persistUserUpdate(currentUser.id, {
      name: updated.name,
      bio: updated.bio,
      avatar: updated.avatar
    })
  }

  const upgradeUserPlan = (userId, planId, newLimit) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        return { ...u, plan: planId, storageLimit: newLimit }
      }
      return u
    }))
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, plan: planId, storageLimit: newLimit }))
    }
    persistUserUpdate(userId, { plan: planId, storageLimit: newLimit })
  }

  const adminToggleBlockUser = (userId) => {
    const target = users.find(u => u.id === userId)
    if (!target) return
    const nextBlocked = !target.isBlocked
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, isBlocked: nextBlocked } : u))
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, isBlocked: nextBlocked }))
    }
    persistUserUpdate(userId, { isBlocked: nextBlocked })
  }

  const adminResetUserPassword = (userId, newPassword) => {
    persistUserUpdate(userId, { password: newPassword })
  }

  const adminUpdateUserPlan = (userId, planId, newLimit) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, plan: planId, storageLimit: newLimit } : u))
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, plan: planId, storageLimit: newLimit }))
    }
    persistUserUpdate(userId, { plan: planId, storageLimit: newLimit })
  }

  const switchAccountQuick = (userId) => {
    const target = users.find(u => u.id === userId)
    if (target) {
      setCurrentUser(target)
      persistSession(target.id)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        users,
        currentUser,
        isLoadingAuth,
        pendingVerification,
        setPendingVerification,
        resetPasswordTokenData,
        setResetPasswordTokenData,
        register,
        verifyAccount,
        resendVerificationEmail,
        login,
        logout,
        requestPasswordReset,
        resetPassword,
        updateProfile,
        upgradeUserPlan,
        adminToggleBlockUser,
        adminResetUserPassword,
        adminUpdateUserPlan,
        switchAccountQuick
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
````

## File: src/utils/helpers.js
````javascript
export const formatBytes = (bytes, decimals = 2) => {
  if (!bytes || bytes === 0) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

export const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('es-HN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

export const getFileExtension = (filename) => {
  if (!filename) return ''
  const parts = filename.split('.')
  return parts.length > 1 ? parts.pop().toLowerCase() : ''
}

export const getFileType = (filename, mimeType = '') => {
  const ext = getFileExtension(filename)
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext) || mimeType.startsWith('image/')) {
    return 'image'
  }
  if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(ext) || mimeType.startsWith('audio/')) {
    return 'audio'
  }
  if (['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(ext) || mimeType.startsWith('video/')) {
    return 'video'
  }
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    return 'pdf'
  }
  if (['txt', 'md', 'json', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'sql', 'py', 'java', 'c', 'cpp'].includes(ext) || mimeType.startsWith('text/')) {
    return 'document-text'
  }
  if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'csv'].includes(ext)) {
    return 'document-office'
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return 'archive'
  }
  return 'other'
}

export const generateId = () => {
  return 'id_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36)
}

export const generateToken = (length = 12) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

const triggerAnchorDownload = (href, filename, openInNewTab = false) => {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  if (openInNewTab) {
    a.target = '_blank'
    a.rel = 'noreferrer'
  }
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

export const downloadBlob = async (content, filename, mimeType = 'application/octet-stream') => {
  if (!content) {
    alert('El archivo no tiene contenido disponible para descargar.')
    return
  }

  if (typeof content === 'string' && content.startsWith('data:')) {
    triggerAnchorDownload(content, filename)
    return
  }

  if (typeof content === 'string' && (content.startsWith('http://') || content.startsWith('https://'))) {
    try {
      const proxyUrl = `/api/proxy-download?url=${encodeURIComponent(content)}&filename=${encodeURIComponent(filename)}`
      const proxyRes = await fetch(proxyUrl)
      if (proxyRes.ok) {
        const blob = await proxyRes.blob()
        const objectUrl = URL.createObjectURL(blob)
        triggerAnchorDownload(objectUrl, filename)
        URL.revokeObjectURL(objectUrl)
        return
      }
      if (proxyRes.status !== 404) {
        throw new Error(`No se pudo descargar el archivo (código ${proxyRes.status}).`)
      }
      try {
        const directRes = await fetch(content)
        if (!directRes.ok) {
          throw new Error(`No se pudo descargar el archivo (código ${directRes.status}).`)
        }
        const blob = await directRes.blob()
        const objectUrl = URL.createObjectURL(blob)
        triggerAnchorDownload(objectUrl, filename)
        URL.revokeObjectURL(objectUrl)
      } catch (corsErr) {
        triggerAnchorDownload(content, filename, true)
      }
    } catch (error) {
      alert(error.message || 'Error al descargar el archivo.')
    }
    return
  }

  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  triggerAnchorDownload(url, filename)
  URL.revokeObjectURL(url)
}

export const stopMediaElement = (mediaEl) => {
  if (!mediaEl) return
  mediaEl.pause()
  mediaEl.currentTime = 0
  mediaEl.removeAttribute('src')
  const sources = mediaEl.querySelectorAll('source')
  sources.forEach((source) => source.removeAttribute('src'))
  mediaEl.load()
}

export const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=256&q=80'
]
````

## File: package.json
````json
{
  "name": "cloudbox-file-manager",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "concurrently \"node server/index.js\" \"vite\"",
    "client": "vite",
    "server": "node server/index.js",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "bcryptjs": "^3.0.3",
    "clsx": "^2.1.1",
    "concurrently": "^8.2.2",
    "cors": "^2.8.6",
    "express": "^4.21.2",
    "lucide-react": "^0.395.0",
    "nodemailer": "^6.9.16",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "sql.js": "^1.13.0",
    "tailwind-merge": "^2.3.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.3",
    "vite": "^5.2.0"
  }
}
````

## File: server/db.js
````javascript
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import initSqlJs from 'sql.js'
import bcrypt from 'bcryptjs'
import {
  INITIAL_USERS,
  INITIAL_FOLDERS,
  INITIAL_FILES,
  INITIAL_DOWNLOAD_LINKS,
  INITIAL_CHAT_MESSAGES
} from '../src/data/initialData.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const dbDir = path.resolve(__dirname, '..', 'database')
const dbPath = path.join(dbDir, 'cloudbox.sqlite')

let SQL = null
let db = null

export const saveDatabase = () => {
  if (!db) return
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }
  const data = db.export()
  fs.writeFileSync(dbPath, Buffer.from(data))
}

export const queryAll = (sql, params = []) => {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

export const queryOne = (sql, params = []) => {
  const rows = queryAll(sql, params)
  return rows[0] || null
}

export const runStatement = (sql, params = []) => {
  const stmt = db.prepare(sql)
  stmt.run(params)
  stmt.free()
  saveDatabase()
}

const seedInitialData = () => {
  const existingUsers = queryOne('SELECT COUNT(*) AS count FROM users')
  if (existingUsers && existingUsers.count > 0) return

  for (const u of INITIAL_USERS) {
    const hashedPassword = bcrypt.hashSync(u.password, 10)
    db.run(
      `INSERT INTO users (id, name, email, password, role, bio, avatar, plan, storage_limit, is_verified, verification_token, reset_token, is_blocked, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id,
        u.name,
        u.email,
        hashedPassword,
        u.role,
        u.bio || '',
        u.avatar || '',
        u.plan || 'free',
        u.storageLimit,
        u.isVerified ? 1 : 0,
        u.verificationToken || null,
        u.resetToken || null,
        u.isBlocked ? 1 : 0,
        u.createdAt
      ]
    )
  }

  for (const f of INITIAL_FOLDERS) {
    db.run(
      `INSERT INTO folders (id, user_id, name, parent_id, color, is_deleted, deleted_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        f.id,
        f.userId,
        f.name,
        f.parentId || null,
        f.color || '#6366f1',
        f.isDeleted ? 1 : 0,
        f.deletedAt || null,
        f.createdAt
      ]
    )
  }

  for (const fi of INITIAL_FILES) {
    db.run(
      `INSERT INTO files (id, user_id, folder_id, name, size, type, mime_type, url, content, is_deleted, deleted_at, is_restricted, restriction_reason, downloads_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        fi.id,
        fi.userId,
        fi.folderId || null,
        fi.name,
        fi.size || 0,
        fi.type,
        fi.mimeType || 'application/octet-stream',
        fi.url || null,
        fi.content || null,
        fi.isDeleted ? 1 : 0,
        fi.deletedAt || null,
        fi.isRestricted ? 1 : 0,
        fi.restrictionReason || null,
        fi.downloadsCount || 0,
        fi.createdAt
      ]
    )
  }

  for (const l of INITIAL_DOWNLOAD_LINKS) {
    db.run(
      `INSERT INTO download_links (id, user_id, target_type, target_id, title, token, password, include_password_in_url, expires_at, downloads_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        l.id,
        l.userId,
        l.targetType,
        l.targetId,
        l.title,
        l.token,
        l.password || null,
        l.includePasswordInUrl ? 1 : 0,
        l.expiresAt || null,
        l.downloadsCount || 0,
        l.createdAt
      ]
    )
  }

  for (const m of INITIAL_CHAT_MESSAGES) {
    db.run(
      `INSERT INTO chat_messages (id, sender_id, sender_name, sender_avatar, channel_id, text, is_moderated, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        m.id,
        m.senderId,
        m.senderName,
        m.senderAvatar || '',
        m.channelId || 'general',
        m.text,
        m.isModerated ? 1 : 0,
        m.createdAt
      ]
    )
  }

  db.run(
    `INSERT INTO emails (id, to_email, from_email, subject, type, body, token, action_url, is_read, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'welcome-email-1',
      'jessica@ceutec.edu',
      'CloudBox Security <seguridad@cloudbox.com>',
      '¡Cuenta confirmada con éxito en CloudBox!',
      'NOTIFICATION',
      'Hola Jessica, tu cuenta ha sido verificada satisfactoriamente. Ya puedes disfrutar de 50 GB de almacenamiento seguro y compartir archivos mediante enlaces protegidos.',
      null,
      null,
      0,
      '2026-02-15T08:35:00.000Z'
    ]
  )

  db.run(
    `INSERT INTO settings (key, value) VALUES (?, ?)`,
    ['current_user_id', JSON.stringify('user-jessica')]
  )

  db.run(
    `INSERT INTO settings (key, value) VALUES (?, ?)`,
    ['email_service_config', JSON.stringify({ serviceId: '', templateId: '', publicKey: '' })]
  )

  saveDatabase()
}

export const initDatabase = async () => {
  if (db) return db
  SQL = await initSqlJs()

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      bio TEXT,
      avatar TEXT,
      plan TEXT NOT NULL DEFAULT 'free',
      storage_limit INTEGER NOT NULL DEFAULT 5368709120,
      is_verified INTEGER NOT NULL DEFAULT 0,
      verification_token TEXT,
      reset_token TEXT,
      is_blocked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      parent_id TEXT,
      color TEXT DEFAULT '#6366f1',
      is_deleted INTEGER NOT NULL DEFAULT 0,
      deleted_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      folder_id TEXT,
      name TEXT NOT NULL,
      size INTEGER NOT NULL DEFAULT 0,
      type TEXT NOT NULL,
      mime_type TEXT,
      url TEXT,
      content TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      deleted_at TEXT,
      is_restricted INTEGER NOT NULL DEFAULT 0,
      restriction_reason TEXT,
      downloads_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS download_links (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      title TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      password TEXT,
      include_password_in_url INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT,
      downloads_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_avatar TEXT,
      channel_id TEXT NOT NULL DEFAULT 'general',
      text TEXT NOT NULL,
      is_moderated INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emails (
      id TEXT PRIMARY KEY,
      to_email TEXT NOT NULL,
      from_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      type TEXT NOT NULL,
      body TEXT NOT NULL,
      token TEXT,
      action_url TEXT,
      delivery_status TEXT NOT NULL DEFAULT 'sent',
      delivery_note TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      sent_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `)

  const emailCols = queryAll('PRAGMA table_info(emails)').map(c => c.name)
  if (!emailCols.includes('delivery_status')) {
    db.run(`ALTER TABLE emails ADD COLUMN delivery_status TEXT NOT NULL DEFAULT 'sent'`)
  }
  if (!emailCols.includes('delivery_note')) {
    db.run(`ALTER TABLE emails ADD COLUMN delivery_note TEXT`)
  }

  seedInitialData()
  const usersToHash = queryAll('SELECT id, password FROM users')
  let migratedPasswords = false
  for (const row of usersToHash) {
    if (row.password && !String(row.password).startsWith('$2')) {
      const hashed = bcrypt.hashSync(String(row.password), 10)
      db.run('UPDATE users SET password = ? WHERE id = ?', [hashed, row.id])
      migratedPasswords = true
    }
  }
  if (migratedPasswords) {
    saveDatabase()
  }
  runStatement(
    `UPDATE files SET url = ?, size = ? WHERE url LIKE '%commondatastorage.googleapis.com%ForBiggerBlazes.mp4%'`,
    ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', 1128375]
  )
  return db
}
````

## File: server/index.js
````javascript
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import nodemailer from 'nodemailer'
import bcrypt from 'bcryptjs'
import { initDatabase, queryAll, queryOne, runStatement, saveDatabase } from './db.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const loadEnvFile = () => {
  const envPath = path.resolve(__dirname, '..', '.env')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue
    const key = trimmed.slice(0, eqIndex).trim()
    let val = trimmed.slice(eqIndex + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

loadEnvFile()

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const buildEmailHtml = ({ subject, body, token, actionUrl, type, originalRecipient }) => {
  const actionLabel = type === 'PASSWORD_RESET' ? 'Restablecer Contraseña' : 'Confirmar Mi Cuenta'
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;">
      <div style="background:#4f46e5;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0;">
        <h2 style="margin:0;font-size:20px;">CloudBox Security</h2>
        <p style="margin:4px 0 0;font-size:12px;opacity:0.9;">${escapeHtml(subject)}</p>
      </div>
      <div style="background:#ffffff;padding:24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;">
        ${originalRecipient ? `<p style="background:#eef2ff;color:#3730a3;padding:8px 12px;border-radius:8px;font-size:12px;margin-top:0;"><strong>Cuenta de prueba registrada:</strong> ${escapeHtml(originalRecipient)}</p>` : ''}
        <p style="color:#334155;font-size:14px;line-height:1.6;margin-top:0;">${escapeHtml(body)}</p>
        ${token ? `
          <div style="margin:20px 0;padding:16px;background:#eef2ff;border:1px solid #c7d2fe;border-radius:10px;text-align:center;">
            <span style="display:block;font-size:11px;color:#4f46e5;font-weight:bold;text-transform:uppercase;">Código de verificación</span>
            <strong style="font-size:28px;letter-spacing:6px;color:#312e81;font-family:monospace;">${escapeHtml(token)}</strong>
          </div>
        ` : ''}
        ${actionUrl ? `
          <div style="text-align:center;margin:24px 0 12px;">
            <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 24px;border-radius:10px;">
              ${actionLabel}
            </a>
          </div>
          <p style="color:#64748b;font-size:11px;word-break:break-all;">Si el botón no funciona, copia este enlace en tu navegador:<br/>${escapeHtml(actionUrl)}</p>
        ` : ''}
      </div>
    </div>
  `
}

const sendViaGmail = async ({ to, subject, html }) => {
  const gmailUser = (process.env.GMAIL_USER || '').trim()
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim()

  if (!gmailUser || !gmailPass || gmailUser === 'tu_correo@gmail.com' || gmailPass.includes('xxxx')) {
    return {
      ok: false,
      from: gmailUser || 'CloudBox Gmail',
      note: 'Configura GMAIL_USER y GMAIL_APP_PASSWORD en el archivo .env para enviar correos reales vía Gmail.'
    }
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass
      }
    })

    const info = await transporter.sendMail({
      from: `CloudBox Security <${gmailUser}>`,
      to,
      subject,
      html
    })

    return {
      ok: true,
      from: `CloudBox Security <${gmailUser}>`,
      note: `Enviado vía Gmail SMTP (ID: ${info.messageId || 'ok'})`
    }
  } catch (err) {
    return {
      ok: false,
      from: `CloudBox Security <${gmailUser}>`,
      note: err.message || 'Error al enviar el correo con Gmail SMTP.'
    }
  }
}

const dispatchAndStoreEmail = async ({ id, to, subject, type, body, token, actionUrl, sentAt }) => {
  const html = buildEmailHtml({ subject, body, token, actionUrl, type })
  const gmailResult = await sendViaGmail({ to, subject, html })

  const record = {
    id: id || `email_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    to,
    from: gmailResult.from,
    subject,
    type,
    body,
    token: token || null,
    actionUrl: actionUrl || null,
    deliveryStatus: gmailResult.ok ? 'sent' : 'error',
    deliveryNote: gmailResult.note,
    isRead: false,
    sentAt: sentAt || new Date().toISOString()
  }

  runStatement(
    `INSERT INTO emails (id, to_email, from_email, subject, type, body, token, action_url, delivery_status, delivery_note, is_read, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.to,
      record.from,
      record.subject,
      record.type,
      record.body,
      record.token,
      record.actionUrl,
      record.deliveryStatus,
      record.deliveryNote,
      0,
      record.sentAt
    ]
  )

  return record
}

const app = express()
const port = process.env.PORT || 5000

app.use(cors())
app.use(express.json({ limit: '100mb' }))

const mapUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  password: u.password,
  role: u.role,
  bio: u.bio,
  avatar: u.avatar,
  plan: u.plan,
  storageLimit: Number(u.storage_limit),
  isVerified: Boolean(u.is_verified),
  verificationToken: u.verification_token,
  resetToken: u.reset_token,
  isBlocked: Boolean(u.is_blocked),
  createdAt: u.created_at
})

const mapFolder = (f) => ({
  id: f.id,
  userId: f.user_id,
  name: f.name,
  parentId: f.parent_id,
  color: f.color,
  isDeleted: Boolean(f.is_deleted),
  deletedAt: f.deleted_at,
  createdAt: f.created_at
})

const mapFile = (f) => ({
  id: f.id,
  userId: f.user_id,
  folderId: f.folder_id,
  name: f.name,
  size: Number(f.size),
  type: f.type,
  mimeType: f.mime_type,
  url: f.url,
  content: f.content,
  isDeleted: Boolean(f.is_deleted),
  deletedAt: f.deleted_at,
  isRestricted: Boolean(f.is_restricted),
  restrictionReason: f.restriction_reason,
  downloadsCount: Number(f.downloads_count),
  createdAt: f.created_at
})

const mapLink = (l) => ({
  id: l.id,
  userId: l.user_id,
  targetType: l.target_type,
  targetId: l.target_id,
  title: l.title,
  token: l.token,
  password: l.password,
  includePasswordInUrl: Boolean(l.include_password_in_url),
  expiresAt: l.expires_at,
  downloadsCount: Number(l.downloads_count),
  createdAt: l.created_at
})

const mapMessage = (m) => ({
  id: m.id,
  senderId: m.sender_id,
  senderName: m.sender_name,
  senderAvatar: m.sender_avatar,
  channelId: m.channel_id,
  text: m.text,
  isModerated: Boolean(m.is_moderated),
  createdAt: m.created_at
})

const mapEmail = (e) => ({
  id: e.id,
  to: e.to_email,
  from: e.from_email,
  subject: e.subject,
  type: e.type,
  body: e.body,
  token: e.token,
  actionUrl: e.action_url,
  deliveryStatus: e.delivery_status || 'sent',
  deliveryNote: e.delivery_note || null,
  isRead: Boolean(e.is_read),
  sentAt: e.sent_at
})

app.get('/api/health', (req, res) => {
  res.json({ ok: true, storage: 'sqlite' })
})

const sanitizeUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  bio: u.bio,
  avatar: u.avatar,
  plan: u.plan,
  storageLimit: Number(u.storageLimit ?? u.storage_limit),
  isVerified: Boolean(u.isVerified ?? u.is_verified),
  isBlocked: Boolean(u.isBlocked ?? u.is_blocked),
  createdAt: u.createdAt ?? u.created_at
})

app.get('/api/users', (req, res) => {
  const rows = queryAll('SELECT * FROM users')
  res.json(rows.map(u => sanitizeUser(mapUser(u))))
})

app.post('/api/auth/register', async (req, res) => {
  const { id, name, email, password, bio, avatar, origin } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const existing = queryOne('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (existing) {
    return res.status(400).json({ error: 'Ya existe una cuenta registrada con este correo electrónico.' })
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' })
  }

  const hashedPassword = await bcrypt.hash(String(password), 10)
  const verificationToken = Math.floor(100000 + Math.random() * 900000).toString()
  const createdAt = new Date().toISOString()
  const userId = id || `id_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`
  const cleanName = String(name || '').trim()
  const cleanBio = bio ? String(bio).trim() : 'Usuario activo de CloudBox.'
  const cleanAvatar = avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80'

  runStatement(
    `INSERT INTO users (id, name, email, password, role, bio, avatar, plan, storage_limit, is_verified, verification_token, reset_token, is_blocked, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      cleanName,
      normalizedEmail,
      hashedPassword,
      'user',
      cleanBio,
      cleanAvatar,
      'free',
      5368709120,
      0,
      verificationToken,
      null,
      0,
      createdAt
    ]
  )

  const baseUrl = origin || 'http://localhost:3000'
  const emailRecord = await dispatchAndStoreEmail({
    to: normalizedEmail,
    subject: 'Confirma tu cuenta de CloudBox',
    type: 'VERIFICATION',
    body: `Hola ${cleanName}, gracias por registrarte en CloudBox. Tu código de verificación es: ${verificationToken}. También puedes hacer clic en el enlace adjunto para activar tu cuenta y comenzar a subir archivos.`,
    token: verificationToken,
    actionUrl: `${baseUrl}?verify=${verificationToken}&email=${encodeURIComponent(normalizedEmail)}`
  })

  const createdRow = queryOne('SELECT * FROM users WHERE id = ?', [userId])
  res.json({ user: sanitizeUser(mapUser(createdRow)), emailRecord })
})

app.post('/api/auth/verify', (req, res) => {
  const { email, token } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(404).json({ error: 'Usuario no encontrado.' })
  }
  if (!userRow.verification_token || userRow.verification_token !== String(token || '').trim()) {
    return res.status(400).json({ error: 'Código de confirmación inválido o expirado.' })
  }

  runStatement(
    'UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?',
    [userRow.id]
  )
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['current_user_id', JSON.stringify(userRow.id)]
  )

  const updatedRow = queryOne('SELECT * FROM users WHERE id = ?', [userRow.id])
  res.json({ user: sanitizeUser(mapUser(updatedRow)) })
})

app.post('/api/auth/resend-verification', async (req, res) => {
  const { email, origin } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(404).json({ error: 'Usuario no encontrado.' })
  }

  const newToken = Math.floor(100000 + Math.random() * 900000).toString()
  runStatement('UPDATE users SET verification_token = ? WHERE id = ?', [newToken, userRow.id])

  const baseUrl = origin || 'http://localhost:3000'
  const emailRecord = await dispatchAndStoreEmail({
    to: userRow.email,
    subject: 'Nuevo código de confirmación CloudBox',
    type: 'VERIFICATION',
    body: `Hola ${userRow.name}, solicitaste reenviar tu confirmación de cuenta. Tu código es: ${newToken}.`,
    token: newToken,
    actionUrl: `${baseUrl}?verify=${newToken}&email=${encodeURIComponent(userRow.email)}`
  })

  res.json({ emailRecord })
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(401).json({ error: 'Correo electrónico o contraseña incorrectos.' })
  }

  const passwordValid = await bcrypt.compare(String(password || ''), String(userRow.password || ''))
  if (!passwordValid) {
    return res.status(401).json({ error: 'Correo electrónico o contraseña incorrectos.' })
  }

  if (userRow.is_blocked) {
    return res.status(403).json({ error: 'Esta cuenta ha sido bloqueada por el administrador. Contacta a soporte.' })
  }

  if (!userRow.is_verified) {
    return res.status(403).json({
      error: 'Debes confirmar tu cuenta por correo electrónico antes de ingresar.',
      requiresVerification: true,
      email: userRow.email
    })
  }

  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['current_user_id', JSON.stringify(userRow.id)]
  )

  res.json({ user: sanitizeUser(mapUser(userRow)) })
})

app.post('/api/auth/forgot-password', async (req, res) => {
  const { email, origin } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(404).json({ error: 'No existe ningún usuario registrado con ese correo.' })
  }

  const resetToken = Math.floor(100000 + Math.random() * 900000).toString()
  runStatement('UPDATE users SET reset_token = ? WHERE id = ?', [resetToken, userRow.id])

  const baseUrl = origin || 'http://localhost:3000'
  const emailRecord = await dispatchAndStoreEmail({
    to: userRow.email,
    subject: 'Restablecimiento de contraseña CloudBox',
    type: 'PASSWORD_RESET',
    body: `Hola ${userRow.name}, recibimos una solicitud para restablecer tu contraseña. Tu código de seguridad es: ${resetToken}. Haz clic en el enlace de restablecimiento para ingresar tu nueva contraseña.`,
    token: resetToken,
    actionUrl: `${baseUrl}?reset=${resetToken}&email=${encodeURIComponent(userRow.email)}`
  })

  res.json({ emailRecord })
})

app.post('/api/auth/reset-password', async (req, res) => {
  const { email, token, newPassword } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(404).json({ error: 'Usuario no encontrado.' })
  }
  if (!userRow.reset_token || userRow.reset_token !== String(token || '').trim()) {
    return res.status(400).json({ error: 'Código de restablecimiento inválido o expirado.' })
  }
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener mínimo 6 caracteres.' })
  }

  const hashedPassword = await bcrypt.hash(String(newPassword), 10)
  runStatement('UPDATE users SET password = ?, reset_token = NULL WHERE id = ?', [hashedPassword, userRow.id])

  res.json({ ok: true })
})

app.patch('/api/users/:id', async (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM users WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' })

  const nextPassword = req.body.password
    ? await bcrypt.hash(String(req.body.password), 10)
    : existing.password

  const mapped = { ...mapUser(existing), ...req.body, password: nextPassword }
  runStatement(
    `UPDATE users SET name = ?, email = ?, password = ?, role = ?, bio = ?, avatar = ?, plan = ?, storage_limit = ?, is_verified = ?, verification_token = ?, reset_token = ?, is_blocked = ? WHERE id = ?`,
    [
      mapped.name,
      mapped.email,
      mapped.password,
      mapped.role,
      mapped.bio || '',
      mapped.avatar || '',
      mapped.plan,
      mapped.storageLimit,
      mapped.isVerified ? 1 : 0,
      mapped.verificationToken || null,
      mapped.resetToken || null,
      mapped.isBlocked ? 1 : 0,
      id
    ]
  )
  res.json(sanitizeUser(mapped))
})

app.get('/api/session', (req, res) => {
  const row = queryOne('SELECT value FROM settings WHERE key = ?', ['current_user_id'])
  const userId = row ? JSON.parse(row.value) : null
  res.json({ currentUserId: userId })
})

app.put('/api/session', (req, res) => {
  const { currentUserId } = req.body
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['current_user_id', JSON.stringify(currentUserId || null)]
  )
  res.json({ currentUserId: currentUserId || null })
})

app.get('/api/folders', (req, res) => {
  const rows = queryAll('SELECT * FROM folders ORDER BY created_at DESC')
  res.json(rows.map(mapFolder))
})

app.post('/api/folders', (req, res) => {
  const f = req.body
  runStatement(
    `INSERT INTO folders (id, user_id, name, parent_id, color, is_deleted, deleted_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      f.id,
      f.userId,
      f.name,
      f.parentId || null,
      f.color || '#6366f1',
      f.isDeleted ? 1 : 0,
      f.deletedAt || null,
      f.createdAt
    ]
  )
  res.json(f)
})

app.patch('/api/folders/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM folders WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Carpeta no encontrada' })

  const mapped = { ...mapFolder(existing), ...req.body }
  runStatement(
    `UPDATE folders SET name = ?, parent_id = ?, color = ?, is_deleted = ?, deleted_at = ? WHERE id = ?`,
    [
      mapped.name,
      mapped.parentId || null,
      mapped.color || '#6366f1',
      mapped.isDeleted ? 1 : 0,
      mapped.deletedAt || null,
      id
    ]
  )
  res.json(mapped)
})

app.delete('/api/folders/:id', (req, res) => {
  runStatement('DELETE FROM folders WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.get('/api/files', (req, res) => {
  const rows = queryAll('SELECT * FROM files ORDER BY created_at DESC')
  res.json(rows.map(mapFile))
})

app.post('/api/files', (req, res) => {
  const f = req.body
  runStatement(
    `INSERT INTO files (id, user_id, folder_id, name, size, type, mime_type, url, content, is_deleted, deleted_at, is_restricted, restriction_reason, downloads_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      f.id,
      f.userId,
      f.folderId || null,
      f.name,
      f.size || 0,
      f.type,
      f.mimeType || 'application/octet-stream',
      f.url || null,
      f.content || null,
      f.isDeleted ? 1 : 0,
      f.deletedAt || null,
      f.isRestricted ? 1 : 0,
      f.restrictionReason || null,
      f.downloadsCount || 0,
      f.createdAt
    ]
  )
  res.json(f)
})

app.patch('/api/files/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM files WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Archivo no encontrado' })

  const mapped = { ...mapFile(existing), ...req.body }
  runStatement(
    `UPDATE files SET folder_id = ?, name = ?, is_deleted = ?, deleted_at = ?, is_restricted = ?, restriction_reason = ?, downloads_count = ? WHERE id = ?`,
    [
      mapped.folderId || null,
      mapped.name,
      mapped.isDeleted ? 1 : 0,
      mapped.deletedAt || null,
      mapped.isRestricted ? 1 : 0,
      mapped.restrictionReason || null,
      mapped.downloadsCount || 0,
      id
    ]
  )
  res.json(mapped)
})

app.delete('/api/files/:id', (req, res) => {
  runStatement('DELETE FROM files WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.get('/api/download-links', (req, res) => {
  const rows = queryAll('SELECT * FROM download_links ORDER BY created_at DESC')
  res.json(rows.map(mapLink))
})

app.post('/api/download-links', (req, res) => {
  const l = req.body
  runStatement(
    `INSERT INTO download_links (id, user_id, target_type, target_id, title, token, password, include_password_in_url, expires_at, downloads_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      l.id,
      l.userId,
      l.targetType,
      l.targetId,
      l.title,
      l.token,
      l.password || null,
      l.includePasswordInUrl ? 1 : 0,
      l.expiresAt || null,
      l.downloadsCount || 0,
      l.createdAt
    ]
  )
  res.json(l)
})

app.patch('/api/download-links/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM download_links WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Enlace no encontrado' })

  const mapped = { ...mapLink(existing), ...req.body }
  runStatement(
    `UPDATE download_links SET downloads_count = ? WHERE id = ?`,
    [mapped.downloadsCount || 0, id]
  )
  res.json(mapped)
})

app.delete('/api/download-links/:id', (req, res) => {
  runStatement('DELETE FROM download_links WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.delete('/api/download-links/by-target/:targetId', (req, res) => {
  runStatement('DELETE FROM download_links WHERE target_id = ?', [req.params.targetId])
  res.json({ deleted: true })
})

app.get('/api/chat-messages', (req, res) => {
  const rows = queryAll('SELECT * FROM chat_messages ORDER BY created_at ASC')
  res.json(rows.map(mapMessage))
})

app.post('/api/chat-messages', (req, res) => {
  const m = req.body
  runStatement(
    `INSERT INTO chat_messages (id, sender_id, sender_name, sender_avatar, channel_id, text, is_moderated, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      m.id,
      m.senderId,
      m.senderName,
      m.senderAvatar || '',
      m.channelId || 'general',
      m.text,
      m.isModerated ? 1 : 0,
      m.createdAt
    ]
  )
  res.json(m)
})

app.patch('/api/chat-messages/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM chat_messages WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Mensaje no encontrado' })

  const mapped = { ...mapMessage(existing), ...req.body }
  runStatement(
    `UPDATE chat_messages SET is_moderated = ?, text = ? WHERE id = ?`,
    [mapped.isModerated ? 1 : 0, mapped.text, id]
  )
  res.json(mapped)
})

app.delete('/api/chat-messages/:id', (req, res) => {
  runStatement('DELETE FROM chat_messages WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.get('/api/emails', (req, res) => {
  const rows = queryAll('SELECT * FROM emails ORDER BY sent_at DESC')
  res.json(rows.map(mapEmail))
})

app.post('/api/send-email', async (req, res) => {
  const record = await dispatchAndStoreEmail(req.body)
  res.json(record)
})

app.post('/api/emails', (req, res) => {
  const e = req.body
  runStatement(
    `INSERT INTO emails (id, to_email, from_email, subject, type, body, token, action_url, delivery_status, delivery_note, is_read, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      e.id,
      e.to,
      e.from,
      e.subject,
      e.type,
      e.body,
      e.token || null,
      e.actionUrl || null,
      e.deliveryStatus || 'sent',
      e.deliveryNote || null,
      e.isRead ? 1 : 0,
      e.sentAt
    ]
  )
  res.json(e)
})

app.patch('/api/emails/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM emails WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Correo no encontrado' })

  const mapped = { ...mapEmail(existing), ...req.body }
  runStatement('UPDATE emails SET is_read = ? WHERE id = ?', [mapped.isRead ? 1 : 0, id])
  res.json(mapped)
})

app.delete('/api/emails/:id', (req, res) => {
  runStatement('DELETE FROM emails WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.delete('/api/emails', (req, res) => {
  runStatement('DELETE FROM emails')
  saveDatabase()
  res.json({ cleared: true })
})

app.get('/api/email-config', (req, res) => {
  const row = queryOne('SELECT value FROM settings WHERE key = ?', ['email_service_config'])
  res.json(row ? JSON.parse(row.value) : { serviceId: '', templateId: '', publicKey: '' })
})

app.put('/api/email-config', (req, res) => {
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['email_service_config', JSON.stringify(req.body)]
  )
  res.json(req.body)
})

app.get('/api/proxy-download', async (req, res) => {
  const { url, filename } = req.query
  if (!url || typeof url !== 'string' || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return res.status(400).json({ error: 'URL inválida para descarga' })
  }

  try {
    const upstream = await fetch(url)
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: `El origen devolvió estado ${upstream.status}` })
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream'
    const safeName = String(filename || 'archivo').replace(/["\r\n]/g, '')
    const arrayBuffer = await upstream.arrayBuffer()

    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`)
    res.send(Buffer.from(arrayBuffer))
  } catch (error) {
    res.status(502).json({ error: 'No se pudo descargar el archivo desde el origen remoto.' })
  }
})

initDatabase().then(() => {
  app.listen(port, () => {
    console.log(`CloudBox SQLite API corriendo en http://localhost:${port}`)
  })
})
````

## File: src/context/EmailContext.jsx
````javascript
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

  const addEmailRecord = (emailRecord) => {
    if (!emailRecord) return
    setEmails(prev => [emailRecord, ...prev.filter(e => e.id !== emailRecord.id)])
    setLastNotification(emailRecord)
    if (notifyTimerRef.current) clearTimeout(notifyTimerRef.current)
    notifyTimerRef.current = setTimeout(() => {
      setLastNotification(null)
    }, 10000)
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
````

## File: src/App.jsx
````javascript
import React, { useState, useEffect } from 'react'
import { EmailProvider, useEmail } from './context/EmailContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { FileProvider, useFiles } from './context/FileContext'
import { ChatProvider } from './context/ChatContext'
import { Navbar } from './components/layout/Navbar'
import { Sidebar } from './components/layout/Sidebar'
import { EmailNotificationDrawer, EmailToast } from './components/layout/EmailNotificationDrawer'
import { FileList } from './components/files/FileList'
import { TrashView } from './components/trash/TrashView'
import { StatsDashboard } from './components/stats/StatsDashboard'
import { AdminDashboard } from './components/admin/AdminDashboard'
import { ChatDrawer } from './components/chat/ChatDrawer'
import { LoginModal } from './components/auth/LoginModal'
import { RegisterModal } from './components/auth/RegisterModal'
import { VerifyModal } from './components/auth/VerifyModal'
import { ForgotPasswordModal } from './components/auth/ForgotPasswordModal'
import { ResetPasswordModal } from './components/auth/ResetPasswordModal'
import { ProfileModal } from './components/auth/ProfileModal'
import { FileUploadModal } from './components/files/FileUploadModal'
import { CreateFolderModal } from './components/folders/CreateFolderModal'
import { FilePreviewModal } from './components/files/FilePreviewModal'
import { FileDetailsModal } from './components/files/FileDetailsModal'
import { MoveCopyModal } from './components/files/MoveCopyModal'
import { ShareLinksModal } from './components/shares/ShareLinksModal'
import { UpgradeModal } from './components/plans/UpgradeModal'
import { PaymentModal } from './components/plans/PaymentModal'
import { PublicShareView } from './components/shares/PublicShareView'
import { STORAGE_PLANS } from './data/initialData'

const AppContent = () => {
  const { currentUser, users, verifyAccount, isLoadingAuth } = useAuth()
  const {
    files,
    folders,
    downloadLinks,
    isLoadingFiles,
    recordDownload,
    previewFile,
    setPreviewFile,
    detailsFile,
    setDetailsFile,
    isUploadModalOpen,
    setIsUploadModalOpen,
    isCreateFolderModalOpen,
    setIsCreateFolderModalOpen
  } = useFiles()

  const [activeView, setActiveView] = useState('files')
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [isVerifyOpen, setIsVerifyOpen] = useState(false)
  const [verifyEmailTarget, setVerifyEmailTarget] = useState('')
  const [verifyTokenTarget, setVerifyTokenTarget] = useState('')
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false)
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false)
  const [resetEmailTarget, setResetEmailTarget] = useState('')
  const [resetTokenTarget, setResetTokenTarget] = useState('')
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false)
  const [planToPay, setPlanToPay] = useState(null)
  const [folderToEdit, setFolderToEdit] = useState(null)
  const [shareTarget, setShareTarget] = useState(null)
  const [moveCopyTarget, setMoveCopyTarget] = useState(null)

  const [publicShareToken, setPublicShareToken] = useState(null)
  const [publicSharePwd, setPublicSharePwd] = useState(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const share = params.get('share')
    const pwd = params.get('pwd')
    const verify = params.get('verify')
    const reset = params.get('reset')
    const email = params.get('email')

    if (share) {
      setPublicShareToken(share)
      setPublicSharePwd(pwd || '')
    }

    if (verify && email) {
      setVerifyEmailTarget(email)
      setVerifyTokenTarget(verify)
      setIsVerifyOpen(true)
    }

    if (reset && email) {
      setResetEmailTarget(email)
      setResetTokenTarget(reset)
      setIsResetPasswordOpen(true)
    }
  }, [])

  if (isLoadingAuth || isLoadingFiles) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        <p className="text-xs font-semibold">Cargando datos desde SQLite...</p>
      </div>
    )
  }

  if (publicShareToken) {
    return (
      <PublicShareView
        token={publicShareToken}
        urlPassword={publicSharePwd}
        downloadLinks={downloadLinks}
        files={files}
        folders={folders}
        users={users}
        onRecordDownload={recordDownload}
        onClose={() => {
          setPublicShareToken(null)
          window.history.pushState({}, '', window.location.pathname)
        }}
      />
    )
  }

  const handleOpenVerifyModal = (email, token = '') => {
    setVerifyEmailTarget(email)
    setVerifyTokenTarget(token)
    setIsVerifyOpen(true)
  }

  const handleOpenResetPasswordModal = (email, token = '') => {
    setResetEmailTarget(email)
    setResetTokenTarget(token)
    setIsResetPasswordOpen(true)
  }

  const handleConfirmTokenFromEmail = async (email, token) => {
    try {
      await verifyAccount(email, token)
      setIsVerifyOpen(false)
      if (window.location.search.includes('verify=')) {
        window.history.replaceState({}, '', window.location.pathname)
      }
      alert(`¡Cuenta (${email}) confirmada exitosamente! Ya puedes utilizar la plataforma.`)
    } catch (e) {
      handleOpenVerifyModal(email, token)
    }
  }

  const handleResetTokenFromEmail = (email, token) => {
    handleOpenResetPasswordModal(email, token)
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenRegister={() => setIsRegisterOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenUpgrade={() => setIsUpgradeOpen(true)}
        activeView={activeView}
        setActiveView={setActiveView}
      />

      <div className="flex-1 flex overflow-hidden">
        {currentUser && (
          <Sidebar
            activeView={activeView}
            setActiveView={setActiveView}
            onOpenUpgrade={() => setIsUpgradeOpen(true)}
          />
        )}

        <main className="flex-1 p-4 sm:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {!currentUser ? (
            <div className="max-w-2xl mx-auto text-center py-16 space-y-6">
              <div className="w-20 h-20 bg-indigo-600 text-white rounded-3xl mx-auto flex items-center justify-center shadow-xl shadow-indigo-200">
                <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z" />
                </svg>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Almacenamiento en la Nube Inteligente y Seguro
              </h1>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                Gestiona tus archivos personales, organízalos en carpetas jerárquicas, visualízalos en tiempo real, genera enlaces de descarga protegidos con contraseña y comunícate mediante el chat integrado.
              </p>

              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  onClick={() => setIsRegisterOpen(true)}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm shadow-lg shadow-indigo-200 transition-all hover:scale-105"
                >
                  Crear Cuenta Gratis
                </button>
                <button
                  onClick={() => setIsLoginOpen(true)}
                  className="px-6 py-3 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-2xl font-bold text-sm shadow-sm transition-all"
                >
                  Iniciar Sesión
                </button>
              </div>

              <div className="pt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-xs text-indigo-600 uppercase mb-1">Previsualización</h3>
                  <p className="text-xs text-slate-500">Imágenes directas, reproducción de audio y video, y lectura de documentos PDF sin descargar.</p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-xs text-indigo-600 uppercase mb-1">Enlaces Múltiples</h3>
                  <p className="text-xs text-slate-500">Múltiples enlaces simultáneos con claves de acceso independientes y fechas de expiración.</p>
                </div>
                <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-xs text-indigo-600 uppercase mb-1">Panel Administrador</h3>
                  <p className="text-xs text-slate-500">Control total, moderación de archivos, bloqueo de cuentas y auditoría de mensajes de chat.</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeView === 'files' && (
                <FileList
                  onNewFolder={() => {
                    setFolderToEdit(null)
                    setIsCreateFolderModalOpen(true)
                  }}
                  onUpload={() => setIsUploadModalOpen(true)}
                  onEditFolder={(folder) => {
                    setFolderToEdit(folder)
                    setIsCreateFolderModalOpen(true)
                  }}
                  onShareTarget={(target) => setShareTarget(target)}
                  onMoveCopy={(file, mode) => setMoveCopyTarget({ file, mode })}
                  onPreviewFile={(file) => setPreviewFile(file)}
                  onDetailsFile={(file) => setDetailsFile(file)}
                />
              )}

              {activeView === 'trash' && <TrashView />}

              {activeView === 'stats' && (
                <StatsDashboard onOpenUpgrade={() => setIsUpgradeOpen(true)} />
              )}

              {activeView === 'plans' && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-xl font-bold text-slate-800">Planes de Almacenamiento Ampliables</h1>
                    <p className="text-xs text-slate-500">Elige el plan que mejor se adapte a tus necesidades con pago simulado inmediato</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {STORAGE_PLANS.map(plan => {
                      const isCurrent = currentUser.plan === plan.id
                      return (
                        <div
                          key={plan.id}
                          className={`bg-white rounded-3xl p-6 border-2 transition-all flex flex-col justify-between ${plan.popular ? 'border-indigo-600 shadow-lg' : isCurrent ? 'border-emerald-500' : 'border-slate-200'
                            }`}
                        >
                          <div>
                            <span className="text-xs uppercase font-bold text-slate-400 block">{plan.name}</span>
                            <div className="flex items-baseline gap-1 my-3">
                              <span className="text-3xl font-black text-slate-900">${plan.price}</span>
                              <span className="text-xs text-slate-400">/ mes</span>
                            </div>
                            <span className="inline-block mb-4 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-bold font-mono">
                              {plan.sizeText} Almacenamiento
                            </span>
                            <ul className="space-y-2 text-xs text-slate-600 mb-6">
                              {plan.features.map((f, i) => (
                                <li key={i} className="flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <button
                            disabled={isCurrent}
                            onClick={() => setPlanToPay(plan)}
                            className={`w-full py-2.5 rounded-xl font-bold text-xs transition-colors ${isCurrent
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md'
                              }`}
                          >
                            {isCurrent ? 'Plan Actual' : `Elegir ${plan.name}`}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {activeView === 'admin' && currentUser.role === 'admin' && (
                <AdminDashboard onPreviewFile={(file) => setPreviewFile(file)} />
              )}
            </>
          )}
        </main>
      </div>

      <ChatDrawer />

      <EmailToast />

      <EmailNotificationDrawer
        onConfirmToken={handleConfirmTokenFromEmail}
        onResetToken={handleResetTokenFromEmail}
      />

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onOpenRegister={() => setIsRegisterOpen(true)}
        onOpenForgotPassword={() => setIsForgotPasswordOpen(true)}
        onOpenVerify={(email) => handleOpenVerifyModal(email)}
      />

      <RegisterModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenVerify={(email) => handleOpenVerifyModal(email)}
      />

      <VerifyModal
        isOpen={isVerifyOpen}
        onClose={() => setIsVerifyOpen(false)}
        targetEmail={verifyEmailTarget}
        defaultToken={verifyTokenTarget}
      />

      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenResetPassword={(email, token) => handleOpenResetPasswordModal(email, token)}
      />

      <ResetPasswordModal
        isOpen={isResetPasswordOpen}
        onClose={() => setIsResetPasswordOpen(false)}
        targetEmail={resetEmailTarget}
        defaultToken={resetTokenTarget}
        onOpenLogin={() => setIsLoginOpen(true)}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />

      <FileUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />

      <CreateFolderModal
        isOpen={isCreateFolderModalOpen}
        onClose={() => {
          setIsCreateFolderModalOpen(false)
          setFolderToEdit(null)
        }}
        folderToEdit={folderToEdit}
      />

      <FilePreviewModal
        file={previewFile}
        isOpen={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        onShare={(file) => setShareTarget({ type: 'file', item: file })}
      />

      <FileDetailsModal
        file={detailsFile}
        isOpen={Boolean(detailsFile)}
        onClose={() => setDetailsFile(null)}
      />

      <MoveCopyModal
        file={moveCopyTarget?.file}
        mode={moveCopyTarget?.mode}
        isOpen={Boolean(moveCopyTarget)}
        onClose={() => setMoveCopyTarget(null)}
      />

      <ShareLinksModal
        target={shareTarget}
        isOpen={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
      />

      <UpgradeModal
        isOpen={isUpgradeOpen}
        onClose={() => setIsUpgradeOpen(false)}
        onSelectPlanToPay={(plan) => setPlanToPay(plan)}
      />

      <PaymentModal
        plan={planToPay}
        isOpen={Boolean(planToPay)}
        onClose={() => setPlanToPay(null)}
      />
    </div>
  )
}

export default function App() {
  return (
    <EmailProvider>
      <AuthProvider>
        <FileProvider>
          <ChatProvider>
            <AppContent />
          </ChatProvider>
        </FileProvider>
      </AuthProvider>
    </EmailProvider>
  )
}
````

## File: .gitignore
````
node_modules
dist
dist-ssr
*.local
.env
.vscode
.idea
````
