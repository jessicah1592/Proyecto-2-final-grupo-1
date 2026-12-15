import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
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
  Eye,
  ShieldAlert
} from 'lucide-react'
import logo from '../../logo.png'
import { formatBytes, formatDate, downloadBlob, stopMediaElement } from '../../utils/helpers'
import { apiRequest } from '../../utils/api'

export const PublicShareView = ({
  token,
  urlPassword,
  onRecordDownload,
  onClose
}) => {
  const [shareData, setShareData] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [passwordInput, setPasswordInput] = useState(urlPassword || '')
  const [activePassword, setActivePassword] = useState(urlPassword || '')
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [isUnlocking, setIsUnlocking] = useState(false)
  const mediaRef = useRef(null)

  const handleClose = useCallback(() => {
    stopMediaElement(mediaRef.current)
    onClose()
  }, [onClose])

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setLoadError(null)
    setShareData(null)
    setIsUnlocked(false)

    const query = urlPassword ? `?pwd=${encodeURIComponent(urlPassword)}` : ''
    apiRequest(`/public/share/${encodeURIComponent(token)}${query}`)
      .then(data => {
        if (!active) return
        setShareData(data)
        if (!data.locked) {
          setIsUnlocked(true)
          setActivePassword(urlPassword || '')
        }
      })
      .catch(err => {
        if (!active) return
        setLoadError({
          status: err.status || 404,
          message: err.message,
          isRevoked: Boolean(err.data?.isRevoked),
          isExpired: Boolean(err.data?.isExpired),
          expiresAt: err.data?.expiresAt || null
        })
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, urlPassword])

  const link = shareData?.link || null
  const isFolder = link?.targetType === 'folder'
  const folder = shareData?.folder || null
  const file = shareData?.file || null

  useEffect(() => {
    const currentMedia = mediaRef.current
    return () => {
      stopMediaElement(currentMedia)
    }
  }, [isUnlocked, file?.id])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center gap-3 text-slate-600 p-4">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        <p className="text-xs font-semibold">Cargando enlace compartido...</p>
      </div>
    )
  }

  if (loadError?.isExpired) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl border border-slate-200">
          <Calendar className="w-16 h-16 text-amber-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800">Enlace Expirado</h2>
          <p className="text-xs text-slate-500 mt-2">
            Este enlace de descarga expiró {loadError.expiresAt ? `el ${formatDate(loadError.expiresAt)}` : ''}. Solicita un nuevo enlace al propietario.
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

  if (loadError || !link) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-xl border border-slate-200">
          <AlertCircle className="w-16 h-16 text-rose-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800">
            {loadError?.isRevoked ? 'Enlace Revocado' : 'Enlace no encontrado'}
          </h2>
          <p className="text-xs text-slate-500 mt-2">
            {loadError?.message || 'El enlace de descarga que intentas abrir ha sido revocado o ya no existe.'}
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

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPasswordError('')
    setIsUnlocking(true)
    try {
      const unlocked = await apiRequest(`/public/share/${encodeURIComponent(token)}/unlock`, {
        method: 'POST',
        body: JSON.stringify({ password: passwordInput.trim() })
      })
      setShareData(unlocked)
      setActivePassword(passwordInput.trim())
      setIsUnlocked(true)
    } catch (err) {
      setPasswordError(err.message || 'Contraseña incorrecta. Por favor intenta de nuevo.')
    } finally {
      setIsUnlocking(false)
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
              disabled={isUnlocking}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2"
            >
              <span>{isUnlocking ? 'Verificando...' : 'Desbloquear y Ver Contenido'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    )
  }

  const folderFiles = isFolder ? (shareData?.folderFiles || []) : []
  const isFolderRestricted = Boolean(isFolder && folder?.isRestricted)
  const downloadableFolderFiles = isFolderRestricted ? [] : folderFiles.filter(f => !f.isRestricted)
  const restrictedFolderFiles = folderFiles.filter(f => f.isRestricted)
  const ownerName = shareData?.ownerName || 'Usuario'
  const restrictedReasonOf = (target) => target?.restrictionReason || 'Contenido sujeto a moderación.'

  const handleDownloadSingle = (targetFile) => {
    if (isFolderRestricted || targetFile?.isRestricted) return
    onRecordDownload(link.id, targetFile.id, activePassword)
      .then(result => {
        if (result?.downloadsCount !== undefined) {
          setShareData(prev => prev ? { ...prev, link: { ...prev.link, downloadsCount: result.downloadsCount } } : prev)
        }
      })
      .catch(error => {
        alert(error.message || 'No se pudo registrar esta descarga en las estadísticas.')
      })
    downloadBlob(targetFile.url || targetFile.content, targetFile.name, targetFile.mimeType, {
      shareToken: token,
      pwd: activePassword
    })
  }

  const handleDownloadAllFolder = () => {
    downloadableFolderFiles.forEach(f => {
      handleDownloadSingle(f)
    })
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src={logo} alt="Logo de CloudBox" className="w-8 h-8 rounded-lg object-cover" />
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
                  Compartido por <span className="font-semibold text-slate-600">{ownerName}</span> • {formatDate(link.createdAt)}
                </p>
              </div>
            </div>

            {!isFolder && file && !file.isRestricted && (
              <button
                onClick={() => handleDownloadSingle(file)}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 shrink-0 transition-transform hover:scale-105"
              >
                <Download className="w-5 h-5" />
                <span>Descargar ({formatBytes(file.size)})</span>
              </button>
            )}

            {!isFolder && file && file.isRestricted && (
              <button
                disabled
                title={`Descarga bloqueada: ${restrictedReasonOf(file)}`}
                className="px-6 py-3 bg-slate-200 text-slate-400 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shrink-0 cursor-not-allowed"
              >
                <ShieldAlert className="w-5 h-5" />
                <span>Descarga bloqueada</span>
              </button>
            )}

            {isFolder && isFolderRestricted && (
              <button
                disabled
                title={`Descarga bloqueada: ${restrictedReasonOf(folder)}`}
                className="px-6 py-3 bg-slate-200 text-slate-400 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shrink-0 cursor-not-allowed"
              >
                <ShieldAlert className="w-5 h-5" />
                <span>Carpeta bloqueada</span>
              </button>
            )}

            {isFolder && !isFolderRestricted && downloadableFolderFiles.length > 0 && (
              <button
                onClick={handleDownloadAllFolder}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 shrink-0 transition-transform hover:scale-105"
              >
                <Download className="w-5 h-5" />
                <span>Descargar Todo ({downloadableFolderFiles.length} archivos)</span>
              </button>
            )}
          </div>

          <div className="py-6">
            {!isFolder && file && file.isRestricted && (
              <div className="p-5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-sm text-rose-800">Recurso restringido por moderación</p>
                  <p className="text-xs leading-relaxed">
                    Este archivo fue restringido por un administrador, por lo que su descarga y visualización mediante enlaces públicos están bloqueadas.
                  </p>
                  <p className="text-xs font-semibold">Motivo: {restrictedReasonOf(file)}</p>
                </div>
              </div>
            )}

            {!isFolder && file && !file.isRestricted && (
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

                  {file.type === 'pdf' && file.url && (
                    <div className="rounded-xl overflow-hidden bg-white border border-slate-200 mb-4 h-96">
                      <iframe src={`${file.url}#toolbar=1`} title={file.name} className="w-full h-full border-0" />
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
                {isFolderRestricted && (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-bold text-sm text-rose-800">Carpeta restringida por moderación</p>
                      <p className="text-xs leading-relaxed">
                        Esta carpeta fue restringida por un administrador, por lo que sus descargas mediante enlaces públicos están bloqueadas.
                      </p>
                      <p className="text-xs font-semibold">Motivo: {restrictedReasonOf(folder)}</p>
                    </div>
                  </div>
                )}

                <h3 className="font-bold text-slate-800 text-sm">
                  Archivos en esta carpeta ({folderFiles.length})
                </h3>

                {!isFolderRestricted && restrictedFolderFiles.length > 0 && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-700 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>
                      {restrictedFolderFiles.length} archivo(s) de esta carpeta están restringidos por moderación y no se pueden descargar.
                    </span>
                  </div>
                )}

                {folderFiles.length === 0 ? (
                  <p className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                    Esta carpeta no contiene archivos públicos actualmente.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50">
                    {folderFiles.map(f => {
                      const blocked = isFolderRestricted || f.isRestricted
                      return (
                      <div key={f.id} className="p-3.5 flex items-center justify-between hover:bg-white transition-colors">
                        <div className="flex items-center gap-3 truncate">
                          <FileText className="w-5 h-5 text-indigo-500 shrink-0" />
                          <div className="truncate">
                            <p className="text-xs font-semibold text-slate-800 truncate">{f.name}</p>
                            <p className="text-[11px] text-slate-400">{formatBytes(f.size)}</p>
                          </div>
                        </div>

                        {blocked ? (
                          <div
                            className="px-3 py-1.5 bg-rose-50 text-rose-700 text-[11px] font-bold rounded-xl flex items-center gap-1.5 shrink-0 ml-3 max-w-[45%]"
                            title={`Motivo: ${isFolderRestricted ? restrictedReasonOf(folder) : restrictedReasonOf(f)}`}
                          >
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              Restringido: {isFolderRestricted ? restrictedReasonOf(folder) : restrictedReasonOf(f)}
                            </span>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleDownloadSingle(f)}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors shrink-0 ml-3"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Descargar</span>
                          </button>
                        )}
                      </div>
                      )
                    })}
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