import React, { useCallback, useEffect, useState } from 'react'
import {
  FileSpreadsheet,
  RefreshCw,
  Folder,
  FileText,
  Lock,
  Activity,
  Link2
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFiles } from '../../context/FileContext'
import { apiRequest } from '../../utils/api'
import { formatDate } from '../../utils/helpers'

export const ReportsView = () => {
  const { currentUser } = useAuth()
  const { files, folders, downloadLinks } = useFiles()

  const [resourceFilterType, setResourceFilterType] = useState('all')
  const [selectedTargetId, setSelectedTargetId] = useState('')
  const [traceabilityLinks, setTraceabilityLinks] = useState([])
  const [activityEvents, setActivityEvents] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const userFolders = currentUser
    ? folders.filter(f => (currentUser.role === 'admin' || f.userId === currentUser.id) && !f.isDeleted)
    : []
  const userFiles = currentUser
    ? files.filter(f => (currentUser.role === 'admin' || f.userId === currentUser.id) && !f.isDeleted)
    : []

  const fetchReports = useCallback(async () => {
    if (!currentUser) return
    setIsLoading(true)
    setError('')
    try {
      const linkParams = new URLSearchParams()
      const actParams = new URLSearchParams()

      if (resourceFilterType === 'folder') {
        linkParams.set('targetType', 'folder')
        if (selectedTargetId) {
          linkParams.set('targetId', selectedTargetId)
          linkParams.set('includeChildren', '1')
          actParams.set('folderId', selectedTargetId)
        } else {
          actParams.set('targetType', 'folder')
        }
      } else if (resourceFilterType === 'file') {
        linkParams.set('targetType', 'file')
        actParams.set('targetType', 'file')
        if (selectedTargetId) {
          linkParams.set('targetId', selectedTargetId)
          actParams.set('targetId', selectedTargetId)
        }
      }

      const [linksRes, activityRes] = await Promise.all([
        apiRequest(`/reports/traceability?${linkParams.toString()}`, { cache: 'no-store' }),
        apiRequest(`/reports/activity?${actParams.toString()}`, { cache: 'no-store' })
      ])
      setTraceabilityLinks(Array.isArray(linksRes) ? linksRes : [])
      setActivityEvents(Array.isArray(activityRes) ? activityRes : [])
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los reportes de trazabilidad.')
    } finally {
      setIsLoading(false)
    }
  }, [currentUser?.id, resourceFilterType, selectedTargetId])

  useEffect(() => {
    fetchReports()
  }, [fetchReports, files.length, folders.length, downloadLinks.length])

  if (!currentUser) return null

  const activeCount = traceabilityLinks.filter(l => l.status === 'Activo').length
  const inactiveCount = traceabilityLinks.filter(l => l.status !== 'Activo').length
  const totalDownloads = traceabilityLinks.reduce((sum, l) => sum + (l.downloadsCount || 0), 0)

  const selectableResources = resourceFilterType === 'folder'
    ? userFolders
    : resourceFilterType === 'file'
      ? userFiles
      : []

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Reportes y Trazabilidad</h1>
            <p className="text-xs text-slate-500">
              Historial de enlaces generados y registro de archivos guardados en tus carpetas
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchReports}
          disabled={isLoading}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Actualizando...' : 'Actualizar'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
          {[
            { id: 'all', label: 'Todos los recursos' },
            { id: 'folder', label: 'Por Carpeta' },
            { id: 'file', label: 'Por Archivo' }
          ].map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setResourceFilterType(opt.id)
                setSelectedTargetId('')
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                resourceFilterType === opt.id
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {resourceFilterType !== 'all' && (
          <select
            value={selectedTargetId}
            onChange={(e) => setSelectedTargetId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:border-indigo-500 min-w-[220px]"
          >
            <option value="">
              {resourceFilterType === 'folder' ? 'Todas las carpetas' : 'Todos los archivos'}
            </option>
            {selectableResources.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase text-slate-400 block">Enlaces Registrados</span>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{traceabilityLinks.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase text-emerald-600 block">Enlaces Activos</span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{activeCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase text-rose-600 block">Revocados / Expirados</span>
          <p className="text-2xl font-extrabold text-rose-700 mt-1">{inactiveCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase text-indigo-600 block">Descargas Totales</span>
          <p className="text-2xl font-extrabold text-indigo-700 mt-1">{totalDownloads}</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Link2 className="w-4 h-4 text-indigo-600" />
            <span>Trazabilidad de Enlaces Compartidos ({traceabilityLinks.length})</span>
          </h2>
        </div>

        {traceabilityLinks.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">
            No se encontraron enlaces de descarga para el filtro seleccionado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-3.5">Recurso</th>
                  <th className="p-3.5">Enlace</th>
                  <th className="p-3.5">Fecha de Creación</th>
                  <th className="p-3.5">Contraseña</th>
                  <th className="p-3.5">Fecha de Expiración</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5 text-right">Descargas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {traceabilityLinks.map(link => (
                  <tr key={link.id} className="hover:bg-slate-50/60">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        {link.targetType === 'folder'
                          ? <Folder className="w-4 h-4 text-indigo-500 shrink-0" />
                          : <FileText className="w-4 h-4 text-slate-400 shrink-0" />}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate max-w-[180px]">{link.targetName}</p>
                          <p className="text-[10px] text-slate-400">
                            {link.targetType === 'folder' ? 'Carpeta' : link.folderName ? `En carpeta: ${link.folderName}` : 'Archivo en raíz'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-medium text-slate-700 truncate max-w-[160px]">{link.title}</td>
                    <td className="p-3.5 text-slate-600 whitespace-nowrap">{formatDate(link.createdAt)}</td>
                    <td className="p-3.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        link.requiresPassword
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {link.requiresPassword ? <><Lock className="w-3 h-3" /> Sí</> : 'No'}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600 whitespace-nowrap">
                      {link.expiresAt ? formatDate(link.expiresAt) : 'Sin expiración'}
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                        link.status === 'Activo'
                          ? 'bg-emerald-100 text-emerald-700'
                          : link.status === 'Revocado'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {link.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-bold text-indigo-700">{link.downloadsCount || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            <span>Bitácora de Trazabilidad (Archivos y Carpetas) ({activityEvents.length})</span>
          </h2>
        </div>

        {activityEvents.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">
            No existen eventos de trazabilidad registrados para este filtro todavía.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px] sticky top-0">
                <tr>
                  <th className="p-3.5">Acción</th>
                  <th className="p-3.5">Recurso</th>
                  <th className="p-3.5">Carpeta</th>
                  <th className="p-3.5">Detalle</th>
                  <th className="p-3.5 text-right">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activityEvents.map(evt => (
                  <tr key={evt.id} className="hover:bg-slate-50/60">
                    <td className="p-3.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                        {evt.action}
                      </span>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-800 max-w-[180px] truncate">{evt.targetName}</td>
                    <td className="p-3.5 text-slate-600 max-w-[150px] truncate">{evt.folderName || 'Raíz'}</td>
                    <td className="p-3.5 text-slate-500">{evt.details || '—'}</td>
                    <td className="p-3.5 text-right text-slate-400 whitespace-nowrap">{formatDate(evt.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
