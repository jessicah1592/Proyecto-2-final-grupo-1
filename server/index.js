import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import nodemailer from 'nodemailer'
import bcrypt from 'bcryptjs'
import { initDatabase, queryAll, queryOne, runStatement, saveDatabase } from './db.js'
import { isValidFullName } from '../src/utils/validation.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const loadEnvFile = () => {
  const envPath = path.resolve(__dirname, '..', '.env')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue
    const key = trimmed.slice(0, eqIndex).trim()
    let val = trimmed.slice(eqIndex + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

loadEnvFile()

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const buildEmailHtml = ({ subject, body, token, actionUrl, type, originalRecipient, includeLogo }) => {
  const actionLabel = type === 'PASSWORD_RESET' ? 'Restablecer Contraseña' : 'Confirmar Mi Cuenta'
  return `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;">
      <div style="background:#4f46e5;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0;">
        ${includeLogo ? `
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td><img src="cid:cloudbox-logo" alt="Logo de CloudBox" width="56" height="56" style="display:block;background:#ffffff;border-radius:10px;" /></td>
              <td style="padding-left:14px;vertical-align:middle;">
                <h2 style="margin:0;font-size:20px;">CloudBox Security</h2>
                <p style="margin:4px 0 0;font-size:12px;opacity:0.9;">${escapeHtml(subject)}</p>
              </td>
            </tr>
          </table>
        ` : `
          <h2 style="margin:0;font-size:20px;">CloudBox Security</h2>
          <p style="margin:4px 0 0;font-size:12px;opacity:0.9;">${escapeHtml(subject)}</p>
        `}
      </div>
      <div style="background:#ffffff;padding:24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;">
        ${originalRecipient ? `<p style="background:#eef2ff;color:#3730a3;padding:8px 12px;border-radius:8px;font-size:12px;margin-top:0;"><strong>Cuenta de prueba registrada:</strong> ${escapeHtml(originalRecipient)}</p>` : ''}
        <p style="color:#334155;font-size:14px;line-height:1.6;margin-top:0;white-space:pre-line;">${escapeHtml(body)}</p>
        ${token ? `
          <div style="margin:20px 0;padding:16px;background:#eef2ff;border:1px solid #c7d2fe;border-radius:10px;text-align:center;">
            <span style="display:block;font-size:11px;color:#4f46e5;font-weight:bold;text-transform:uppercase;">Código de verificación</span>
            <strong style="font-size:28px;letter-spacing:6px;color:#312e81;font-family:monospace;">${escapeHtml(token)}</strong>
          </div>
        ` : ''}
        ${actionUrl ? `
          <div style="text-align:center;margin:24px 0 12px;">
            <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 24px;border-radius:10px;">
              ${actionLabel}
            </a>
          </div>
          <p style="color:#64748b;font-size:11px;word-break:break-all;">Si el botón no funciona, copia este enlace en tu navegador:<br/>${escapeHtml(actionUrl)}</p>
        ` : ''}
      </div>
    </div>
  `
}

const sendViaGmail = async ({ to, subject, html, includeLogo }) => {
  const gmailUser = (process.env.GMAIL_USER || '').trim()
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim()

  if (!gmailUser || !gmailPass || gmailUser === 'tu_correo@gmail.com' || gmailPass.includes('xxxx')) {
    return {
      ok: false,
      from: gmailUser || 'CloudBox Gmail',
      note: 'Configura GMAIL_USER y GMAIL_APP_PASSWORD en el archivo .env para enviar correos reales vía Gmail.'
    }
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass
      }
    })

    const info = await transporter.sendMail({
      from: `CloudBox Security <${gmailUser}>`,
      to,
      subject,
      html,
      attachments: includeLogo
        ? [{
            filename: 'cloudbox-logo.png',
            path: path.resolve(__dirname, '../src/logo.png'),
            cid: 'cloudbox-logo'
          }]
        : []
    })

    return {
      ok: true,
      from: `CloudBox Security <${gmailUser}>`,
      note: `Enviado vía Gmail SMTP (ID: ${info.messageId || 'ok'})`
    }
  } catch (err) {
    return {
      ok: false,
      from: `CloudBox Security <${gmailUser}>`,
      note: err.message || 'Error al enviar el correo con Gmail SMTP.'
    }
  }
}

const GENERIC_FORGOT_PASSWORD_MESSAGE =
  'Si el correo electrónico está registrado en nuestra plataforma, recibirás un enlace para restablecer tu contraseña en unos minutos.'

const hashResetToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken || '').trim()).digest('hex')

const resolveFrontendBaseUrl = (origin) => {
  const configured = (process.env.FRONTEND_URL || '').trim()
  const fallback = (origin || '').trim() || 'http://localhost:3000'
  return (configured || fallback).replace(/\/+$/, '')
}

