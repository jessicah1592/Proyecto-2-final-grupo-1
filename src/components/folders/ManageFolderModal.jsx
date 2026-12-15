import React, { useState, useEffect } from 'react'
import {
  X,
  Folder,
  FilePlus,
  MinusCircle,
  Trash2,
  Edit2,
  Check,
  Search,
  UploadCloud,
  FileText
} from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'
import { formatBytes } from '../../utils/helpers'

export const ManageFolderModal = ({ folder, isOpen, onClose }) => {
  const { currentUser } = useAuth()
  const {
    files,
    folders,
    renameFolder,
    moveFile,
    deleteFile,
    setCurrentFolderId,
    setIsUploadModalOpen
  } = useFiles()

  const [nameInput, setNameInput] = useState('')
  const [nameError, setNameError] = useState('')
  const [nameSaved, setNameSaved] = useState(false)
  const [searchOutside, setSearchOutside] = useState('')

  useEffect(() => {
    if (folder) {
      setNameInput(folder.name)
      setNameError('')
      setNameSaved(false)
      setSearchOutside('')
    }
  }, [folder?.id, folder?.name, isOpen])

  if (!isOpen || !folder || !currentUser) return null

  const activeUserFiles = files.filter(f => f.userId === currentUser.id && !f.isDeleted)
  const filesInside = activeUserFiles.filter(f => f.folderId === folder.id)
  const filesOutside = activeUserFiles
    .filter(f => f.folderId !== folder.id)
    .filter(f => !searchOutside.trim() || f.name.toLowerCase().includes(searchOutside.toLowerCase()))

  const folderNameOf = (folderId) => {
    if (!folderId) return 'Raíz (Mis Archivos)'
    return folders.find(f => f.id === folderId)?.name || 'Carpeta'
  }

  const handleRenameSubmit = async (e) => {
    e.preventDefault()
    setNameError('')
    setNameSaved(false)
    if (!nameInput.trim()) {
      setNameError('El nombre de la carpeta es obligatorio.')
      return
    }
    try {
      await renameFolder(folder.id, nameInput.trim())
      setNameSaved(true)
    } catch (err) {
      setNameError(err.message || 'No se pudo actualizar el nombre.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${folder.color || '#1e3a5f'}18`, color: folder.color || '#1e3a5f' }}
            >
              <Folder className="w-5 h-5 fill-current" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                Gestionar carpeta: {folder.name}
              </h2>
              <p className="text-xs text-slate-500">
                Renombra la carpeta o añade y quita archivos de forma independiente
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

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          <form onSubmit={handleRenameSubmit} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Edit2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Nombre de la carpeta</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value)
                  setNameSaved(false)
                }}
                className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Guardar nombre</span>
              </button>
            </div>
            {nameError && <p className="text-xs text-rose-600 font-medium">{nameError}</p>}
            {nameSaved && <p className="text-xs text-emerald-600 font-semibold">Nombre actualizado correctamente.</p>}
          </form>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Archivos dentro de la carpeta ({filesInside.length})
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCurrentFolderId(folder.id)
                  onClose()
                  setIsUploadModalOpen(true)
                }}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Subir aquí</span>
              </button>
            </div>

            {filesInside.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                Esta carpeta aún no contiene archivos. Puedes añadir archivos existentes abajo o subir nuevos.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                {filesInside.map(file => (
                  <div key={file.id} className="p-3 flex items-center justify-between gap-3 bg-white hover:bg-slate-50">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">{file.name}</p>
                        <p className="text-[11px] text-slate-400">{formatBytes(file.size)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveFile(file.id, null).catch(err => alert(err.message || 'No se pudo quitar el archivo.'))}
                        title="Quitar de esta carpeta y mover a Raíz"
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1"
                      >
                        <MinusCircle className="w-3.5 h-3.5" />
                        <span>Quitar a Raíz</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`¿Enviar "${file.name}" a la papelera?`)) {
                            deleteFile(file.id)
                          }
                        }}
                        title="Enviar archivo a la papelera"
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Añadir archivos existentes ({filesOutside.length})
              </h3>
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchOutside}
                  onChange={e => setSearchOutside(e.target.value)}
                  placeholder="Filtrar archivos..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {filesOutside.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No hay otros archivos disponibles para mover a esta carpeta.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                {filesOutside.map(file => (
                  <div key={file.id} className="p-3 flex items-center justify-between gap-3 bg-white hover:bg-slate-50">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">{file.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {formatBytes(file.size)} · Ubicación: {folderNameOf(file.folderId)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => moveFile(file.id, folder.id).catch(err => alert(err.message || 'No se pudo añadir el archivo.'))}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <FilePlus className="w-3.5 h-3.5" />
                      <span>Añadir</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
