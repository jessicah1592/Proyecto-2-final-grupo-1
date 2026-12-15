import React, { createContext, useContext, useState, useEffect } from 'react'
import { generateId, generateToken, getFileType } from '../utils/helpers'
import { apiRequest } from '../utils/api'
import { useAuth } from './AuthContext'
import { useEmail } from './EmailContext'

const FileContext = createContext(null)

const MODERATION_SYNC_INTERVAL_MS = 15000
const LOCAL_RECORD_GRACE_MS = 2 * 60 * 1000

export const FileProvider = ({ children }) => {
  const { currentUser } = useAuth()
  const { addEmailRecord } = useEmail()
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
    if (!currentUser?.id) {
      setFolders([])
      setFiles([])
      setDownloadLinks([])
      setCurrentFolderId(null)
      setPreviewFile(null)
      setDetailsFile(null)
      setShareModalTarget(null)
      setMoveCopyTarget(null)
      setIsLoadingFiles(false)
      return
    }
    let isMounted = true
    setIsLoadingFiles(true)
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
  }, [currentUser?.id])

  // Sincroniza periódicamente el estado de moderación (restricciones y eliminaciones) con el servidor
  // para que el propietario vea los cambios sin recargar la página.
  useEffect(() => {
    if (!currentUser?.id) return
    let active = true
    const syncModerationState = async () => {
      try {
        const state = await apiRequest('/files-state')
        if (!active) return
        const serverFiles = new Map(state.files.map(f => [f.id, f]))
        const serverFolders = new Map((state.folders || []).map(f => [f.id, f]))
        const serverFolderIds = new Set(state.folderIds || [])
        const now = Date.now()
        const isRecent = (record) => now - new Date(record.createdAt).getTime() < LOCAL_RECORD_GRACE_MS

        setFiles(prev => {
          let changed = false
          const next = prev
            .filter(f => {
              if (!serverFiles.has(f.id) && !isRecent(f)) {
                changed = true
                return false
              }
              return true
            })
            .map(f => {
              const s = serverFiles.get(f.id)
              if (s && (Boolean(s.isRestricted) !== Boolean(f.isRestricted) || (s.restrictionReason || null) !== (f.restrictionReason || null))) {
                changed = true
                return { ...f, isRestricted: Boolean(s.isRestricted), restrictionReason: s.restrictionReason || null }
              }
              return f
            })
          return changed ? next : prev
        })
        setFolders(prev => {
          let changed = false
          const next = prev
            .filter(f => {
              if (!serverFolderIds.has(f.id) && !isRecent(f)) {
                changed = true
                return false
              }
              return true
            })
            .map(f => {
              const s = serverFolders.get(f.id)
              if (s && (Boolean(s.isRestricted) !== Boolean(f.isRestricted) || (s.restrictionReason || null) !== (f.restrictionReason || null))) {
                changed = true
                return { ...f, isRestricted: Boolean(s.isRestricted), restrictionReason: s.restrictionReason || null }
              }
              return f
            })
          return changed ? next : prev
        })
      } catch (e) {
      }
    }
    const timer = setInterval(syncModerationState, MODERATION_SYNC_INTERVAL_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [currentUser?.id])

  const getUserStorageUsed = (userId) => {
    return files
      .filter(f => f.userId === userId && !f.isDeleted)
      .reduce((sum, file) => sum + (file.size || 0), 0)
  }

  const createFolder = async ({ name, parentId, color = '#6366f1', userId }) => {
    const trimmed = String(name || '').trim()
    const hasDuplicate = folders.some(
      f =>
        f.userId === userId &&
        !f.isDeleted &&
        (f.parentId || null) === (parentId || null) &&
        f.name.trim().toLowerCase() === trimmed.toLowerCase()
    )
    if (hasDuplicate) {
      throw new Error('Ya existe una carpeta con ese nombre en esta ubicación.')
    }

    const newFolder = {
      id: generateId(),
      name: trimmed,
      userId,
      parentId: parentId || null,
      color,
      isDeleted: false,
      deletedAt: null,
      createdAt: new Date().toISOString()
    }
    await apiRequest('/folders', {
      method: 'POST',
      body: JSON.stringify(newFolder)
    })
    setFolders(prev => [newFolder, ...prev])
    return newFolder
  }

  const renameFolder = async (folderId, newName) => {
    const trimmed = String(newName || '').trim()
    const target = folders.find(f => f.id === folderId)
    if (target) {
      const hasDuplicate = folders.some(
        f =>
          f.id !== folderId &&
          f.userId === target.userId &&
          !f.isDeleted &&
          (f.parentId || null) === (target.parentId || null) &&
          f.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
      if (hasDuplicate) {
        throw new Error('Ya existe una carpeta con ese nombre en esta ubicación.')
      }
    }
    await apiRequest(`/folders/${folderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name: trimmed })
    })
    setFolders(prev => prev.map(f => f.id === folderId ? { ...f, name: trimmed } : f))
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

    setDownloadLinks(prev => prev.map(l => {
      if (l.targetType === 'folder' && folderIdsToDelete.includes(l.targetId) && !l.isRevoked) {
        return { ...l, isRevoked: true, revokedAt: now }
      }
      if (l.targetType === 'file' && fileIdsToDelete.includes(l.targetId) && !l.isRevoked) {
        return { ...l, isRevoked: true, revokedAt: now }
      }
      return l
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

  const uploadFile = async ({ name, size, mimeType, content, url, folderId, userId, userStorageLimit }) => {
    const used = getUserStorageUsed(userId)
    if (used + size > userStorageLimit) {
      throw new Error('Almacenamiento insuficiente. Libera espacio o amplía tu plan para continuar.')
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

    await apiRequest('/files', {
      method: 'POST',
      body: JSON.stringify(newFile)
    })
    setFiles(prev => [newFile, ...prev])
    return newFile
  }

  const deleteFile = (fileId) => {
    const now = new Date().toISOString()
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, isDeleted: true, deletedAt: now } : f))
    setDownloadLinks(prev => prev.map(l =>
      l.targetType === 'file' && l.targetId === fileId && !l.isRevoked
        ? { ...l, isRevoked: true, revokedAt: now }
        : l
    ))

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
      apiRequest(`/download-links/by-target/${fid}?permanent=1`, { method: 'DELETE' }).catch(() => {})
    })
    deletedFolderIds.forEach(foid => {
      apiRequest(`/folders/${foid}`, { method: 'DELETE' }).catch(() => {})
      apiRequest(`/download-links/by-target/${foid}?permanent=1`, { method: 'DELETE' }).catch(() => {})
    })
  }

  const moveFile = async (fileId, targetFolderId) => {
    const previous = files.find(f => f.id === fileId)
    setFiles(prev => prev.map(f => f.id === fileId ? { ...f, folderId: targetFolderId || null } : f))
    try {
      await apiRequest(`/files/${fileId}`, {
        method: 'PATCH',
        body: JSON.stringify({ folderId: targetFolderId || null })
      })
    } catch (err) {
      if (previous) {
        setFiles(prev => prev.map(f => f.id === fileId ? previous : f))
      }
      throw err
    }
  }

  const duplicateFile = async (fileId, targetFolderId, userId, userStorageLimit) => {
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

    await apiRequest('/files', {
      method: 'POST',
      body: JSON.stringify(copy)
    })
    setFiles(prev => [copy, ...prev])
    return copy
  }

  const createDownloadLink = async ({ targetType, targetId, title, password, includePasswordInUrl, expiresAt, userId }) => {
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
      isRevoked: false,
      revokedAt: null,
      createdAt: new Date().toISOString()
    }

    await apiRequest('/download-links', {
      method: 'POST',
      body: JSON.stringify(newLink)
    })
    setDownloadLinks(prev => [newLink, ...prev])
    return newLink
  }

  const revokeDownloadLink = (linkId) => {
    const now = new Date().toISOString()
    setDownloadLinks(prev => prev.map(l =>
      l.id === linkId ? { ...l, isRevoked: true, revokedAt: l.revokedAt || now } : l
    ))
    apiRequest(`/download-links/${linkId}/revoke`, { method: 'PATCH' }).catch(() => {})
  }

  const recordDownload = async (linkId, fileId = null, sharePassword = '') => {
    const link = downloadLinks.find(l => l.id === linkId)
    const targetFileId = link ? (link.targetType === 'file' ? link.targetId : fileId) : fileId
    if (targetFileId && files.find(f => f.id === targetFileId)?.isRestricted) return

    const result = await apiRequest(`/download-links/${linkId}/record-download`, {
      method: 'POST',
      body: JSON.stringify({ fileId: targetFileId, password: sharePassword })
    })
    setDownloadLinks(prev => prev.map(item => item.id === linkId
      ? { ...item, downloadsCount: Math.max(item.downloadsCount || 0, result.downloadsCount) }
      : item
    ))
    if (result.fileId) {
      setFiles(prev => prev.map(file => file.id === result.fileId
        ? { ...file, downloadsCount: Math.max(file.downloadsCount || 0, result.fileDownloads) }
        : file
      ))
    }
    return result
  }

  const getRestrictedAncestor = (folderId) => {
    let cursor = folderId || null
    const visited = new Set()
    while (cursor && !visited.has(cursor)) {
      visited.add(cursor)
      const folder = folders.find(f => f.id === cursor)
      if (!folder) break
      if (folder.isRestricted) return folder
      cursor = folder.parentId || null
    }
    return null
  }

  const getFileRestrictionState = (file) => {
    if (!file) return { isRestricted: false, reason: null }
    if (file.isRestricted) {
      return {
        isRestricted: true,
        reason: file.restrictionReason || 'Contenido sujeto a moderación.'
      }
    }
    const restrictedParent = getRestrictedAncestor(file.folderId)
    if (restrictedParent) {
      return {
        isRestricted: true,
        reason: restrictedParent.restrictionReason || `La carpeta "${restrictedParent.name}" está restringida por moderación.`
      }
    }
    return { isRestricted: false, reason: null }
  }

  const adminRestrictFolder = async (folderId, reason) => {
    const textReason = (reason || '').trim() || 'Restringida por moderación del administrador.'
    const previous = folders.find(f => f.id === folderId)
    setFolders(prev => prev.map(f => f.id === folderId ? {
      ...f,
      isRestricted: true,
      restrictionReason: textReason
    } : f))
    try {
      const result = await apiRequest(`/folders/${folderId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isRestricted: true,
          restrictionReason: textReason,
          actorId: currentUser?.id
        })
      })
      if (result?.notification) addEmailRecord(result.notification)
      return result
    } catch (err) {
      setFolders(prev => prev.map(f => f.id === folderId ? {
        ...f,
        isRestricted: Boolean(previous?.isRestricted),
        restrictionReason: previous?.restrictionReason || null
      } : f))
      alert(err.message || 'No se pudo restringir la carpeta.')
      return null
    }
  }

  const adminUnrestrictFolder = async (folderId) => {
    const previous = folders.find(f => f.id === folderId)
    setFolders(prev => prev.map(f => f.id === folderId ? {
      ...f,
      isRestricted: false,
      restrictionReason: null
    } : f))
    try {
      return await apiRequest(`/folders/${folderId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isRestricted: false,
          restrictionReason: null,
          actorId: currentUser?.id
        })
      })
    } catch (err) {
      setFolders(prev => prev.map(f => f.id === folderId ? {
        ...f,
        isRestricted: Boolean(previous?.isRestricted),
        restrictionReason: previous?.restrictionReason || null
      } : f))
      alert(err.message || 'No se pudo habilitar la carpeta.')
      return null
    }
  }

  const adminRestrictFile = async (fileId, reason) => {
    const textReason = (reason || '').trim() || 'Restringido por moderación del administrador.'
    const previous = files.find(f => f.id === fileId)
    setFiles(prev => prev.map(f => f.id === fileId ? {
      ...f,
      isRestricted: true,
      restrictionReason: textReason
    } : f))
    try {
      const result = await apiRequest(`/files/${fileId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isRestricted: true,
          restrictionReason: textReason,
          actorId: currentUser?.id
        })
      })
      if (result?.notification) addEmailRecord(result.notification)
      return result
    } catch (err) {
      setFiles(prev => prev.map(f => f.id === fileId ? {
        ...f,
        isRestricted: Boolean(previous?.isRestricted),
        restrictionReason: previous?.restrictionReason || null
      } : f))
      alert(err.message || 'No se pudo restringir el archivo.')
      return null
    }
  }

  const adminUnrestrictFile = async (fileId) => {
    const previous = files.find(f => f.id === fileId)
    setFiles(prev => prev.map(f => f.id === fileId ? {
      ...f,
      isRestricted: false,
      restrictionReason: null
    } : f))
    try {
      return await apiRequest(`/files/${fileId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isRestricted: false,
          restrictionReason: null,
          actorId: currentUser?.id
        })
      })
    } catch (err) {
      setFiles(prev => prev.map(f => f.id === fileId ? {
        ...f,
        isRestricted: Boolean(previous?.isRestricted),
        restrictionReason: previous?.restrictionReason || null
      } : f))
      alert(err.message || 'No se pudo habilitar el archivo.')
      return null
    }
  }

  const moderationDeleteQuery = (reason) =>
    `?moderation=1&actorId=${encodeURIComponent(currentUser?.id || '')}&reason=${encodeURIComponent(reason)}`

  const adminDeleteFilePermanently = async (fileId, reason) => {
    const cleanReason = (reason || '').trim()
    if (!cleanReason) {
      alert('Debes indicar el motivo de la eliminación.')
      return null
    }
    try {
      const result = await apiRequest(`/files/${fileId}${moderationDeleteQuery(cleanReason)}`, {
        method: 'DELETE'
      })
      setFiles(prev => prev.filter(f => f.id !== fileId))
      setDownloadLinks(prev => prev.filter(l => !(l.targetType === 'file' && l.targetId === fileId)))
      if (result?.notification) addEmailRecord(result.notification)
      return result
    } catch (err) {
      alert(err.message || 'No se pudo eliminar el archivo.')
      return null
    }
  }

  const adminDeleteFolderPermanently = async (folderId, reason) => {
    const cleanReason = (reason || '').trim()
    if (!cleanReason) {
      alert('Debes indicar el motivo de la eliminación.')
      return null
    }
    try {
      // El servidor elimina la carpeta, sus subcarpetas, archivos y enlaces en una sola operación
      const result = await apiRequest(`/folders/${folderId}${moderationDeleteQuery(cleanReason)}`, {
        method: 'DELETE'
      })
      const folderIdsToDelete = result?.deletedFolders || getAllDescendantFolderIds(folderId)
      const fileIds = result?.deletedFiles || files.filter(f => folderIdsToDelete.includes(f.folderId)).map(f => f.id)

      setFolders(prev => prev.filter(f => !folderIdsToDelete.includes(f.id)))
      setFiles(prev => prev.filter(f => !fileIds.includes(f.id)))
      setDownloadLinks(prev => prev.filter(l => {
        if (l.targetType === 'folder' && folderIdsToDelete.includes(l.targetId)) return false
        if (l.targetType === 'file' && fileIds.includes(l.targetId)) return false
        return true
      }))
      if (currentFolderId && folderIdsToDelete.includes(currentFolderId)) {
        setCurrentFolderId(null)
      }
      if (result?.notification) addEmailRecord(result.notification)
      return result
    } catch (err) {
      alert(err.message || 'No se pudo eliminar la carpeta.')
      return null
    }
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
        adminRestrictFolder,
        adminUnrestrictFolder,
        getRestrictedAncestor,
        getFileRestrictionState,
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