const dispatchAndStoreEmail = async ({
  id,
  to,
  subject,
  type,
  body,
  token,
  actionUrl,
  sentAt,
  redactStoredSecrets = false
}) => {
  const includeLogo = type === 'VERIFICATION'
  const html = buildEmailHtml({ subject, body, token, actionUrl, type, includeLogo })
  const gmailResult = await sendViaGmail({ to, subject, html, includeLogo })

  if (!gmailResult.ok) {
    console.warn(`[Mail][${type}] No se pudo enviar correo a ${to}: ${gmailResult.note}`)
  }

  const storedBody = redactStoredSecrets
    ? 'Se procesó una solicitud de restablecimiento de contraseña. Por seguridad, el enlace solo se envía al correo electrónico del usuario.'
    : body

  const record = {
    id: id || `email_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    to,
    from: gmailResult.from,
    subject,
    type,
    body: storedBody,
    token: redactStoredSecrets ? null : (token || null),
    actionUrl: redactStoredSecrets ? null : (actionUrl || null),
    deliveryStatus: gmailResult.ok ? 'sent' : 'error',
    deliveryNote: gmailResult.note,
    isRead: false,
    sentAt: sentAt || new Date().toISOString()
  }

  runStatement(
    `INSERT INTO emails (id, to_email, from_email, subject, type, body, token, action_url, delivery_status, delivery_note, is_read, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.to,
      record.from,
      record.subject,
      record.type,
      record.body,
      record.token,
      record.actionUrl,
      record.deliveryStatus,
      record.deliveryNote,
      0,
      record.sentAt
    ]
  )

  return record
}

const app = express()
const port = process.env.PORT || 5000

app.use(cors())
app.use(express.json({ limit: '100mb' }))

const mapUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  bio: u.bio,
  avatar: u.avatar,
  plan: u.plan,
  storageLimit: Number(u.storage_limit),
  isVerified: Boolean(u.is_verified),
  verificationToken: u.verification_token,
  resetToken: u.reset_token,
  isBlocked: Boolean(u.is_blocked),
  failedLoginAttempts: Number(u.failed_login_attempts || 0),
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
  recipientId: m.recipient_id || null,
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
  deliveryStatus: e.delivery_status || 'sent',
  deliveryNote: e.delivery_note || null,
  isRead: Boolean(e.is_read),
  sentAt: e.sent_at
})

app.get('/api/health', (req, res) => {
  res.json({ ok: true, storage: 'sqlite' })
})

const sanitizeUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  bio: u.bio,
  avatar: u.avatar,
  plan: u.plan,
  storageLimit: Number(u.storageLimit ?? u.storage_limit),
  isVerified: Boolean(u.isVerified ?? u.is_verified),
  isBlocked: Boolean(u.isBlocked ?? u.is_blocked),
  failedLoginAttempts: Number(u.failedLoginAttempts ?? u.failed_login_attempts ?? 0),
  createdAt: u.createdAt ?? u.created_at
})

app.get('/api/users', (req, res) => {
  const rows = queryAll('SELECT * FROM users')
  res.json(rows.map(u => sanitizeUser(mapUser(u))))
})

