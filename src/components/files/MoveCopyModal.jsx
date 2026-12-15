import React, { useState, useEffect } from 'react'
import { X, Folder, FolderInput, Copy, AlertCircle, Check } from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'
import { formatBytes } from '../../utils/helpers'

export const MoveCopyModal = ({ file, mode = 'move', isOpen, onClose }) => {
  const { currentUser } = useAuth()
  const { folders, moveFile, duplicateFile, getUserStorageUsed } = useFiles()

  const [selectedFolderId, setSelectedFolderId] = useState(file?.folderId || null)
  const [operationMode, setOperationMode] = useState(mode)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    if (isOpen && file) {
      setSelectedFolderId(file.folderId || null)
      setOperationMode(mode || 'move')
      setError('')
      setSuccess('')
    }
  }, [isOpen, file?.id, file?.folderId, mode])

  if (!isOpen || !file || !currentUser) return null

  const userFolders = folders.filter(f => f.userId === currentUser.id && !f.isDeleted)
  const usedBytes = getUserStorageUsed(currentUser.id)
  const copyBlocked = usedBytes + file.size > currentUser.storageLimit

  const handleAction = async () => {
    setError('')
    setIsProcessing(true)
    try {
      if (operationMode === 'move') {
        if (selectedFolderId === file.folderId) {
          setError('El archivo ya se encuentra en esta carpeta.')
          return
        }
        await moveFile(file.id, selectedFolderId)
        setSuccess('¡Archivo movido con éxito!')
      } else {
        await duplicateFile(file.id, selectedFolderId, currentUser.id, currentUser.storageLimit)
        setSuccess('¡Copia creada con éxito (espacio adicional asignado)!')
      }

      window.setTimeout(() => {
        setSuccess('')
        onClose()
      }, 1000)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsProcessing(false)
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
              type="button"
              disabled={copyBlocked}
              onClick={() => setOperationMode('copy')}
              title={copyBlocked ? 'Libera espacio antes de duplicar archivos.' : ''}
              className={`flex-1 py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                copyBlocked
                  ? 'cursor-not-allowed text-slate-300'
                  : operationMode === 'copy' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicar (+{formatBytes(file.size)})</span>
            </button>
          </div>

          {copyBlocked && (
            <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              No hay espacio disponible para esta copia. Tu uso actual es {formatBytes(usedBytes)} de {formatBytes(currentUser.storageLimit)}.
              Puedes mover, consultar y descargar archivos existentes, o liberar espacio para volver a duplicar.
            </p>
          )}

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
              disabled={isProcessing}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAction}
              disabled={isProcessing || (operationMode === 'copy' && copyBlocked)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold text-xs rounded-xl shadow-sm"
            >
              {isProcessing ? 'Procesando...' : operationMode === 'move' ? 'Confirmar Movimiento' : 'Crear Duplicado'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}