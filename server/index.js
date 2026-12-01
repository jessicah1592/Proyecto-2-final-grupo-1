import express from 'express'
import cors from 'cors'
import { initDatabase, queryAll, queryOne, runStatement, saveDatabase } from './db.js'

const app = express()
const port = process.env.PORT || 5000

app.use(cors())
app.use(express.json({ limit: '100mb' }))

const mapUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  password: u.password,
  role: u.role,
  bio: u.bio,
  avatar: u.avatar,
  plan: u.plan,
  storageLimit: Number(u.storage_limit),
  isVerified: Boolean(u.is_verified),
  verificationToken: u.verification_token,
  resetToken: u.reset_token,
  isBlocked: Boolean(u.is_blocked),
  createdAt: u.created_at
})

const mapFolder = (f) => ({
  id: f.id,
  userId: f.user_id,
  name: f.name,
  parentId: f.parent_id,
  color: f.color,
  isDeleted: Boolean(f.is_deleted),
  deletedAt: f.deleted_at,
  createdAt: f.created_at
})

const mapFile = (f) => ({
  id: f.id,
  userId: f.user_id,
  folderId: f.folder_id,
  name: f.name,
  size: Number(f.size),
  type: f.type,
  mimeType: f.mime_type,
  url: f.url,
  content: f.content,
  isDeleted: Boolean(f.is_deleted),
  deletedAt: f.deleted_at,
  isRestricted: Boolean(f.is_restricted),
  restrictionReason: f.restriction_reason,
  downloadsCount: Number(f.downloads_count),
  createdAt: f.created_at
})

const mapLink = (l) => ({
  id: l.id,
  userId: l.user_id,
  targetType: l.target_type,
  targetId: l.target_id,
  title: l.title,
  token: l.token,
  password: l.password,
  includePasswordInUrl: Boolean(l.include_password_in_url),
  expiresAt: l.expires_at,
  downloadsCount: Number(l.downloads_count),
  createdAt: l.created_at
})

const mapMessage = (m) => ({
  id: m.id,
  senderId: m.sender_id,
  senderName: m.sender_name,
  senderAvatar: m.sender_avatar,
  channelId: m.channel_id,
  text: m.text,
  isModerated: Boolean(m.is_moderated),
  createdAt: m.created_at
})

const mapEmail = (e) => ({
  id: e.id,
  to: e.to_email,
  from: e.from_email,
  subject: e.subject,
  type: e.type,
  body: e.body,
  token: e.token,
  actionUrl: e.action_url,
  isRead: Boolean(e.is_read),
  sentAt: e.sent_at
})

app.get('/api/health', (req, res) => {
  res.json({ ok: true, storage: 'sqlite' })
})

app.get('/api/users', (req, res) => {
  const rows = queryAll('SELECT * FROM users')
  res.json(rows.map(mapUser))
})

app.post('/api/users', (req, res) => {
  const u = req.body
  runStatement(
    `INSERT INTO users (id, name, email, password, role, bio, avatar, plan, storage_limit, is_verified, verification_token, reset_token, is_blocked, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      u.id,
      u.name,
      u.email,
      u.password,
      u.role || 'user',
      u.bio || '',
      u.avatar || '',
      u.plan || 'free',
      u.storageLimit,
      u.isVerified ? 1 : 0,
      u.verificationToken || null,
      u.resetToken || null,
      u.isBlocked ? 1 : 0,
      u.createdAt
    ]
  )
  res.json(u)
})

app.patch('/api/users/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM users WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' })

  const mapped = { ...mapUser(existing), ...req.body }
  runStatement(
    `UPDATE users SET name = ?, email = ?, password = ?, role = ?, bio = ?, avatar = ?, plan = ?, storage_limit = ?, is_verified = ?, verification_token = ?, reset_token = ?, is_blocked = ? WHERE id = ?`,
    [
      mapped.name,
      mapped.email,
      mapped.password,
      mapped.role,
      mapped.bio || '',
      mapped.avatar || '',
      mapped.plan,
      mapped.storageLimit,
      mapped.isVerified ? 1 : 0,
      mapped.verificationToken || null,
      mapped.resetToken || null,
      mapped.isBlocked ? 1 : 0,
      id
    ]
  )
  res.json(mapped)
})

app.get('/api/session', (req, res) => {
  const row = queryOne('SELECT value FROM settings WHERE key = ?', ['current_user_id'])
  const userId = row ? JSON.parse(row.value) : null
  res.json({ currentUserId: userId })
})

app.put('/api/session', (req, res) => {
  const { currentUserId } = req.body
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['current_user_id', JSON.stringify(currentUserId || null)]
  )
  res.json({ currentUserId: currentUserId || null })
})

app.get('/api/folders', (req, res) => {
  const rows = queryAll('SELECT * FROM folders ORDER BY created_at DESC')
  res.json(rows.map(mapFolder))
})

app.post('/api/folders', (req, res) => {
  const f = req.body
  runStatement(
    `INSERT INTO folders (id, user_id, name, parent_id, color, is_deleted, deleted_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      f.id,
      f.userId,
      f.name,
      f.parentId || null,
      f.color || '#6366f1',
      f.isDeleted ? 1 : 0,
      f.deletedAt || null,
      f.createdAt
    ]
  )
  res.json(f)
})

