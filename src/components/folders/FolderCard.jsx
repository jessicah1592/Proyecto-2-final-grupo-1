import React, { useState } from 'react'
import { Folder, MoreVertical, Share2, Trash2, Edit2, FolderOpen, Link2, ShieldAlert, FolderCog, Clock } from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { formatDate } from '../../utils/helpers'

export const FolderCard = ({ folder, onOpen, onEdit, onManage, onShare, onTraceability }) => {
  const { files, folders, deleteFolder, downloadLinks, getRestrictedAncestor } = useFiles()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const filesCount = files.filter(f => f.folderId === folder.id && !f.isDeleted).length
  const subfoldersCount = folders.filter(f => f.parentId === folder.id && !f.isDeleted).length
  const restrictedAncestor = getRestrictedAncestor(folder.id)
  const isRestricted = Boolean(folder.isRestricted || restrictedAncestor)
  const restrictionReason = folder.restrictionReason || restrictedAncestor?.restrictionReason || 'Contenido sujeto a moderación.'

  const activeLinksCount = downloadLinks.filter(l => l.targetType === 'folder' && l.targetId === folder.id && !l.isRevoked).length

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
            <p className="text-xs text-slate-500 mt-0.5">
              {filesCount} {filesCount === 1 ? 'archivo' : 'archivos'}
              {subfoldersCount > 0 ? ` · ${subfoldersCount} ${subfoldersCount === 1 ? 'carpeta' : 'carpetas'}` : ''}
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
                  if (onTraceability) {
                    onTraceability()
                  } else {
                    onShare()
                  }
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
              >
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>Trazabilidad</span>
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

              {onManage && (
                <button
                  onClick={() => {
                    setIsMenuOpen(false)
                    onManage()
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 text-left font-medium"
                >
                  <FolderCog className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Gestionar archivos</span>
                </button>
              )}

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

      {isRestricted && (
        <div className="mt-3 space-y-0.5">
          <div className="inline-flex items-center gap-1 text-[10px] bg-rose-100 text-rose-700 font-bold px-1.5 py-0.5 rounded">
            <ShieldAlert className="w-3 h-3" />
            <span>Restringida por moderación</span>
          </div>
          <p className="text-[10px] text-rose-600 line-clamp-1" title={restrictionReason}>
            Motivo: {restrictionReason}
          </p>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>Creada: {formatDate(folder.createdAt)}</span>
        {activeLinksCount > 0 && (
          <span className="flex items-center gap-1 text-indigo-700 font-semibold bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 rounded-md">
            <Link2 className="w-3 h-3" />
            {activeLinksCount} {activeLinksCount === 1 ? 'enlace' : 'enlaces'}
          </span>
        )}
      </div>
    </div>
  )
}