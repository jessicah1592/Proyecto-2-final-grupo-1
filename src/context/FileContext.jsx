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
