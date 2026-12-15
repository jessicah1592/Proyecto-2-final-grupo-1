import React, { useState, useEffect, useMemo } from 'react'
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
  ShieldAlert,
  Clock,
  Link,
  Folder,
  File,
  Activity
} from 'lucide-react'
import { useFiles } from '../../context/FileContext'
import { useAuth } from '../../context/AuthContext'
import { formatDate } from '../../utils/helpers'
import { apiRequest } from '../../utils/api'

export const ShareLinksModal = ({ target, isOpen, onClose }) => {
  const { currentUser } = useAuth()
  const { files, folders, downloadLinks, createDownloadLink, revokeDownloadLink, getRestrictedAncestor } = useFiles()

  const [title, setTitle] = useState('')
  const [password, setPassword] = useState('')
  const [hasPassword, setHasPassword] = useState(false)
  const [includePasswordInUrl, setIncludePasswordInUrl] = useState(false)
  const [hasExpiration, setHasExpiration] = useState(false)
  const [expiresAt, setExpiresAt] = useState('')
  const [copiedLinkId, setCopiedLinkId] = useState(null)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('manage')
  const [activityEvents, setActivityEvents] = useState([])
  const [isLoadingActivity, setIsLoadingActivity] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setError('')
      setActiveTab(target?.initialTab === 'traceability' ? 'traceability' : 'manage')
    }
  }, [isOpen, target?.item?.id, target?.type, target?.initialTab])

  const descendantFolderIds = useMemo(() => {
    if (!target || target.type !== 'folder') return []
    const ids = [target.item.id]
    for (let i = 0; i < ids.length; i++) {
      folders.forEach(f => {
        if (f.parentId === ids[i] && !ids.includes(f.id)) ids.push(f.id)
      })
    }
    return ids
  }, [target, folders])

  const folderChildFiles = useMemo(() => {
    if (!target || target.type !== 'folder') return []
    return files.filter(f => f.folderId && descendantFolderIds.includes(f.folderId))
  }, [target, files, descendantFolderIds])

  useEffect(() => {
    if (!isOpen || !target || !currentUser || activeTab !== 'traceability') return
    let active = true
    setIsLoadingActivity(true)
    const params = target.type === 'folder'
      ? `folderId=${encodeURIComponent(target.item.id)}`
      : `targetType=file&targetId=${encodeURIComponent(target.item.id)}`
    apiRequest(`/reports/activity?${params}`)
      .then(data => {
        if (active) setActivityEvents(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (active) setActivityEvents([])
      })
      .finally(() => {
        if (active) setIsLoadingActivity(false)
      })
    return () => {
      active = false
    }
  }, [isOpen, target?.item?.id, target?.type, currentUser?.id, activeTab, files.length, downloadLinks.length])

  if (!isOpen || !target || !currentUser) return null

  const { type, item } = target
  const childFileIds = new Set(folderChildFiles.map(f => f.id))
  const allTargetLinks = downloadLinks.filter(l => {
    if (l.targetType === type && l.targetId === item.id) return true
    if (type === 'folder') {
      if (l.targetType === 'folder' && descendantFolderIds.includes(l.targetId)) return true
      if (l.targetType === 'file' && childFileIds.has(l.targetId)) return true
    }
    return false
  })
  const directLinks = downloadLinks.filter(l => l.targetType === type && l.targetId === item.id)
  const activeLinks = directLinks.filter(l => !l.isRevoked)
  const revokedCount = allTargetLinks.filter(l => l.isRevoked).length
  const totalDownloads = allTargetLinks.reduce((sum, l) => sum + (l.downloadsCount || 0), 0)
  const restrictedParent = type === 'folder' ? getRestrictedAncestor(item.id) : getRestrictedAncestor(item.folderId)
  const isTargetRestricted = Boolean(item.isRestricted || restrictedParent)
  const targetRestrictionReason = item.restrictionReason || restrictedParent?.restrictionReason || 'Contenido sujeto a moderación.'

  const getResourceLabelForLink = (link) => {
    if (link.targetType === 'folder') {
      return folders.find(f => f.id === link.targetId)?.name || item.name
    }
    return files.find(f => f.id === link.targetId)?.name || link.title
  }

  const handleCreateLink = async (e) => {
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

    try {
      await createDownloadLink({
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
    } catch (err) {
      setError(err.message || 'No se pudo crear el enlace de descarga.')
    }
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
      <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 my-6">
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

        <div className="px-6 pt-3 border-b border-slate-100 bg-white flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('manage')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors ${
              activeTab === 'manage'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Enlaces Activos ({activeLinks.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('traceability')}
            className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'traceability'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Trazabilidad de Enlaces ({allTargetLinks.length})</span>
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {isTargetRestricted && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Recurso restringido por moderación</p>
                <p className="text-[11px] text-rose-600 mt-0.5">
                  Motivo: {targetRestrictionReason}. Mientras permanezca restringido, las descargas desde enlaces públicos estarán bloqueadas.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'traceability' ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Enlaces</span>
                  <span className="text-lg font-extrabold text-slate-800">{allTargetLinks.length}</span>
                </div>
                <div className="p-3 bg-emerald-50/70 rounded-2xl border border-emerald-200/80">
                  <span className="text-[10px] font-bold uppercase text-emerald-600 block">Activos</span>
                  <span className="text-lg font-extrabold text-emerald-700">
                    {allTargetLinks.filter(l => !l.isRevoked && !(l.expiresAt && new Date(l.expiresAt) < new Date())).length}
                  </span>
                </div>
                <div className="p-3 bg-rose-50/70 rounded-2xl border border-rose-200/80">
                  <span className="text-[10px] font-bold uppercase text-rose-600 block">Revocados</span>
                  <span className="text-lg font-extrabold text-rose-700">{revokedCount}</span>
                </div>
                <div className="p-3 bg-indigo-50/70 rounded-2xl border border-indigo-200/80">
                  <span className="text-[10px] font-bold uppercase text-indigo-600 block">Total Descargas</span>
                  <span className="text-lg font-extrabold text-indigo-700">{totalDownloads}</span>
                </div>
              </div>

              {allTargetLinks.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-400 italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  No existen enlaces de descarga registrados para {type === 'folder' ? 'esta carpeta ni sus archivos' : 'este archivo'} aún.
                </p>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                      <tr>
                        <th className="p-3">Enlace / Recurso</th>
                        <th className="p-3">Fecha de Creación</th>
                        <th className="p-3">Contraseña</th>
                        <th className="p-3">Fecha de Expiración</th>
                        <th className="p-3">Estado</th>
                        <th className="p-3 text-right">Descargas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allTargetLinks.map(link => {
                        const isExpired = Boolean(link.expiresAt && new Date(link.expiresAt) < new Date())
                        const statusLabel = link.isRevoked ? 'Revocado' : isExpired ? 'Expirado' : 'Activo'
                        const resourceName = getResourceLabelForLink(link)
                        return (
                          <tr key={link.id} className="hover:bg-slate-50/60">
                            <td className="p-3 max-w-[180px]" title={`${link.title} (${resourceName})`}>
                              <p className="font-semibold text-slate-800 truncate">{link.title}</p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {link.targetType === 'folder' ? 'Carpeta' : 'Archivo'}: {resourceName}
                              </p>
                            </td>
                            <td className="p-3 text-slate-600 whitespace-nowrap">
                              {formatDate(link.createdAt)}
                            </td>
                            <td className="p-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                  link.password
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {link.password ? 'Sí' : 'No'}
                              </span>
                            </td>
                            <td className="p-3 text-slate-600 whitespace-nowrap">
                              {link.expiresAt ? formatDate(link.expiresAt) : 'Sin expiración'}
                            </td>
                            <td className="p-3">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                                  statusLabel === 'Activo'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : statusLabel === 'Revocado'
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-amber-100 text-amber-700'
                                }`}
                              >
                                {statusLabel}
                              </span>
                            </td>
                            <td className="p-3 text-right font-bold text-indigo-700">
                              {link.downloadsCount || 0}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-indigo-600" />
                  <span>
                    {type === 'folder'
                      ? `Trazabilidad de archivos y actividad en la carpeta (${activityEvents.length})`
                      : `Historial de actividad del archivo (${activityEvents.length})`}
                  </span>
                </h4>

                {isLoadingActivity ? (
                  <p className="text-xs text-slate-400 py-4 text-center">Cargando historial de trazabilidad...</p>
                ) : activityEvents.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    No hay eventos registrados aún para este recurso.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                    {activityEvents.map(evt => (
                      <div key={evt.id} className="p-3 flex items-start justify-between gap-3 bg-white hover:bg-slate-50/70 text-xs">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                              {evt.action}
                            </span>
                            <span className="font-semibold text-slate-800 truncate">{evt.targetName}</span>
                          </div>
                          {evt.details && (
                            <p className="text-[11px] text-slate-500 mt-1">{evt.details}</p>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                          {formatDate(evt.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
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
              <button
                type="button"
                onClick={() => setActiveTab('traceability')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Ver trazabilidad ({allTargetLinks.length})</span>
              </button>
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
            </>
          )}
        </div>
      </div>
    </div>
  )
}