app.post('/api/auth/register', async (req, res) => {
  const { id, name, email, password, bio, avatar, origin } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const existing = queryOne('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (existing) {
    return res.status(400).json({ error: 'Ya existe una cuenta registrada con este correo electrónico.' })
  }
  if (!isValidFullName(String(name || '').trim())) {
    return res.status(400).json({ error: 'El nombre solo puede contener letras, guiones (-), guiones bajos (_), puntos (.) y espacios.' })
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres.' })
  }

  const hashedPassword = await bcrypt.hash(String(password), 10)
  const verificationToken = Math.floor(100000 + Math.random() * 900000).toString()
  const createdAt = new Date().toISOString()
  const userId = id || `id_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`
  const cleanName = String(name || '').trim()
  const cleanBio = bio ? String(bio).trim() : 'Usuario activo de CloudBox.'
  const cleanAvatar = avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80'

  runStatement(
    `INSERT INTO users (id, name, email, password, role, bio, avatar, plan, storage_limit, is_verified, verification_token, reset_token, is_blocked, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      cleanName,
      normalizedEmail,
      hashedPassword,
      'user',
      cleanBio,
      cleanAvatar,
      'free',
      5368709120,
      0,
      verificationToken,
      null,
      0,
      createdAt
    ]
  )

  const baseUrl = origin || 'http://localhost:3000'
  const emailRecord = await dispatchAndStoreEmail({
    to: normalizedEmail,
    subject: 'Confirma tu cuenta de CloudBox',
    type: 'VERIFICATION',
    body: `Hola ${cleanName}, gracias por registrarte en CloudBox. Tu código de verificación es: ${verificationToken}. También puedes hacer clic en el enlace adjunto para activar tu cuenta y comenzar a subir archivos.`,
    token: verificationToken,
    actionUrl: `${baseUrl}?verify=${verificationToken}&email=${encodeURIComponent(normalizedEmail)}`
  })

  const createdRow = queryOne('SELECT * FROM users WHERE id = ?', [userId])
  res.json({ user: sanitizeUser(mapUser(createdRow)), emailRecord })
})

app.post('/api/auth/verify', (req, res) => {
  const { email, token } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(404).json({ error: 'Usuario no encontrado.' })
  }
  if (!userRow.verification_token || userRow.verification_token !== String(token || '').trim()) {
    return res.status(400).json({ error: 'Código de confirmación inválido o expirado.' })
  }

  runStatement(
    'UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?',
    [userRow.id]
  )
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['current_user_id', JSON.stringify(userRow.id)]
  )

  const updatedRow = queryOne('SELECT * FROM users WHERE id = ?', [userRow.id])
  res.json({ user: sanitizeUser(mapUser(updatedRow)) })
})

app.post('/api/auth/resend-verification', async (req, res) => {
  const { email, origin } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(404).json({ error: 'Usuario no encontrado.' })
  }

  const newToken = Math.floor(100000 + Math.random() * 900000).toString()
  runStatement('UPDATE users SET verification_token = ? WHERE id = ?', [newToken, userRow.id])

  const baseUrl = origin || 'http://localhost:3000'
  const emailRecord = await dispatchAndStoreEmail({
    to: userRow.email,
    subject: 'Nuevo código de confirmación CloudBox',
    type: 'VERIFICATION',
    body: `Hola ${userRow.name}, solicitaste reenviar tu confirmación de cuenta. Tu código es: ${newToken}.`,
    token: newToken,
    actionUrl: `${baseUrl}?verify=${newToken}&email=${encodeURIComponent(userRow.email)}`
  })

  res.json({ emailRecord })
})

const MAX_FAILED_LOGIN_ATTEMPTS = 3
const BLOCKED_ACCOUNT_LOGIN_MESSAGE =
  'Esta cuenta está bloqueada. Contacta al soporte técnico para recibir ayuda.'

const getStoredSessionUserId = () => {
  const row = queryOne('SELECT value FROM settings WHERE key = ?', ['current_user_id'])
  if (!row || !row.value) return null
  try {
    return JSON.parse(row.value)
  } catch (e) {
    return null
  }
}

const clearStoredSessionIfMatches = (userId) => {
  const activeId = getStoredSessionUserId()
  if (activeId && activeId === userId) {
    runStatement(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      ['current_user_id', JSON.stringify(null)]
    )
    return true
  }
  return false
}

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(401).json({ error: 'Correo electrónico o contraseña incorrectos.' })
  }

  if (userRow.is_blocked) {
    clearStoredSessionIfMatches(userRow.id)
    return res.status(403).json({
      error: BLOCKED_ACCOUNT_LOGIN_MESSAGE,
      isBlocked: true
    })
  }

  const passwordValid = await bcrypt.compare(String(password || ''), String(userRow.password || ''))
  if (!passwordValid) {
    const nextAttempts = Number(userRow.failed_login_attempts || 0) + 1
    if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
      runStatement(
        'UPDATE users SET failed_login_attempts = ?, is_blocked = 1 WHERE id = ?',
        [nextAttempts, userRow.id]
      )
      clearStoredSessionIfMatches(userRow.id)
      return res.status(403).json({
        error: `Tu cuenta ha sido bloqueada tras ${MAX_FAILED_LOGIN_ATTEMPTS} intentos fallidos de inicio de sesión. Contacta al soporte técnico para desbloquearla.`,
        isBlocked: true,
        failedLoginAttempts: nextAttempts,
        remainingAttempts: 0
      })
    }

    const remainingAttempts = MAX_FAILED_LOGIN_ATTEMPTS - nextAttempts
    runStatement(
      'UPDATE users SET failed_login_attempts = ? WHERE id = ?',
      [nextAttempts, userRow.id]
    )
    return res.status(401).json({
      error: `Correo electrónico o contraseña incorrectos. Te ${remainingAttempts === 1 ? 'queda 1 intento restante' : `quedan ${remainingAttempts} intentos restantes`} antes de que tu cuenta sea bloqueada.`,
      failedLoginAttempts: nextAttempts,
      remainingAttempts
    })
  }

  if (!userRow.is_verified) {
    return res.status(403).json({
      error: 'Debes confirmar tu cuenta por correo electrónico antes de ingresar.',
      requiresVerification: true,
      email: userRow.email
    })
  }

  if (Number(userRow.failed_login_attempts || 0) !== 0) {
    runStatement('UPDATE users SET failed_login_attempts = 0 WHERE id = ?', [userRow.id])
  }

  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['current_user_id', JSON.stringify(userRow.id)]
  )

  res.json({ user: sanitizeUser(mapUser({ ...userRow, failed_login_attempts: 0 })) })
})

app.post('/api/auth/forgot-password', async (req, res) => {
  const { email, origin } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()

  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Ingresa un correo electrónico válido.' })
  }

  const userRow = queryOne('SELECT id, name, email, is_blocked FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow || userRow.is_blocked) {
    return res.json({ ok: true, message: GENERIC_FORGOT_PASSWORD_MESSAGE })
  }

  const rawResetToken = crypto.randomBytes(32).toString('hex')
  const hashedResetToken = hashResetToken(rawResetToken)

  runStatement(
    `UPDATE users
     SET reset_token = ?, reset_token_expires_at = datetime('now', '+1 hour')
     WHERE id = ?`,
    [hashedResetToken, userRow.id]
  )

  const baseUrl = resolveFrontendBaseUrl(origin)
  const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(rawResetToken)}`

  await dispatchAndStoreEmail({
    to: userRow.email,
    subject: 'Restablecimiento de contraseña CloudBox',
    type: 'PASSWORD_RESET',
    body: `Hola ${userRow.name}, recibimos una solicitud para restablecer tu contraseña. Haz clic en el siguiente botón para crear una nueva contraseña. Este enlace es válido por 1 hora y solo puede usarse una vez. Si no realizaste esta solicitud, puedes ignorar este correo.`,
    token: null,
    actionUrl: resetUrl,
    redactStoredSecrets: true
  })

  res.json({ ok: true, message: GENERIC_FORGOT_PASSWORD_MESSAGE })
})

app.get('/api/auth/reset-password/validate', (req, res) => {
  const rawToken = String(req.query.token || '').trim()
  if (!rawToken) {
    return res.status(400).json({ valid: false, error: 'El enlace de restablecimiento no incluye un token válido.' })
  }

  const hashedToken = hashResetToken(rawToken)
  const userRow = queryOne(
    `SELECT id, reset_token_expires_at,
            CASE WHEN reset_token_expires_at IS NOT NULL AND reset_token_expires_at > datetime('now') THEN 1 ELSE 0 END AS is_active
     FROM users
     WHERE reset_token = ?`,
    [hashedToken]
  )

  if (!userRow || !userRow.is_active) {
    return res.status(400).json({
      valid: false,
      error: 'El enlace de restablecimiento es inválido o ha expirado. Solicita uno nuevo.'
    })
  }

  res.json({ valid: true })
})

app.post('/api/auth/reset-password', async (req, res) => {
  const { token, newPassword } = req.body
  const rawToken = String(token || '').trim()

  if (!rawToken) {
    return res.status(400).json({ error: 'Token de restablecimiento requerido.' })
  }

  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener mínimo 6 caracteres.' })
  }

  const hashedToken = hashResetToken(rawToken)
  const userRow = queryOne(
    `SELECT id, reset_token_expires_at,
            CASE WHEN reset_token_expires_at IS NOT NULL AND reset_token_expires_at > datetime('now') THEN 1 ELSE 0 END AS is_active
     FROM users
     WHERE reset_token = ?`,
    [hashedToken]
  )

  if (!userRow) {
    return res.status(400).json({ error: 'El enlace de restablecimiento es inválido o ha expirado.' })
  }

  if (!userRow.is_active) {
    runStatement(
      'UPDATE users SET reset_token = NULL, reset_token_expires_at = NULL WHERE id = ?',
      [userRow.id]
    )
    return res.status(400).json({ error: 'El enlace de restablecimiento ha expirado. Solicita uno nuevo.' })
  }

  const hashedPassword = await bcrypt.hash(String(newPassword), 10)
  runStatement(
    'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires_at = NULL, failed_login_attempts = 0, is_blocked = 0 WHERE id = ?',
    [hashedPassword, userRow.id]
  )

  res.json({ ok: true, message: 'Contraseña restablecida con éxito. Ya puedes iniciar sesión.' })
})

