export const formatBytes = (bytes, decimals = 2) => {
  if (!bytes || bytes === 0) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

export const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('es-HN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}

export const getFileExtension = (filename) => {
  if (!filename) return ''
  const parts = filename.split('.')
  return parts.length > 1 ? parts.pop().toLowerCase() : ''
}

export const getFileType = (filename, mimeType = '') => {
  const ext = getFileExtension(filename)
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext) || mimeType.startsWith('image/')) {
    return 'image'
  }
  if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(ext) || mimeType.startsWith('audio/')) {
    return 'audio'
  }
  if (['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(ext) || mimeType.startsWith('video/')) {
    return 'video'
  }
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    return 'pdf'
  }
  if (['txt', 'md', 'json', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'sql', 'py', 'java', 'c', 'cpp'].includes(ext) || mimeType.startsWith('text/')) {
    return 'document-text'
  }
  if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'csv'].includes(ext)) {
    return 'document-office'
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return 'archive'
  }
  return 'other'
}

export const generateId = () => {
  return 'id_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36)
}

export const generateToken = (length = 12) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

const triggerAnchorDownload = (href, filename, openInNewTab = false) => {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  if (openInNewTab) {
    a.target = '_blank'
    a.rel = 'noreferrer'
  }
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

export const downloadBlob = async (
  content,
  filename,
  mimeType = 'application/octet-stream',
  { shareToken = '', pwd = '' } = {}
) => {
  if (!content) {
    alert('El archivo no tiene contenido disponible para descargar.')
    return
  }

  if (typeof content === 'string' && content.startsWith('data:')) {
    triggerAnchorDownload(content, filename)
    return
  }

  if (typeof content === 'string' && (content.startsWith('http://') || content.startsWith('https://'))) {
    try {
      let proxyUrl = `/api/proxy-download?url=${encodeURIComponent(content)}&filename=${encodeURIComponent(filename)}`
      if (shareToken) {
        proxyUrl += `&shareToken=${encodeURIComponent(shareToken)}`
        if (pwd) proxyUrl += `&pwd=${encodeURIComponent(pwd)}`
      }
      const proxyRes = await fetch(proxyUrl, { credentials: 'include' })
      if (proxyRes.ok) {
        const blob = await proxyRes.blob()
        const objectUrl = URL.createObjectURL(blob)
        triggerAnchorDownload(objectUrl, filename)
        URL.revokeObjectURL(objectUrl)
        return
      }
      if (proxyRes.status !== 404) {
        throw new Error(`No se pudo descargar el archivo (código ${proxyRes.status}).`)
      }
      try {
        const directRes = await fetch(content)
        if (!directRes.ok) {
          throw new Error(`No se pudo descargar el archivo (código ${directRes.status}).`)
        }
        const blob = await directRes.blob()
        const objectUrl = URL.createObjectURL(blob)
        triggerAnchorDownload(objectUrl, filename)
        URL.revokeObjectURL(objectUrl)
      } catch (corsErr) {
        triggerAnchorDownload(content, filename, true)
      }
    } catch (error) {
      alert(error.message || 'Error al descargar el archivo.')
    }
    return
  }

  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  triggerAnchorDownload(url, filename)
  URL.revokeObjectURL(url)
}

export const stopMediaElement = (mediaEl) => {
  if (!mediaEl) return
  mediaEl.pause()
  mediaEl.currentTime = 0
  mediaEl.removeAttribute('src')
  const sources = mediaEl.querySelectorAll('source')
  sources.forEach((source) => source.removeAttribute('src'))
  mediaEl.load()
}

export const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=256&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=256&q=80'
]