app.patch('/api/folders/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM folders WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Carpeta no encontrada' })

  const mapped = { ...mapFolder(existing), ...req.body }
  runStatement(
    `UPDATE folders SET name = ?, parent_id = ?, color = ?, is_deleted = ?, deleted_at = ? WHERE id = ?`,
    [
      mapped.name,
      mapped.parentId || null,
      mapped.color || '#6366f1',
      mapped.isDeleted ? 1 : 0,
      mapped.deletedAt || null,
      id
    ]
  )
  res.json(mapped)
})

app.delete('/api/folders/:id', (req, res) => {
  runStatement('DELETE FROM folders WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.get('/api/files', (req, res) => {
  const rows = queryAll('SELECT * FROM files ORDER BY created_at DESC')
  res.json(rows.map(mapFile))
})

app.post('/api/files', (req, res) => {
  const f = req.body
  runStatement(
    `INSERT INTO files (id, user_id, folder_id, name, size, type, mime_type, url, content, is_deleted, deleted_at, is_restricted, restriction_reason, downloads_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      f.id,
      f.userId,
      f.folderId || null,
      f.name,
      f.size || 0,
      f.type,
      f.mimeType || 'application/octet-stream',
      f.url || null,
      f.content || null,
      f.isDeleted ? 1 : 0,
      f.deletedAt || null,
      f.isRestricted ? 1 : 0,
      f.restrictionReason || null,
      f.downloadsCount || 0,
      f.createdAt
    ]
  )
  res.json(f)
})

app.patch('/api/files/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM files WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Archivo no encontrado' })

  const mapped = { ...mapFile(existing), ...req.body }
  runStatement(
    `UPDATE files SET folder_id = ?, name = ?, is_deleted = ?, deleted_at = ?, is_restricted = ?, restriction_reason = ?, downloads_count = ? WHERE id = ?`,
    [
      mapped.folderId || null,
      mapped.name,
      mapped.isDeleted ? 1 : 0,
      mapped.deletedAt || null,
      mapped.isRestricted ? 1 : 0,
      mapped.restrictionReason || null,
      mapped.downloadsCount || 0,
      id
    ]
  )
  res.json(mapped)
})

app.delete('/api/files/:id', (req, res) => {
  runStatement('DELETE FROM files WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.get('/api/download-links', (req, res) => {
  const rows = queryAll('SELECT * FROM download_links ORDER BY created_at DESC')
  res.json(rows.map(mapLink))
})

app.post('/api/download-links', (req, res) => {
  const l = req.body
  runStatement(
    `INSERT INTO download_links (id, user_id, target_type, target_id, title, token, password, include_password_in_url, expires_at, downloads_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      l.id,
      l.userId,
      l.targetType,
      l.targetId,
      l.title,
      l.token,
      l.password || null,
      l.includePasswordInUrl ? 1 : 0,
      l.expiresAt || null,
      l.downloadsCount || 0,
      l.createdAt
    ]
  )
  res.json(l)
})

app.patch('/api/download-links/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM download_links WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Enlace no encontrado' })

  const mapped = { ...mapLink(existing), ...req.body }
  runStatement(
    `UPDATE download_links SET downloads_count = ? WHERE id = ?`,
    [mapped.downloadsCount || 0, id]
  )
  res.json(mapped)
})