app.patch('/api/users/:id', async (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM users WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' })

  const nextPassword = req.body.password
    ? await bcrypt.hash(String(req.body.password), 10)
    : existing.password

  const nextFailedAttempts =
    req.body.isBlocked === false
      ? 0
      : req.body.failedLoginAttempts !== undefined
        ? Number(req.body.failedLoginAttempts)
        : Number(existing.failed_login_attempts || 0)

  const mapped = {
    ...mapUser(existing),
    ...req.body,
    password: nextPassword,
    failedLoginAttempts: nextFailedAttempts
  }
  runStatement(
    `UPDATE users SET name = ?, email = ?, password = ?, role = ?, bio = ?, avatar = ?, plan = ?, storage_limit = ?, is_verified = ?, verification_token = ?, reset_token = ?, is_blocked = ?, failed_login_attempts = ? WHERE id = ?`,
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
      mapped.failedLoginAttempts,
      id
    ]
  )
  const sessionInvalidated = mapped.isBlocked ? clearStoredSessionIfMatches(id) : false
  res.json({ ...sanitizeUser(mapped), sessionInvalidated })
})

app.get('/api/session', (req, res) => {
  const userId = getStoredSessionUserId()
  if (!userId) {
    return res.json({ currentUserId: null })
  }

  const userRow = queryOne('SELECT id, is_blocked FROM users WHERE id = ?', [userId])
  if (!userRow) {
    clearStoredSessionIfMatches(userId)
    return res.json({ currentUserId: null })
  }

  if (userRow.is_blocked) {
    clearStoredSessionIfMatches(userId)
    return res.json({
      currentUserId: null,
      sessionClosedReason: 'account_blocked',
      message: 'Tu sesión se cerró porque tu cuenta fue bloqueada. Contacta al soporte técnico.'
    })
  }

  res.json({ currentUserId: userId })
})

