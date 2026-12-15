import React, { useState } from 'react'
import {
  FolderPlus,
  UploadCloud,
  Folder as FolderIcon,
  FileQuestion,
  FileText,
  Search,
  Sparkles,
  ShieldAlert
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
  onManageFolder,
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
    setSearchQuery,
    fileTypeFilter,
    setFileTypeFilter,
    viewMode,
    getUserStorageUsed,
    getRestrictedAncestor
  } = useFiles()

  const hasActiveFilter = Boolean(searchQuery.trim() || fileTypeFilter !== 'all')
  const restrictedCurrentFolder = currentFolderId ? getRestrictedAncestor(currentFolderId) : null

  const [isDragOverArea, setIsDragOverArea] = useState(false)

  if (!currentUser) return null

  const userFolders = folders.filter(f => f.userId === currentUser.id && !f.isDeleted)
  const userFiles = files.filter(f => f.userId === currentUser.id && !f.isDeleted)
  const isOverQuota = getUserStorageUsed(currentUser.id) > currentUser.storageLimit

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
      <Breadcrumbs
        onNewFolder={onNewFolder}
        onUpload={onUpload}
        isUploadDisabled={isOverQuota}
      />

      {restrictedCurrentFolder && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Carpeta restringida por moderación: {restrictedCurrentFolder.name}</p>
            <p className="text-[11px] text-rose-700 mt-0.5">
              Motivo: {restrictedCurrentFolder.restrictionReason || 'Contenido sujeto a moderación.'}. Las descargas directas y compartición pública de su contenido están bloqueadas.
            </p>
          </div>
        </div>
      )}

      {hasActiveFilter && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-indigo-50/70 border border-indigo-200/80 rounded-xl px-4 py-2.5 text-xs text-slate-700">
          <span>
            Filtro activo:{' '}
            {searchQuery.trim() ? <strong className="text-indigo-800">"{searchQuery.trim()}"</strong> : null}
            {searchQuery.trim() && fileTypeFilter !== 'all' ? ' · ' : null}
            {fileTypeFilter !== 'all' ? <strong className="text-indigo-800 uppercase">{fileTypeFilter}</strong> : null}
            {' '}({currentSubfolders.length + currentFiles.length} resultado(s))
          </span>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setFileTypeFilter('all')
            }}
            className="font-semibold text-indigo-700 hover:underline"
          >
            Restablecer filtros
          </button>
        </div>
      )}

      {isEmpty ? (
        <div className="bg-white rounded-2xl p-10 sm:p-12 text-center border border-slate-200 max-w-lg mx-auto my-8 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center mx-auto mb-4">
            {hasActiveFilter ? <Search className="w-7 h-7" /> : <FolderIcon className="w-7 h-7" />}
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {hasActiveFilter ? 'Sin coincidencias encontradas' : 'Esta carpeta está vacía'}
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-xs mx-auto mb-6 leading-relaxed">
            {hasActiveFilter
              ? 'No hay archivos o carpetas que coincidan con tu búsqueda o filtro actual.'
              : 'Comienza subiendo archivos o creando subcarpetas para organizar tus documentos.'}
          </p>
          {hasActiveFilter ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setFileTypeFilter('all')
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-colors"
            >
              Ver todos los archivos
            </button>
          ) : (
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={onNewFolder}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <FolderPlus className="w-4 h-4 text-slate-500" />
                <span>Nueva Carpeta</span>
              </button>
              <button
                onClick={onUpload}
                disabled={isOverQuota}
                title={isOverQuota ? 'Libera espacio antes de subir nuevos archivos.' : 'Subir archivo'}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Subir Archivo</span>
              </button>
            </div>
          )}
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
                    onManage={() => onManageFolder(folder)}
                    onShare={() => onShareTarget({ type: 'folder', item: folder, initialTab: 'manage' })}
                    onTraceability={() => onShareTarget({ type: 'folder', item: folder, initialTab: 'traceability' })}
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
                      onShare={() => onShareTarget({ type: 'file', item: file, initialTab: 'manage' })}
                      onTraceability={() => onShareTarget({ type: 'file', item: file, initialTab: 'traceability' })}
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
                      onShare={() => onShareTarget({ type: 'file', item: file, initialTab: 'manage' })}
                      onTraceability={() => onShareTarget({ type: 'file', item: file, initialTab: 'traceability' })}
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