app.delete('/api/download-links/:id', (req, res) => {
  runStatement('DELETE FROM download_links WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.delete('/api/download-links/by-target/:targetId', (req, res) => {
  runStatement('DELETE FROM download_links WHERE target_id = ?', [req.params.targetId])
  res.json({ deleted: true })
})

app.get('/api/chat-messages', (req, res) => {
  const rows = queryAll('SELECT * FROM chat_messages ORDER BY created_at ASC')
  res.json(rows.map(mapMessage))
})

app.post('/api/chat-messages', (req, res) => {
  const m = req.body
  runStatement(
    `INSERT INTO chat_messages (id, sender_id, sender_name, sender_avatar, channel_id, text, is_moderated, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      m.id,
      m.senderId,
      m.senderName,
      m.senderAvatar || '',
      m.channelId || 'general',
      m.text,
      m.isModerated ? 1 : 0,
      m.createdAt
    ]
  )
  res.json(m)
})

app.patch('/api/chat-messages/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM chat_messages WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Mensaje no encontrado' })

  const mapped = { ...mapMessage(existing), ...req.body }
  runStatement(
    `UPDATE chat_messages SET is_moderated = ?, text = ? WHERE id = ?`,
    [mapped.isModerated ? 1 : 0, mapped.text, id]
  )
  res.json(mapped)
})

app.delete('/api/chat-messages/:id', (req, res) => {
  runStatement('DELETE FROM chat_messages WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.get('/api/emails', (req, res) => {
  const rows = queryAll('SELECT * FROM emails ORDER BY sent_at DESC')
  res.json(rows.map(mapEmail))
})

app.post('/api/emails', (req, res) => {
  const e = req.body
  runStatement(
    `INSERT INTO emails (id, to_email, from_email, subject, type, body, token, action_url, is_read, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      e.id,
      e.to,
      e.from,
      e.subject,
      e.type,
      e.body,
      e.token || null,
      e.actionUrl || null,
      e.isRead ? 1 : 0,
      e.sentAt
    ]
  )
  res.json(e)
})

app.patch('/api/emails/:id', (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM emails WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Correo no encontrado' })

  const mapped = { ...mapEmail(existing), ...req.body }
  runStatement('UPDATE emails SET is_read = ? WHERE id = ?', [mapped.isRead ? 1 : 0, id])
  res.json(mapped)
})

app.delete('/api/emails/:id', (req, res) => {
  runStatement('DELETE FROM emails WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.delete('/api/emails', (req, res) => {
  runStatement('DELETE FROM emails')
  saveDatabase()
  res.json({ cleared: true })
})

app.get('/api/email-config', (req, res) => {
  const row = queryOne('SELECT value FROM settings WHERE key = ?', ['email_service_config'])
  res.json(row ? JSON.parse(row.value) : { serviceId: '', templateId: '', publicKey: '' })
})

app.put('/api/email-config', (req, res) => {
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['email_service_config', JSON.stringify(req.body)]
  )
  res.json(req.body)
})

app.get('/api/proxy-download', async (req, res) => {
  const { url, filename } = req.query
  if (!url || typeof url !== 'string' || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return res.status(400).json({ error: 'URL inválida para descarga' })
  }

  try {
    const upstream = await fetch(url)
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: `El origen devolvió estado ${upstream.status}` })
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream'
    const safeName = String(filename || 'archivo').replace(/["\r\n]/g, '')
    const arrayBuffer = await upstream.arrayBuffer()

    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`)
    res.send(Buffer.from(arrayBuffer))
  } catch (error) {
    res.status(502).json({ error: 'No se pudo descargar el archivo desde el origen remoto.' })
  }
})

initDatabase().then(() => {
  app.listen(port, () => {
    console.log(`CloudBox SQLite API corriendo en http://localhost:${port}`)
  })
})