app.put('/api/session', (req, res) => {
  const { currentUserId } = req.body
  if (currentUserId) {
    const userRow = queryOne('SELECT id, is_blocked FROM users WHERE id = ?', [currentUserId])
    if (!userRow) {
      return res.status(404).json({ error: 'Usuario no encontrado.' })
    }
    if (userRow.is_blocked) {
      clearStoredSessionIfMatches(currentUserId)
      return res.status(403).json({
        error: BLOCKED_ACCOUNT_LOGIN_MESSAGE,
        isBlocked: true
      })
    }
  }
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

const isTruthyFlag = (value) => ['1', 'true', 'yes'].includes(String(value || '').toLowerCase())

// Valida que quien ejecuta una acción de moderación sea un administrador activo
const resolveAdminActor = (actorId) => {
  const id = String(actorId || '').trim()
  if (!id) return null
  const actor = queryOne('SELECT id, name, role, is_blocked FROM users WHERE id = ?', [id])
  if (!actor || actor.role !== 'admin' || actor.is_blocked) return null
  return actor
}

// Genera y persiste (y envía por correo) una notificación de moderación al propietario del recurso
const notifyOwnerOfModeration = async ({ ownerId, actor, resourceType, resourceName, action, reason, details = '' }) => {
  const owner = ownerId ? queryOne('SELECT id, name, email FROM users WHERE id = ?', [ownerId]) : null
  if (!owner) return { record: null, skipped: 'owner_not_found' }
  // Si el admin modera un recurso propio no se envía una notificación redundante
  if (actor && owner.id === actor.id) return { record: null, skipped: 'owner_is_actor' }

  const typeLabel = resourceType === 'folder' ? 'carpeta' : 'archivo'
  const typeTitle = resourceType === 'folder' ? 'Carpeta' : 'Archivo'
  const subject = `Moderación CloudBox: ${typeTitle.toLowerCase()} ${action.toLowerCase()}`
  const body = [
    `Hola ${owner.name}, un administrador de CloudBox aplicó una acción de moderación sobre tu ${typeLabel}.`,
    `Recurso: ${resourceName}`,
    `Tipo: ${typeTitle}`,
    `Acción: ${action}`,
    `Motivo: ${reason}`,
    details,
    action === 'Restringido'
      ? 'Mientras el recurso esté restringido no podrá descargarse ni compartirse mediante enlaces públicos.'
      : 'Esta acción es definitiva. Si crees que se trata de un error, contacta al administrador.'
  ].filter(Boolean).join('\n')

  const record = await dispatchAndStoreEmail({
    to: owner.email,
    subject,
    type: 'MODERATION',
    body,
    token: null,
    actionUrl: null
  })
  return { record, skipped: null }
}

const collectFolderTreeIds = (rootId) => {
  const all = queryAll('SELECT id, parent_id FROM folders')
  const ids = [rootId]
  for (let i = 0; i < ids.length; i++) {
    all.forEach(f => {
      if (f.parent_id === ids[i] && !ids.includes(f.id)) ids.push(f.id)
    })
  }
  return ids
}

app.delete('/api/folders/:id', async (req, res) => {
  const { id } = req.params

  if (!isTruthyFlag(req.query.moderation)) {
    runStatement('DELETE FROM folders WHERE id = ?', [id])
    return res.json({ deleted: true })
  }

  // Eliminación definitiva por moderación (solo administradores, con motivo obligatorio)
  const actor = resolveAdminActor(req.query.actorId)
  if (!actor) {
    return res.status(403).json({ error: 'Solo un administrador puede eliminar contenido por moderación.' })
  }
  const reason = String(req.query.reason || '').trim()
  if (!reason) {
    return res.status(400).json({ error: 'Debes indicar el motivo de la eliminación.' })
  }
  const folder = queryOne('SELECT * FROM folders WHERE id = ?', [id])
  if (!folder) return res.status(404).json({ error: 'Carpeta no encontrada' })

  const folderIds = collectFolderTreeIds(id)
  const folderPlaceholders = folderIds.map(() => '?').join(',')
  const containedFiles = queryAll(`SELECT id FROM files WHERE folder_id IN (${folderPlaceholders})`, folderIds)
  const fileIds = containedFiles.map(f => f.id)

  fileIds.forEach(fid => {
    runStatement('DELETE FROM download_links WHERE target_id = ?', [fid])
    runStatement('DELETE FROM files WHERE id = ?', [fid])
  })
  folderIds.forEach(fid => {
    runStatement('DELETE FROM download_links WHERE target_id = ?', [fid])
    runStatement('DELETE FROM folders WHERE id = ?', [fid])
  })

  const details = fileIds.length > 0 || folderIds.length > 1
    ? `Contenido eliminado junto con la carpeta: ${fileIds.length} archivo(s) y ${folderIds.length - 1} subcarpeta(s).`
    : ''
  const { record, skipped } = await notifyOwnerOfModeration({
    ownerId: folder.user_id,
    actor,
    resourceType: 'folder',
    resourceName: folder.name,
    action: 'Eliminado',
    reason,
    details
  })

  res.json({
    deleted: true,
    deletedFolders: folderIds,
    deletedFiles: fileIds,
    notification: record,
    notificationSkipped: skipped
  })
})

// Estado liviano de moderaci\u00f3n (sin contenido de archivos) para sincronizaci\u00f3n peri\u00f3dica del cliente
app.get('/api/files-state', (req, res) => {
  const files = queryAll('SELECT id, is_restricted, restriction_reason FROM files').map(f => ({
    id: f.id,
    isRestricted: Boolean(f.is_restricted),
    restrictionReason: f.restriction_reason || null
  }))
  const folderIds = queryAll('SELECT id FROM folders').map(f => f.id)
  res.json({ files, folderIds })
})

app.get('/api/files', (req, res) => {
  const rows = queryAll('SELECT * FROM files ORDER BY created_at DESC')
  res.json(rows.map(mapFile))
})

app.get('/api/stats/:userId', (req, res) => {
  const { userId } = req.params
  const user = queryOne('SELECT plan, storage_limit FROM users WHERE id = ?', [userId])
  if (!user) return res.status(404).json({ error: 'No se encontró la cuenta solicitada.' })

  const summary = queryOne(
    `SELECT COUNT(*) AS file_count, COALESCE(SUM(size), 0) AS used_bytes
     FROM files WHERE user_id = ? AND is_deleted = 0`,
    [userId]
  )
  const folderCount = queryOne(
    'SELECT COUNT(*) AS count FROM folders WHERE user_id = ? AND is_deleted = 0',
    [userId]
  )
  const linkSummary = queryOne(
    `SELECT COUNT(*) AS link_count, COALESCE(SUM(downloads_count), 0) AS total_downloads
     FROM download_links WHERE user_id = ?`,
    [userId]
  )
  const typeBreakdown = queryAll(
    `SELECT type, COUNT(*) AS count, COALESCE(SUM(size), 0) AS size
     FROM files WHERE user_id = ? AND is_deleted = 0 GROUP BY type`,
    [userId]
  ).map(item => ({
    type: item.type,
    count: Number(item.count),
    size: Number(item.size)
  }))
  const topDownloadedFiles = queryAll(
    `SELECT id, name, size, type, downloads_count AS downloads
     FROM files
     WHERE user_id = ? AND is_deleted = 0 AND downloads_count > 0
     ORDER BY downloads_count DESC, created_at DESC
     LIMIT 5`,
    [userId]
  ).map(file => ({
    id: file.id,
    name: file.name,
    size: Number(file.size),
    type: file.type,
    downloads: Number(file.downloads)
  }))
  const topFolder = queryOne(
    `SELECT folders.id, folders.name, COUNT(files.id) AS file_count
     FROM folders
     LEFT JOIN files
       ON files.folder_id = folders.id
       AND files.user_id = folders.user_id
       AND files.is_deleted = 0
     WHERE folders.user_id = ? AND folders.is_deleted = 0
     GROUP BY folders.id
     ORDER BY file_count DESC, folders.name COLLATE NOCASE ASC
     LIMIT 1`,
    [userId]
  )

  res.json({
    userId,
    plan: user.plan,
    storageLimit: Number(user.storage_limit),
    usedBytes: Number(summary.used_bytes),
    fileCount: Number(summary.file_count),
    folderCount: Number(folderCount.count),
    activeLinks: Number(linkSummary.link_count),
    totalDownloads: Number(linkSummary.total_downloads),
    typeBreakdown,
    topDownloadedFiles,
    topFolder: topFolder
      ? { id: topFolder.id, name: topFolder.name, fileCount: Number(topFolder.file_count) }
      : null
  })
})

app.post('/api/files', (req, res) => {
  const f = req.body || {}
  const size = Number(f.size)
  if (!Number.isSafeInteger(size) || size < 0) {
    return res.status(400).json({ error: 'El tamaño del archivo no es válido.' })
  }

  const owner = queryOne('SELECT storage_limit FROM users WHERE id = ?', [f.userId])
  if (!owner) return res.status(404).json({ error: 'No se encontró la cuenta propietaria del archivo.' })

  const storage = queryOne(
    'SELECT COALESCE(SUM(size), 0) AS used FROM files WHERE user_id = ? AND is_deleted = 0',
    [f.userId]
  )
  const storageUsed = Number(storage?.used || 0)
  const storageLimit = Number(owner.storage_limit)
  if (storageUsed + size > storageLimit) {
    return res.status(409).json({
      error: 'Almacenamiento insuficiente. Libera espacio o amplía tu plan para continuar.',
      storageUsed,
      storageLimit,
      requestedBytes: size
    })
  }

  runStatement(
    `INSERT INTO files (id, user_id, folder_id, name, size, type, mime_type, url, content, is_deleted, deleted_at, is_restricted, restriction_reason, downloads_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      f.id,
      f.userId,
      f.folderId || null,
      f.name,
      size,
      f.type,
      f.mimeType || 'application/octet-stream',
      f.url || null,
      f.content || null,
      0,
      null,
      f.isRestricted ? 1 : 0,
      f.restrictionReason || null,
      f.downloadsCount || 0,
      f.createdAt
    ]
  )
  res.json({ ...f, size, isDeleted: false, deletedAt: null })
})

app.patch('/api/files/:id', async (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM files WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Archivo no encontrado' })

  const { actorId, ...changes } = req.body || {}
  const wasRestricted = Boolean(existing.is_restricted)
  const nextRestricted = changes.isRestricted === undefined ? wasRestricted : Boolean(changes.isRestricted)
  let nextReason = changes.restrictionReason === undefined
    ? existing.restriction_reason || null
    : (String(changes.restrictionReason || '').trim() || null)
  if (nextRestricted && !nextReason) nextReason = 'Restringido por moderación del administrador.'
  if (!nextRestricted) nextReason = null

  const restrictionChanged =
    nextRestricted !== wasRestricted ||
    (nextRestricted && nextReason !== (existing.restriction_reason || null))

  // Solo un administrador puede restringir o habilitar archivos
  const actor = restrictionChanged ? resolveAdminActor(actorId) : null
  if (restrictionChanged && !actor) {
    return res.status(403).json({ error: 'Solo un administrador puede restringir o habilitar archivos.' })
  }

  // Un archivo restringido no puede registrar nuevas descargas (directas ni por enlace público)
  if (
    wasRestricted &&
    nextRestricted &&
    changes.downloadsCount !== undefined &&
    Number(changes.downloadsCount) > Number(existing.downloads_count || 0)
  ) {
    return res.status(403).json({
      error: `Descarga bloqueada: archivo restringido por moderación. Motivo: ${existing.restriction_reason || 'Contenido sujeto a moderación.'}`,
      isRestricted: true,
      restrictionReason: existing.restriction_reason || null
    })
  }

  const mapped = {
    ...mapFile(existing),
    ...changes,
    isRestricted: nextRestricted,
    restrictionReason: nextReason
  }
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

  let notification = null
  let notificationSkipped = null
  if (restrictionChanged && nextRestricted) {
    const result = await notifyOwnerOfModeration({
      ownerId: existing.user_id,
      actor,
      resourceType: 'file',
      resourceName: existing.name,
      action: 'Restringido',
      reason: nextReason
    })
    notification = result.record
    notificationSkipped = result.skipped
  }

  res.json({ ...mapped, notification, notificationSkipped })
})

app.delete('/api/files/:id', async (req, res) => {
  const { id } = req.params

  if (!isTruthyFlag(req.query.moderation)) {
    runStatement('DELETE FROM files WHERE id = ?', [id])
    return res.json({ deleted: true })
  }

  // Eliminación definitiva por moderación (solo administradores, con motivo obligatorio)
  const actor = resolveAdminActor(req.query.actorId)
  if (!actor) {
    return res.status(403).json({ error: 'Solo un administrador puede eliminar contenido por moderación.' })
  }
  const reason = String(req.query.reason || '').trim()
  if (!reason) {
    return res.status(400).json({ error: 'Debes indicar el motivo de la eliminación.' })
  }
  const file = queryOne('SELECT * FROM files WHERE id = ?', [id])
  if (!file) return res.status(404).json({ error: 'Archivo no encontrado' })

  runStatement('DELETE FROM download_links WHERE target_id = ?', [id])
  runStatement('DELETE FROM files WHERE id = ?', [id])

  const { record, skipped } = await notifyOwnerOfModeration({
    ownerId: file.user_id,
    actor,
    resourceType: 'file',
    resourceName: file.name,
    action: 'Eliminado',
    reason
  })

  res.json({ deleted: true, notification: record, notificationSkipped: skipped })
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

  // Un enlace público a un archivo restringido no puede registrar descargas
  if (existing.target_type === 'file') {
    const target = queryOne('SELECT name, is_restricted, restriction_reason FROM files WHERE id = ?', [existing.target_id])
    if (target && target.is_restricted) {
      return res.status(403).json({
        error: `Descarga bloqueada: "${target.name}" está restringido por moderación. Motivo: ${target.restriction_reason || 'Contenido sujeto a moderación.'}`,
        isRestricted: true,
        restrictionReason: target.restriction_reason || null
      })
    }
  }

  const mapped = { ...mapLink(existing), ...req.body }
  runStatement(
    `UPDATE download_links SET downloads_count = ? WHERE id = ?`,
    [mapped.downloadsCount || 0, id]
  )
  res.json(mapped)
})

app.post('/api/download-links/:id/record-download', (req, res) => {
  const { id } = req.params
  const link = queryOne('SELECT * FROM download_links WHERE id = ?', [id])
  if (!link) return res.status(404).json({ error: 'Enlace no encontrado' })

  const fileId = link.target_type === 'file'
    ? link.target_id
    : link.target_type === 'folder'
      ? String(req.body?.fileId || '')
      : ''
  if (!fileId) return res.status(400).json({ error: 'El enlace no corresponde a un archivo o carpeta válido.' })

  const file = queryOne(
    `SELECT id, name, folder_id, is_restricted, restriction_reason
     FROM files WHERE id = ? AND user_id = ? AND is_deleted = 0`,
    [fileId, link.user_id]
  )
  if (!file || (link.target_type === 'file' && file.id !== link.target_id) ||
      (link.target_type === 'folder' && file.folder_id !== link.target_id)) {
    return res.status(404).json({ error: 'El archivo no está disponible mediante este enlace.' })
  }
  if (file.is_restricted) {
    return res.status(403).json({
      error: `Descarga bloqueada: "${file.name}" está restringido por moderación. Motivo: ${file.restriction_reason || 'Contenido sujeto a moderación.'}`,
      isRestricted: true,
      restrictionReason: file.restriction_reason || null
    })
  }

  runStatement('UPDATE download_links SET downloads_count = downloads_count + 1 WHERE id = ?', [id])
  runStatement('UPDATE files SET downloads_count = downloads_count + 1 WHERE id = ?', [fileId])

  const updatedLink = queryOne('SELECT downloads_count FROM download_links WHERE id = ?', [id])
  const updatedFile = queryOne('SELECT downloads_count FROM files WHERE id = ?', [fileId])
  res.json({
    linkId: id,
    downloadsCount: Number(updatedLink.downloads_count),
    fileId,
    fileDownloads: Number(updatedFile.downloads_count)
  })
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
  const userId = String(req.query.userId || '').trim()
  const withUserId = String(req.query.withUserId || '').trim()

  // Sin filtros: vista de moderación del administrador (todos los mensajes)
  if (!userId && !withUserId) {
    const rows = queryAll('SELECT * FROM chat_messages ORDER BY created_at ASC')
    return res.json(rows.map(mapMessage))
  }

  const requester = userId ? queryOne('SELECT id, role FROM users WHERE id = ?', [userId]) : null
  if (userId && !requester) {
    return res.status(404).json({ error: 'Usuario no encontrado.' })
  }

  let rows
  if (userId && withUserId) {
    rows = queryAll(
      `SELECT * FROM chat_messages
       WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)
       ORDER BY created_at ASC`,
      [userId, withUserId, withUserId, userId]
    )
  } else {
    const targetId = userId || withUserId
    rows = queryAll(
      'SELECT * FROM chat_messages WHERE sender_id = ? OR recipient_id = ? ORDER BY created_at ASC',
      [targetId, targetId]
    )
  }

  // El historial entre usuarios no administradores se oculta si alguno está bloqueado.
  // El administrador conserva acceso completo.
  if (!requester || requester.role !== 'admin') {
    const userInfo = new Map(
      queryAll('SELECT id, role, is_blocked FROM users').map(u => [u.id, u])
    )
    rows = rows.filter(row => {
      const a = userInfo.get(row.sender_id)
      const b = userInfo.get(row.recipient_id)
      if (!a || !b) return false
      if (a.role === 'admin' || b.role === 'admin') return true
      return !a.is_blocked && !b.is_blocked
    })
  }

  res.json(rows.map(mapMessage))
})

app.post('/api/chat-messages', (req, res) => {
  const { id, senderId, recipientId, text, createdAt } = req.body || {}
  const cleanSenderId = String(senderId || '').trim()
  const cleanRecipientId = String(recipientId || '').trim()
  const cleanText = String(text || '').trim()

  if (!cleanSenderId || !cleanRecipientId || !cleanText) {
    return res.status(400).json({ error: 'Debes indicar remitente, destinatario y un mensaje no vacío.' })
  }
  if (cleanSenderId === cleanRecipientId) {
    return res.status(400).json({ error: 'No puedes enviarte mensajes a ti mismo.' })
  }

  const sender = queryOne('SELECT * FROM users WHERE id = ?', [cleanSenderId])
  const recipient = queryOne('SELECT * FROM users WHERE id = ?', [cleanRecipientId])
  if (!sender || !recipient) {
    return res.status(404).json({ error: 'El remitente o el destinatario no existe.' })
  }
  if (sender.is_blocked || recipient.is_blocked) {
    return res.status(403).json({
      error: 'No se puede enviar el mensaje porque una de las cuentas está bloqueada.'
    })
  }

  const messageId = id || `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
  const createdIso = createdAt || new Date().toISOString()

  runStatement(
    `INSERT INTO chat_messages (id, sender_id, sender_name, sender_avatar, channel_id, recipient_id, text, is_moderated, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      messageId,
      sender.id,
      sender.name,
      sender.avatar || '',
      'direct',
      recipient.id,
      cleanText,
      0,
      createdIso
    ]
  )

  res.json(mapMessage(queryOne('SELECT * FROM chat_messages WHERE id = ?', [messageId])))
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

app.post('/api/send-email', async (req, res) => {
  const record = await dispatchAndStoreEmail(req.body)
  res.json(record)
})

app.post('/api/emails', (req, res) => {
  const e = req.body
  runStatement(
    `INSERT INTO emails (id, to_email, from_email, subject, type, body, token, action_url, delivery_status, delivery_note, is_read, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      e.id,
      e.to,
      e.from,
      e.subject,
      e.type,
      e.body,
      e.token || null,
      e.actionUrl || null,
      e.deliveryStatus || 'sent',
      e.deliveryNote || null,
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
