import React, { useCallback, useEffect, useRef, useState } from 'react'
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
  TrendingUp,
  RefreshCw
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { formatBytes } from '../../utils/helpers'
import { apiRequest } from '../../utils/api'
import { STORAGE_PLANS } from '../../data/initialData'

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`

const saveExport = (filename, content, type) => {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const StatsDashboard = ({ onOpenUpgrade }) => {
  const { currentUser } = useAuth()
  const [stats, setStats] = useState(null)
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [statsError, setStatsError] = useState('')
  const [refreshedAt, setRefreshedAt] = useState(null)
  const requestIdRef = useRef(0)

  const refreshStats = useCallback(async () => {
    if (!currentUser?.id) return

    const requestId = ++requestIdRef.current
    setIsLoadingStats(true)
    setStatsError('')
    try {
      const result = await apiRequest(`/stats/${encodeURIComponent(currentUser.id)}`, { cache: 'no-store' })
      if (requestId !== requestIdRef.current) return
      setStats(result)
      setRefreshedAt(new Date().toISOString())
    } catch (error) {
      if (requestId === requestIdRef.current) {
        setStatsError(error.message || 'No se pudieron actualizar las estadísticas.')
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoadingStats(false)
    }
  }, [currentUser?.id])

  useEffect(() => {
    refreshStats()
    return () => {
      requestIdRef.current += 1
    }
  }, [refreshStats])

  if (!currentUser) return null

  const currentStats = stats?.userId === currentUser.id ? stats : null
  const planName = STORAGE_PLANS.find(plan => plan.id === currentStats?.plan)?.name || currentStats?.plan
  const usedBytes = currentStats?.usedBytes || 0
  const maxBytes = currentStats?.storageLimit || 0
  const percentUsed = maxBytes > 0 ? Math.round((usedBytes / maxBytes) * 100) : 0
  const chartPercent = Math.min(100, percentUsed)
  const typeBreakdown = currentStats?.typeBreakdown || []

  const categoryStats = (types) => typeBreakdown
    .filter(item => types.includes(item.type))
    .reduce((total, item) => ({
      count: total.count + item.count,
      size: total.size + item.size
    }), { count: 0, size: 0 })

  const categories = [
    {
      label: 'Imágenes',
      icon: <FileImage className="w-5 h-5 text-rose-600" />,
      color: 'bg-rose-600',
      bgColor: 'bg-rose-50',
      ...categoryStats(['image'])
    },
    {
      label: 'Videos',
      icon: <FileVideo className="w-5 h-5 text-indigo-600" />,
      color: 'bg-indigo-600',
      bgColor: 'bg-indigo-50',
      ...categoryStats(['video'])
    },
    {
      label: 'Audios',
      icon: <FileAudio className="w-5 h-5 text-teal-700" />,
      color: 'bg-teal-600',
      bgColor: 'bg-teal-50',
      ...categoryStats(['audio'])
    },
    {
      label: 'Documentos & PDF',
      icon: <FileText className="w-5 h-5 text-sky-700" />,
      color: 'bg-sky-700',
      bgColor: 'bg-sky-50',
      ...categoryStats(['pdf', 'document-text', 'code', 'document-office'])
    },
    {
      label: 'Otros Archivos',
      icon: <Layers className="w-5 h-5 text-slate-600" />,
      color: 'bg-slate-500',
      bgColor: 'bg-slate-100',
      ...categoryStats(['archive', 'other'])
    }
  ]

  const exportStats = (format) => {
    if (!currentStats) return
    const exportData = {
      generatedAt: new Date().toISOString(),
      user: { id: currentUser.id, name: currentUser.name },
      plan: { id: currentStats.plan, name: planName },
      summary: {
        fileCount: currentStats.fileCount,
        folderCount: currentStats.folderCount,
        activeLinks: currentStats.activeLinks,
        totalDownloads: currentStats.totalDownloads,
        usedBytes,
        storageLimitBytes: maxBytes,
        percentUsed
      },
      typeBreakdown,
      topDownloadedFiles: currentStats.topDownloadedFiles,
      topFolder: currentStats.topFolder
    }
    const date = new Date().toISOString().slice(0, 10)
    const baseName = `cloudbox-estadisticas-${date}`

    if (format === 'json') {
      saveExport(`${baseName}.json`, JSON.stringify(exportData, null, 2), 'application/json;charset=utf-8')
      return
    }

    if (format === 'txt') {
      const text = [
        'Estadísticas personales de CloudBox',
        `Generado: ${exportData.generatedAt}`,
        `Usuario: ${currentUser.name}`,
        `Plan: ${planName}`,
        `Archivos activos: ${currentStats.fileCount}`,
        `Carpetas activas: ${currentStats.folderCount}`,
        `Enlaces compartidos: ${currentStats.activeLinks}`,
        `Descargas de enlaces: ${currentStats.totalDownloads}`,
        `Almacenamiento usado: ${formatBytes(usedBytes)} (${usedBytes} bytes)`,
        `Límite del plan: ${formatBytes(maxBytes)} (${maxBytes} bytes)`,
        `Porcentaje utilizado: ${percentUsed}%`,
        '',
        'Archivos más descargados:',
        ...(currentStats.topDownloadedFiles.length
          ? currentStats.topDownloadedFiles.map(file => `- ${file.name}: ${file.downloads} descargas, ${formatBytes(file.size)}`)
          : ['- Aún no hay descargas registradas.']),
        '',
        `Carpeta con más archivos: ${currentStats.topFolder
          ? `${currentStats.topFolder.name} (${currentStats.topFolder.fileCount} archivos)`
          : 'No hay carpetas activas.'}`
      ].join('\n')
      saveExport(`${baseName}.txt`, text, 'text/plain;charset=utf-8')
      return
    }

    const rows = [
      ['seccion', 'nombre', 'valor', 'unidad', 'conteo_adicional'],
      ['cuenta', 'usuario', currentUser.name, '', ''],
      ['plan', planName, currentStats.plan, '', ''],
      ['resumen', 'archivos activos', currentStats.fileCount, 'archivos', ''],
      ['resumen', 'carpetas activas', currentStats.folderCount, 'carpetas', ''],
      ['resumen', 'enlaces compartidos', currentStats.activeLinks, 'enlaces', ''],
      ['resumen', 'descargas de enlaces', currentStats.totalDownloads, 'descargas', ''],
      ['almacenamiento', 'usado', usedBytes, 'bytes', ''],
      ['almacenamiento', 'límite', maxBytes, 'bytes', ''],
      ['almacenamiento', 'utilizado', percentUsed, 'porcentaje', ''],
      ...typeBreakdown.map(item => ['tipo de archivo', item.type, item.size, 'bytes', item.count]),
      ...currentStats.topDownloadedFiles.map(file => ['archivo más descargado', file.name, file.size, 'bytes', file.downloads]),
      ...(currentStats.topFolder
        ? [['carpeta con más archivos', currentStats.topFolder.name, currentStats.topFolder.fileCount, 'archivos', '']]
        : [])
    ]
    const csv = `\uFEFF${rows.map(row => row.map(csvCell).join(',')).join('\r\n')}`
    saveExport(`${baseName}.csv`, csv, 'text/csv;charset=utf-8')
  }

  const header = (
    <div className="flex flex-col gap-4 border-b border-slate-200 pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Panel de Estadísticas y Uso</h1>
            <p className="text-xs text-slate-500">Métricas personales actualizadas desde el servidor</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={refreshStats}
            disabled={isLoadingStats}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${isLoadingStats ? 'animate-spin' : ''}`} />
            {isLoadingStats ? 'Actualizando...' : 'Actualizar'}
          </button>
          {['csv', 'txt', 'json'].map(format => (
            <button
              key={format}
              type="button"
              onClick={() => exportStats(format)}
              disabled={!currentStats}
              className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold uppercase text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {format}
            </button>
          ))}
          <button
            onClick={onOpenUpgrade}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors"
          >
            <span>Ampliar Plan</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      {refreshedAt && currentStats && (
        <p className="text-right text-[11px] text-slate-400">
          Última actualización: {new Intl.DateTimeFormat('es-HN', {
            dateStyle: 'short',
            timeStyle: 'short'
          }).format(new Date(refreshedAt))}
        </p>
      )}
    </div>
  )

  if (!currentStats) {
    return (
      <div className="space-y-5">
        {header}
        {statsError ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
            No se pudieron cargar las métricas del servidor: {statsError}
          </div>
        ) : (
          <div role="status" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
            Consultando las estadísticas de tu cuenta...
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {header}
      {statsError && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          No se pudo actualizar la información. Se muestran las últimas métricas recibidas del servidor. {statsError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Total de Archivos</span>
            <FileText className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{currentStats.fileCount}</p>
          <p className="text-[11px] text-slate-400">Activos en tu nube</p>
        </div>

        <div className="space-y-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Carpetas Creadas</span>
            <Folder className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{currentStats.folderCount}</p>
          <p className="text-[11px] text-slate-400">Estructura jerárquica</p>
        </div>

        <div className="space-y-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Enlaces Compartidos</span>
            <Share2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{currentStats.activeLinks}</p>
          <p className="text-[11px] text-slate-400">Enlaces creados en tu cuenta</p>
        </div>

        <div className="space-y-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Descargas Compartidas</span>
            <Download className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{currentStats.totalDownloads}</p>
          <p className="text-[11px] text-slate-400">Procesadas por enlaces</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <HardDrive className="h-4 w-4 text-indigo-600" />
              <span>Desglose por Tipo de Archivo</span>
            </h2>
            <span className="text-xs text-slate-400">Capacidad: {formatBytes(maxBytes)}</span>
          </div>

          <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            {categories.map(category => {
              const categoryPercent = usedBytes > 0 ? (category.size / usedBytes) * 100 : 0
              return (
                <div
                  key={category.label}
                  className={`${category.color} h-full transition-all`}
                  style={{ width: `${categoryPercent}%` }}
                  title={`${category.label}: ${formatBytes(category.size)}`}
                />
              )
            })}
          </div>

          <div className="divide-y divide-slate-100 pt-2">
            {categories.map(category => {
              const categoryPercent = usedBytes > 0 ? Math.round((category.size / usedBytes) * 100) : 0
              return (
                <div key={category.label} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-xl p-2 ${category.bgColor}`}>{category.icon}</div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{category.label}</p>
                      <p className="text-[11px] text-slate-400">{category.count} archivo(s)</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-800">{formatBytes(category.size)}</p>
                    <p className="text-[11px] text-slate-400">{categoryPercent}% del espacio usado</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">Estado de tu Plan</h2>
              <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                Plan {planName}
              </span>
            </div>

            <div className="py-4 text-center">
              <div className="relative inline-flex items-center justify-center">
                <svg className="h-32 w-32 -rotate-90">
                  <circle cx="64" cy="64" r="52" stroke="#e2e8f0" strokeWidth="12" fill="transparent" />
                  <circle
                    cx="64"
                    cy="64"
                    r="52"
                    stroke={percentUsed > 100 ? '#e11d48' : '#1e3a5f'}
                    strokeWidth="12"
                    strokeDasharray={326.7}
                    strokeDashoffset={326.7 - (326.7 * chartPercent) / 100}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-2xl font-bold text-slate-800">{percentUsed}%</span>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">Usado</span>
                </div>
              </div>

              <p className="mt-2 text-xs font-semibold text-slate-700">
                {formatBytes(usedBytes)} de {formatBytes(maxBytes)}
              </p>
              <p className={`text-[11px] ${percentUsed > 100 ? 'font-semibold text-rose-600' : 'text-slate-400'}`}>
                {percentUsed > 100
                  ? `Exceso: ${formatBytes(usedBytes - maxBytes)}`
                  : `${formatBytes(Math.max(0, maxBytes - usedBytes))} disponibles`}
              </p>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-indigo-700">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              <span>Seguridad de Almacenamiento</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Tus archivos están respaldados y encriptados en la nube con acceso exclusivo desde tu cuenta.
            </p>
            <button
              onClick={onOpenUpgrade}
              className="w-full rounded-xl bg-indigo-600 py-2 text-center font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              Mejorar Plan
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            Archivos más descargados
          </h2>
          {currentStats.topDownloadedFiles.length ? (
            <ol className="divide-y divide-slate-100">
              {currentStats.topDownloadedFiles.map((file, index) => (
                <li key={file.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800">{file.name}</p>
                      <p className="text-[11px] text-slate-400">{formatBytes(file.size)}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-indigo-50 border border-indigo-200/80 px-2.5 py-1 text-xs font-bold text-indigo-700">
                    {file.downloads} descargas
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              Aún no hay descargas registradas para tus archivos compartidos.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
            <Folder className="h-4 w-4 text-amber-500" />
            Carpeta con más archivos
          </h2>
          {currentStats.topFolder ? (
            <div className="rounded-2xl bg-amber-50 p-4">
              <p className="break-words text-base font-bold text-slate-800">{currentStats.topFolder.name}</p>
              <p className="mt-2 text-xs text-slate-600">
                {currentStats.topFolder.fileCount} archivo(s) directamente en esta carpeta
              </p>
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              Aún no tienes carpetas activas.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
