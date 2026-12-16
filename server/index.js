import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import nodemailer from 'nodemailer'
import bcrypt from 'bcryptjs'
import { initDatabase, queryAll, queryOne, runStatement, runStatements, saveDatabase } from './db.js'
import {
  isValidFullName,
  isStrongPassword,
  PASSWORD_REQUIREMENT_TEXT
} from '../src/utils/validation.js'
import { STORAGE_PLANS } from '../src/data/initialData.js'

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
      <div style="background:#1e3a5f;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0;">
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
          <div style="margin:20px 0;padding:16px;background:#f0f4f8;border:1px solid #bacae0;border-radius:10px;text-align:center;">
            <span style="display:block;font-size:11px;color:#1e3a5f;font-weight:bold;text-transform:uppercase;">Código de verificación</span>
            <strong style="font-size:28px;letter-spacing:6px;color:#0d1b2e;font-family:monospace;">${escapeHtml(token)}</strong>
          </div>
        ` : ''}
        ${actionUrl ? `
          <div style="text-align:center;margin:24px 0 12px;">
            <a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#1e3a5f;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 24px;border-radius:10px;">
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

const SESSION_COOKIE_NAME = 'cloudbox_session'
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60

const resolveJwtSecret = () => {
  const configured = (process.env.JWT_SECRET || '').trim()
  if (configured) return configured
  const existing = queryOne('SELECT value FROM settings WHERE key = ?', ['jwt_secret'])
  if (existing?.value) {
    try {
      const parsed = JSON.parse(existing.value)
      if (parsed) return parsed
    } catch (e) {
    }
  }
  const generated = crypto.randomBytes(32).toString('hex')
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['jwt_secret', JSON.stringify(generated)]
  )
  return generated
}

const base64UrlEncode = (value) =>
  Buffer.from(value).toString('base64url')

const base64UrlDecode = (value) =>
  Buffer.from(String(value || ''), 'base64url').toString('utf8')

const signJwt = (payload, expiresInSeconds = SESSION_TTL_SECONDS) => {
  const secret = resolveJwtSecret()
  const nowSec = Math.floor(Date.now() / 1000)
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = base64UrlEncode(
    JSON.stringify({ ...payload, iat: nowSec, exp: nowSec + expiresInSeconds })
  )
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url')
  return `${header}.${body}.${signature}`
}

const verifyJwt = (token) => {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, body, sig] = parts
  const expected = crypto
    .createHmac('sha256', resolveJwtSecret())
    .update(`${header}.${body}`)
    .digest('base64url')
  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expected)
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(body))
    if (!parsed?.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null
    return parsed
  } catch (e) {
    return null
  }
}

const parseCookies = (req) => {
  const header = req.headers?.cookie
  if (!header) return {}
  return header.split(';').reduce((acc, pair) => {
    const idx = pair.indexOf('=')
    if (idx === -1) return acc
    const key = pair.slice(0, idx).trim()
    const val = pair.slice(idx + 1).trim()
    try {
      acc[key] = decodeURIComponent(val)
    } catch (e) {
      acc[key] = val
    }
    return acc
  }, {})
}

const setSessionCookie = (res, userRow) => {
  const token = signJwt({
    sub: userRow.id,
    role: userRow.role,
    sessionVersion: Number(userRow.session_version || 1)
  })
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000
  })
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['current_user_id', JSON.stringify(userRow.id)]
  )
}

const clearSessionCookie = (res) => {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/'
  })
}

const resolveSessionFromRequest = (req) => {
  const cookies = parseCookies(req)
  const rawToken = cookies[SESSION_COOKIE_NAME]
  if (!rawToken) return { user: null, reason: null }

  const decoded = verifyJwt(rawToken)
  if (!decoded?.sub) return { user: null, reason: 'invalid_token' }

  const userRow = queryOne('SELECT * FROM users WHERE id = ?', [decoded.sub])
  if (!userRow) return { user: null, reason: 'not_found' }
  if (userRow.is_blocked) return { user: null, reason: 'account_blocked' }
  if (Number(userRow.session_version || 1) !== Number(decoded.sessionVersion || 1)) {
    return { user: null, reason: 'session_invalidated' }
  }
  return { user: userRow, reason: null }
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
  const includeLogo = ['VERIFICATION', 'PASSWORD_RESET', 'MODERATION'].includes(type)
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
  isRestricted: Boolean(f.is_restricted),
  restrictionReason: f.restriction_reason || null,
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
  isRevoked: Boolean(l.is_revoked),
  revokedAt: l.revoked_at || null,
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

const requireAuth = (req, res, next) => {
  const { user, reason } = resolveSessionFromRequest(req)
  if (!user) {
    if (reason) clearSessionCookie(res)
    if (reason === 'account_blocked') {
      return res.status(403).json({
        error: BLOCKED_ACCOUNT_LOGIN_MESSAGE,
        isBlocked: true
      })
    }
    return res.status(401).json({ error: 'No autorizado. Debes iniciar sesión para continuar.' })
  }
  req.authUser = user
  next()
}

const requireAdmin = (req, res, next) => {
  if (!req.authUser || req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado. Se requieren permisos de administrador.' })
  }
  next()
}

const sanitizePublicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  bio: u.bio,
  avatar: u.avatar,
  isBlocked: Boolean(u.isBlocked ?? u.is_blocked)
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

app.get('/api/users', requireAuth, (req, res) => {
  const rows = queryAll('SELECT * FROM users')
  const isAdmin = req.authUser.role === 'admin'
  res.json(
    rows.map(u => {
      const mapped = mapUser(u)
      if (isAdmin || mapped.id === req.authUser.id) {
        return sanitizeUser(mapped)
      }
      return sanitizePublicUser(mapped)
    })
  )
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
  if (!isStrongPassword(password)) {
    return res.status(400).json({ error: PASSWORD_REQUIREMENT_TEXT })
  }

  const hashedPassword = await bcrypt.hash(String(password), 10)
  const verificationToken = Math.floor(100000 + Math.random() * 900000).toString()
  const createdAt = new Date().toISOString()
  const userId = id || `id_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}`
  const cleanName = String(name || '').trim()
  const cleanBio = bio ? String(bio).trim() : 'Usuario activo de CloudBox.'
  const cleanAvatar = avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80'

  runStatement(
    `INSERT INTO users (id, name, email, password, role, bio, avatar, plan, storage_limit, is_verified, verification_token, verification_token_expires_at, reset_token, is_blocked, session_version, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', '+24 hours'), ?, ?, ?, ?)`,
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
      1,
      createdAt
    ]
  )

  const baseUrl = resolveFrontendBaseUrl(origin)
  const emailRecord = await dispatchAndStoreEmail({
    to: normalizedEmail,
    subject: 'Confirma tu cuenta de CloudBox',
    type: 'VERIFICATION',
    body: `Hola ${cleanName}, gracias por registrarte en CloudBox. Tu código de verificación es: ${verificationToken}. Este enlace y código son válidos por 24 horas. Haz clic en el botón adjunto para activar tu cuenta.`,
    token: verificationToken,
    actionUrl: `${baseUrl}?verify=${verificationToken}&email=${encodeURIComponent(normalizedEmail)}`
  })

  const createdRow = queryOne('SELECT * FROM users WHERE id = ?', [userId])
  res.json({ user: sanitizeUser(mapUser(createdRow)), emailRecord })
})

app.post('/api/auth/verify', (req, res) => {
  const { email, token } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne(
    `SELECT *,
            CASE
              WHEN verification_token_expires_at IS NULL OR verification_token_expires_at > datetime('now') THEN 1
              ELSE 0
            END AS is_verification_active
     FROM users WHERE LOWER(email) = LOWER(?)`,
    [normalizedEmail]
  )
  if (!userRow) {
    return res.status(404).json({ error: 'Usuario no encontrado.' })
  }
  if (!userRow.verification_token || userRow.verification_token !== String(token || '').trim()) {
    return res.status(400).json({ error: 'Código de confirmación inválido o expirado.' })
  }
  if (!userRow.is_verification_active) {
    return res.status(400).json({ error: 'El enlace de confirmación ha expirado (validez de 24 horas). Solicita un nuevo correo de verificación.' })
  }

  runStatement(
    'UPDATE users SET is_verified = 1, verification_token = NULL, verification_token_expires_at = NULL WHERE id = ?',
    [userRow.id]
  )

  const updatedRow = queryOne('SELECT * FROM users WHERE id = ?', [userRow.id])
  res.json({
    ok: true,
    message: '¡Cuenta activada exitosamente! Ya puedes iniciar sesión.',
    user: sanitizeUser(mapUser(updatedRow))
  })
})

app.post('/api/auth/resend-verification', async (req, res) => {
  const { email, origin } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()
  const userRow = queryOne('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow) {
    return res.status(404).json({ error: 'Usuario no encontrado.' })
  }

  const newToken = Math.floor(100000 + Math.random() * 900000).toString()
  runStatement(
    `UPDATE users SET verification_token = ?, verification_token_expires_at = datetime('now', '+24 hours') WHERE id = ?`,
    [newToken, userRow.id]
  )

  const baseUrl = resolveFrontendBaseUrl(origin)
  const emailRecord = await dispatchAndStoreEmail({
    to: userRow.email,
    subject: 'Nuevo código de confirmación CloudBox',
    type: 'VERIFICATION',
    body: `Hola ${userRow.name}, solicitaste reenviar tu confirmación de cuenta. Tu código es: ${newToken} (válido por 24 horas).`,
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

  setSessionCookie(res, userRow)

  res.json({ user: sanitizeUser(mapUser({ ...userRow, failed_login_attempts: 0 })) })
})

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(res)
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['current_user_id', JSON.stringify(null)]
  )
  res.json({ ok: true })
})

app.delete('/api/auth/account', requireAuth, async (req, res) => {
  const { password, confirmation } = req.body || {}
  if (confirmation !== 'CONFIRMAR') {
    return res.status(400).json({ error: 'Escribe CONFIRMAR en mayúsculas para eliminar tu cuenta.' })
  }

  const passwordValid = await bcrypt.compare(String(password || ''), String(req.authUser.password || ''))
  if (!passwordValid) {
    return res.status(401).json({ error: 'La contraseña ingresada es incorrecta.' })
  }

  if (req.authUser.role === 'admin') {
    const otherActiveAdmins = queryOne(
      'SELECT COUNT(*) AS count FROM users WHERE role = ? AND is_blocked = 0 AND id != ?',
      ['admin', req.authUser.id]
    )
    if (Number(otherActiveAdmins?.count || 0) === 0) {
      return res.status(400).json({ error: 'No puedes eliminar la cuenta del último administrador activo.' })
    }
  }

  const userId = req.authUser.id
  const userEmail = req.authUser.email
  runStatements([
    [
      `DELETE FROM download_links
       WHERE user_id = ?
          OR target_id IN (SELECT id FROM files WHERE user_id = ?)
          OR target_id IN (SELECT id FROM folders WHERE user_id = ?)`,
      [userId, userId, userId]
    ],
    [
      `DELETE FROM traceability_events
       WHERE user_id = ?
          OR (target_type = 'file' AND target_id IN (SELECT id FROM files WHERE user_id = ?))
          OR (target_type = 'folder' AND target_id IN (SELECT id FROM folders WHERE user_id = ?))`,
      [userId, userId, userId]
    ],
    ['DELETE FROM chat_messages WHERE sender_id = ? OR recipient_id = ?', [userId, userId]],
    ['DELETE FROM emails WHERE LOWER(to_email) = LOWER(?)', [userEmail]],
    ['DELETE FROM files WHERE user_id = ?', [userId]],
    ['DELETE FROM folders WHERE user_id = ?', [userId]],
    ['DELETE FROM users WHERE id = ?', [userId]],
    [
      'UPDATE settings SET value = ? WHERE key = ? AND value = ?',
      [JSON.stringify(null), 'current_user_id', JSON.stringify(userId)]
    ]
  ])
  clearSessionCookie(res)
  res.json({ ok: true })
})

app.post('/api/auth/forgot-password', async (req, res) => {
  const { email, origin } = req.body
  const normalizedEmail = String(email || '').toLowerCase().trim()

  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Ingresa un correo electrónico válido.' })
  }

  const userRow = queryOne('SELECT id, name, email, role, is_blocked FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail])
  if (!userRow || (userRow.is_blocked && userRow.role !== 'admin')) {
    return res.json({ ok: true, message: GENERIC_FORGOT_PASSWORD_MESSAGE })
  }

  const rawResetToken = crypto.randomBytes(32).toString('hex')
  const hashedResetToken = hashResetToken(rawResetToken)

  runStatement(
    `UPDATE users
     SET reset_token = ?, reset_token_expires_at = datetime('now', '+15 minutes')
     WHERE id = ?`,
    [hashedResetToken, userRow.id]
  )

  const baseUrl = resolveFrontendBaseUrl(origin)
  const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(rawResetToken)}`

  await dispatchAndStoreEmail({
    to: userRow.email,
    subject: 'Restablecimiento de contraseña CloudBox',
    type: 'PASSWORD_RESET',
    body: `Hola ${userRow.name}, recibimos una solicitud para restablecer tu contraseña. Haz clic en el siguiente botón para crear una nueva contraseña. Este enlace es válido por 15 minutos y solo puede usarse una vez. Si no realizaste esta solicitud, puedes ignorar este correo.`,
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

  if (!isStrongPassword(newPassword)) {
    return res.status(400).json({ error: PASSWORD_REQUIREMENT_TEXT })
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
    `UPDATE users
     SET password = ?,
         reset_token = NULL,
         reset_token_expires_at = NULL,
         failed_login_attempts = 0,
         is_blocked = 0,
         session_version = COALESCE(session_version, 1) + 1
     WHERE id = ?`,
    [hashedPassword, userRow.id]
  )
  clearStoredSessionIfMatches(userRow.id)
  const activeSession = resolveSessionFromRequest(req)
  if (activeSession.user?.id === userRow.id) {
    clearSessionCookie(res)
  }

  res.json({ ok: true, message: 'Contraseña restablecida con éxito. Ya puedes iniciar sesión.' })
})

app.patch('/api/users/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const isAdmin = req.authUser.role === 'admin'
  if (!isAdmin && req.authUser.id !== id) {
    return res.status(403).json({ error: 'No tienes permiso para modificar otra cuenta.' })
  }

  const existing = queryOne('SELECT * FROM users WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Usuario no encontrado' })

  if (!isAdmin) {
    const cleanName = req.body.name !== undefined ? String(req.body.name).trim() : existing.name
    if (!isValidFullName(cleanName)) {
      return res.status(400).json({ error: 'El nombre solo puede contener letras, guiones (-), guiones bajos (_), puntos (.) y espacios.' })
    }
    let nextPlan = existing.plan
    let nextStorageLimit = Number(existing.storage_limit)
    if (req.body.plan !== undefined) {
      const matchedPlan = STORAGE_PLANS.find(p => p.id === req.body.plan)
      if (!matchedPlan) {
        return res.status(400).json({ error: 'Plan de almacenamiento inválido.' })
      }
      nextPlan = matchedPlan.id
      nextStorageLimit = matchedPlan.sizeBytes
    }
    const nextBio = req.body.bio !== undefined ? String(req.body.bio).trim() : existing.bio
    const nextAvatar = req.body.avatar || existing.avatar

    runStatement(
      `UPDATE users SET name = ?, bio = ?, avatar = ?, plan = ?, storage_limit = ? WHERE id = ?`,
      [cleanName, nextBio || '', nextAvatar || '', nextPlan, nextStorageLimit, id]
    )
    const updatedRow = queryOne('SELECT * FROM users WHERE id = ?', [id])
    return res.json(sanitizeUser(mapUser(updatedRow)))
  }

  const nextRole = req.body.role === undefined ? existing.role : req.body.role
  const nextIsBlocked = req.body.isBlocked === undefined
    ? Boolean(existing.is_blocked)
    : Boolean(req.body.isBlocked)

  if (req.authUser.id === id && nextIsBlocked) {
    return res.status(400).json({ error: 'No puedes bloquear tu propia cuenta de administrador.' })
  }

  if (existing.role === 'admin' && (nextRole !== 'admin' || nextIsBlocked)) {
    const otherActiveAdmins = queryOne(
      'SELECT COUNT(*) AS count FROM users WHERE role = ? AND is_blocked = 0 AND id != ?',
      ['admin', id]
    )
    if (Number(otherActiveAdmins?.count || 0) === 0) {
      return res.status(400).json({ error: 'No puedes bloquear o quitar el rol del último administrador activo.' })
    }
  }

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
  const shouldBumpSession = mapped.isBlocked || Boolean(req.body.password)
  const nextSessionVersion = Number(existing.session_version || 1) + (shouldBumpSession ? 1 : 0)

  runStatement(
    `UPDATE users SET name = ?, email = ?, password = ?, role = ?, bio = ?, avatar = ?, plan = ?, storage_limit = ?, is_verified = ?, verification_token = ?, reset_token = ?, is_blocked = ?, failed_login_attempts = ?, session_version = ? WHERE id = ?`,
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
      nextSessionVersion,
      id
    ]
  )
  const sessionInvalidated = mapped.isBlocked ? clearStoredSessionIfMatches(id) : false
  if (shouldBumpSession) {
    const reqSession = resolveSessionFromRequest(req)
    if (reqSession.user?.id === id) clearSessionCookie(res)
  }
  res.json({ ...sanitizeUser(mapped), sessionInvalidated })
})

app.get('/api/session', (req, res) => {
  const { user, reason } = resolveSessionFromRequest(req)
  if (!user) {
    if (reason) clearSessionCookie(res)
    if (reason === 'account_blocked') {
      return res.json({
        currentUserId: null,
        sessionClosedReason: 'account_blocked',
        message: 'Tu sesión se cerró porque tu cuenta fue bloqueada. Contacta al soporte técnico.'
      })
    }
    if (reason === 'session_invalidated') {
      return res.json({
        currentUserId: null,
        sessionClosedReason: 'session_invalidated',
        message: 'Tu sesión fue cerrada porque se restableció tu contraseña.'
      })
    }
    return res.json({ currentUserId: null })
  }

  res.json({ currentUserId: user.id })
})

const findDuplicateFolder = ({ userId, name, parentId, excludeId = null }) => {
  const cleanName = String(name || '').trim()
  if (!cleanName) return null
  if (excludeId) {
    return queryOne(
      `SELECT id FROM folders
       WHERE user_id = ? AND is_deleted = 0 AND LOWER(TRIM(name)) = LOWER(?)
         AND COALESCE(parent_id, '') = COALESCE(?, '') AND id != ?`,
      [userId, cleanName, parentId || '', excludeId]
    )
  }
  return queryOne(
    `SELECT id FROM folders
     WHERE user_id = ? AND is_deleted = 0 AND LOWER(TRIM(name)) = LOWER(?)
       AND COALESCE(parent_id, '') = COALESCE(?, '')`,
    [userId, cleanName, parentId || '']
  )
}

app.get('/api/folders', requireAuth, (req, res) => {
  const rows = req.authUser.role === 'admin'
    ? queryAll('SELECT * FROM folders ORDER BY created_at DESC')
    : queryAll('SELECT * FROM folders WHERE user_id = ? ORDER BY created_at DESC', [req.authUser.id])
  res.json(rows.map(mapFolder))
})

app.post('/api/folders', requireAuth, (req, res) => {
  const f = req.body || {}
  const ownerId = req.authUser.id
  const cleanName = String(f.name || '').trim()
  if (!cleanName) {
    return res.status(400).json({ error: 'El nombre de la carpeta es obligatorio.' })
  }
  const duplicate = findDuplicateFolder({
    userId: ownerId,
    name: cleanName,
    parentId: f.parentId || null
  })
  if (duplicate) {
    return res.status(409).json({
      error: 'Ya existe una carpeta con ese nombre en esta ubicación.'
    })
  }
  runStatement(
    `INSERT INTO folders (id, user_id, name, parent_id, color, is_deleted, deleted_at, is_restricted, restriction_reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      f.id,
      ownerId,
      cleanName,
      f.parentId || null,
      f.color || '#6366f1',
      f.isDeleted ? 1 : 0,
      f.deletedAt || null,
      0,
      null,
      f.createdAt
    ]
  )
  res.json({ ...f, userId: ownerId, name: cleanName, isRestricted: false, restrictionReason: null })
})

app.patch('/api/folders/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM folders WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Carpeta no encontrada' })
  const isAdmin = req.authUser.role === 'admin'
  if (!isAdmin && existing.user_id !== req.authUser.id) {
    return res.status(403).json({ error: 'No tienes permiso para modificar esta carpeta.' })
  }

  const { actorId, ...changes } = req.body || {}
  const wasRestricted = Boolean(existing.is_restricted)
  const nextRestricted = changes.isRestricted === undefined ? wasRestricted : Boolean(changes.isRestricted)
  let nextReason = changes.restrictionReason === undefined
    ? existing.restriction_reason || null
    : (String(changes.restrictionReason || '').trim() || null)
  if (nextRestricted && !nextReason) nextReason = 'Restringida por moderación del administrador.'
  if (!nextRestricted) nextReason = null

  const restrictionChanged =
    nextRestricted !== wasRestricted ||
    (nextRestricted && nextReason !== (existing.restriction_reason || null))

  const actor = restrictionChanged && isAdmin ? req.authUser : null
  if (restrictionChanged && !actor) {
    return res.status(403).json({ error: 'Solo un administrador puede restringir o habilitar carpetas.' })
  }

  const mapped = {
    ...mapFolder(existing),
    ...changes,
    userId: existing.user_id,
    isRestricted: nextRestricted,
    restrictionReason: nextReason
  }
  mapped.name = String(mapped.name || '').trim()
  if (!mapped.isDeleted && changes.name !== undefined) {
    if (!mapped.name) {
      return res.status(400).json({ error: 'El nombre de la carpeta es obligatorio.' })
    }
    const duplicate = findDuplicateFolder({
      userId: mapped.userId,
      name: mapped.name,
      parentId: mapped.parentId || null,
      excludeId: id
    })
    if (duplicate) {
      return res.status(409).json({
        error: 'Ya existe una carpeta con ese nombre en esta ubicación.'
      })
    }
  }
  runStatement(
    `UPDATE folders SET name = ?, parent_id = ?, color = ?, is_deleted = ?, deleted_at = ?, is_restricted = ?, restriction_reason = ? WHERE id = ?`,
    [
      mapped.name,
      mapped.parentId || null,
      mapped.color || '#6366f1',
      mapped.isDeleted ? 1 : 0,
      mapped.deletedAt || null,
      mapped.isRestricted ? 1 : 0,
      mapped.restrictionReason || null,
      id
    ]
  )

  let notification = null
  let notificationSkipped = null
  if (restrictionChanged && nextRestricted) {
    const result = await notifyOwnerOfModeration({
      ownerId: existing.user_id,
      actor,
      resourceType: 'folder',
      resourceName: existing.name,
      action: 'Restringido',
      reason: nextReason
    })
    notification = result.record
    notificationSkipped = result.skipped
  }

  res.json({ ...mapped, notification, notificationSkipped })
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

const findRestrictedFolderInAncestors = (folderId) => {
  let cursor = folderId || null
  const visited = new Set()
  while (cursor && !visited.has(cursor)) {
    visited.add(cursor)
    const folder = queryOne('SELECT id, name, parent_id, is_restricted, restriction_reason FROM folders WHERE id = ?', [cursor])
    if (!folder) break
    if (folder.is_restricted) return folder
    cursor = folder.parent_id || null
  }
  return null
}

const resolveFolderNameById = (folderId) => {
  if (!folderId) return null
  const row = queryOne('SELECT name FROM folders WHERE id = ?', [folderId])
  return row?.name || null
}

const logTraceabilityEvent = ({
  userId,
  action,
  targetType,
  targetId,
  targetName,
  folderId = null,
  folderName = null,
  linkId = null,
  details = null,
  createdAt = null
}) => {
  const id = `evt_${crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`}`
  const resolvedFolderName = folderName ?? (folderId ? resolveFolderNameById(folderId) : null)
  const timestamp = createdAt || new Date().toISOString()
  runStatement(
    `INSERT INTO traceability_events (id, user_id, action, target_type, target_id, target_name, folder_id, folder_name, link_id, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      action,
      targetType,
      targetId,
      targetName,
      folderId || null,
      resolvedFolderName || null,
      linkId || null,
      details || null,
      timestamp
    ]
  )
  return {
    id,
    userId,
    action,
    targetType,
    targetId,
    targetName,
    folderId: folderId || null,
    folderName: resolvedFolderName || null,
    linkId: linkId || null,
    details: details || null,
    createdAt: timestamp
  }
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

app.delete('/api/folders/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const folder = queryOne('SELECT * FROM folders WHERE id = ?', [id])
  if (!folder) return res.status(404).json({ error: 'Carpeta no encontrada' })

  if (!isTruthyFlag(req.query.moderation)) {
    if (req.authUser.role !== 'admin' && folder.user_id !== req.authUser.id) {
      return res.status(403).json({ error: 'No tienes permiso para eliminar esta carpeta.' })
    }
    runStatement('DELETE FROM folders WHERE id = ?', [id])
    return res.json({ deleted: true })
  }

  // Eliminación definitiva por moderación (solo administradores, con motivo obligatorio)
  if (req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Solo un administrador puede eliminar contenido por moderación.' })
  }
  const actor = req.authUser
  const reason = String(req.query.reason || '').trim()
  if (!reason) {
    return res.status(400).json({ error: 'Debes indicar el motivo de la eliminación.' })
  }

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

// Estado liviano de moderación (sin contenido de archivos) para sincronización periódica del cliente
app.get('/api/files-state', requireAuth, (req, res) => {
  const isAdmin = req.authUser.role === 'admin'
  const fileRows = isAdmin
    ? queryAll('SELECT id, is_restricted, restriction_reason FROM files')
    : queryAll('SELECT id, is_restricted, restriction_reason FROM files WHERE user_id = ?', [req.authUser.id])
  const folderRows = isAdmin
    ? queryAll('SELECT id, is_restricted, restriction_reason FROM folders')
    : queryAll('SELECT id, is_restricted, restriction_reason FROM folders WHERE user_id = ?', [req.authUser.id])
  const files = fileRows.map(f => ({
    id: f.id,
    isRestricted: Boolean(f.is_restricted),
    restrictionReason: f.restriction_reason || null
  }))
  const folders = folderRows.map(f => ({
    id: f.id,
    isRestricted: Boolean(f.is_restricted),
    restrictionReason: f.restriction_reason || null
  }))
  const folderIds = folderRows.map(f => f.id)
  res.json({ files, folders, folderIds })
})

app.get('/api/files', requireAuth, (req, res) => {
  const rows = req.authUser.role === 'admin'
    ? queryAll('SELECT * FROM files ORDER BY created_at DESC')
    : queryAll('SELECT * FROM files WHERE user_id = ? ORDER BY created_at DESC', [req.authUser.id])
  res.json(rows.map(mapFile))
})

app.get('/api/stats/:userId', requireAuth, (req, res) => {
  const { userId } = req.params
  if (req.authUser.role !== 'admin' && req.authUser.id !== userId) {
    return res.status(403).json({ error: 'No tienes permiso para consultar estadísticas de otra cuenta.' })
  }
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
    `SELECT
       COALESCE(SUM(CASE WHEN is_revoked = 0 THEN 1 ELSE 0 END), 0) AS link_count,
       COALESCE(SUM(downloads_count), 0) AS total_downloads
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

app.post('/api/files', requireAuth, (req, res) => {
  const f = req.body || {}
  const ownerId = req.authUser.id
  if (f.userId && f.userId !== ownerId && req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'No puedes subir archivos a la cuenta de otro usuario.' })
  }
  const size = Number(f.size)
  if (!Number.isSafeInteger(size) || size < 0) {
    return res.status(400).json({ error: 'El tamaño del archivo no es válido.' })
  }

  const owner = queryOne('SELECT storage_limit FROM users WHERE id = ?', [ownerId])
  if (!owner) return res.status(404).json({ error: 'No se encontró la cuenta propietaria del archivo.' })

  const storage = queryOne(
    'SELECT COALESCE(SUM(size), 0) AS used FROM files WHERE user_id = ? AND is_deleted = 0',
    [ownerId]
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
      ownerId,
      f.folderId || null,
      f.name,
      size,
      f.type,
      f.mimeType || 'application/octet-stream',
      f.url || null,
      f.content || null,
      0,
      null,
      0,
      null,
      0,
      f.createdAt
    ]
  )
  const targetFolderName = resolveFolderNameById(f.folderId)
  logTraceabilityEvent({
    userId: ownerId,
    action: f.folderId ? 'Archivo guardado en carpeta' : 'Archivo guardado en raíz',
    targetType: 'file',
    targetId: f.id,
    targetName: f.name,
    folderId: f.folderId || null,
    folderName: targetFolderName,
    details: f.folderId
      ? `Guardado en la carpeta "${targetFolderName || 'Carpeta'}" (${size} bytes)`
      : `Guardado en la raíz de la unidad (${size} bytes)`,
    createdAt: f.createdAt
  })
  res.json({ ...f, userId: ownerId, size, isDeleted: false, deletedAt: null, isRestricted: false, restrictionReason: null })
})

app.patch('/api/files/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM files WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Archivo no encontrado' })

  const { actorId, ...changes } = req.body || {}
  const isAdmin = req.authUser.role === 'admin'
  if (!isAdmin && existing.user_id !== req.authUser.id) {
    return res.status(403).json({ error: 'No tienes permiso para modificar este archivo.' })
  }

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
  const actor = restrictionChanged && isAdmin ? req.authUser : null
  if (restrictionChanged && !actor) {
    return res.status(403).json({ error: 'Solo un administrador puede restringir o habilitar archivos.' })
  }

  if (
    changes.downloadsCount !== undefined &&
    Number(changes.downloadsCount) > Number(existing.downloads_count || 0)
  ) {
    if (wasRestricted && nextRestricted) {
      return res.status(403).json({
        error: `Descarga bloqueada: archivo restringido por moderación. Motivo: ${existing.restriction_reason || 'Contenido sujeto a moderación.'}`,
        isRestricted: true,
        restrictionReason: existing.restriction_reason || null
      })
    }
    const restrictedParent = findRestrictedFolderInAncestors(existing.folder_id)
    if (restrictedParent) {
      return res.status(403).json({
        error: `Descarga bloqueada: la carpeta "${restrictedParent.name}" está restringida por moderación. Motivo: ${restrictedParent.restriction_reason || 'Contenido sujeto a moderación.'}`,
        isRestricted: true,
        restrictionReason: restrictedParent.restriction_reason || null
      })
    }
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

  if ((existing.folder_id || null) !== (mapped.folderId || null)) {
    const fromName = resolveFolderNameById(existing.folder_id) || 'Raíz'
    const toName = resolveFolderNameById(mapped.folderId) || 'Raíz'
    logTraceabilityEvent({
      userId: existing.user_id,
      action: mapped.folderId ? 'Archivo guardado en carpeta' : 'Archivo movido a raíz',
      targetType: 'file',
      targetId: existing.id,
      targetName: mapped.name,
      folderId: mapped.folderId || existing.folder_id || null,
      folderName: mapped.folderId ? toName : fromName,
      details: `Movido de "${fromName}" a "${toName}"`
    })
  }

  if (Boolean(existing.is_deleted) !== Boolean(mapped.isDeleted)) {
    logTraceabilityEvent({
      userId: existing.user_id,
      action: mapped.isDeleted ? 'Archivo enviado a papelera' : 'Archivo restaurado',
      targetType: 'file',
      targetId: existing.id,
      targetName: mapped.name,
      folderId: mapped.folderId || null,
      details: mapped.isDeleted ? 'Movido a la papelera de reciclaje' : 'Restaurado desde la papelera'
    })
  }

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

app.delete('/api/files/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  const file = queryOne('SELECT * FROM files WHERE id = ?', [id])
  if (!file) return res.status(404).json({ error: 'Archivo no encontrado' })

  if (!isTruthyFlag(req.query.moderation)) {
    if (req.authUser.role !== 'admin' && file.user_id !== req.authUser.id) {
      return res.status(403).json({ error: 'No tienes permiso para eliminar este archivo.' })
    }
    runStatement('DELETE FROM files WHERE id = ?', [id])
    return res.json({ deleted: true })
  }

  // Eliminación definitiva por moderación (solo administradores, con motivo obligatorio)
  if (req.authUser.role !== 'admin') {
    return res.status(403).json({ error: 'Solo un administrador puede eliminar contenido por moderación.' })
  }
  const actor = req.authUser
  const reason = String(req.query.reason || '').trim()
  if (!reason) {
    return res.status(400).json({ error: 'Debes indicar el motivo de la eliminación.' })
  }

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

const buildPublicSharePayload = (token, suppliedPassword = '', rejectWrongPassword = false) => {
  const link = queryOne('SELECT * FROM download_links WHERE token = ?', [String(token || '').trim()])
  if (!link) {
    return { status: 404, body: { error: 'El enlace de descarga que intentas abrir ya no existe.' } }
  }
  if (link.is_revoked) {
    return { status: 410, body: { error: 'El enlace de descarga que intentas abrir ha sido revocado.', isRevoked: true } }
  }
  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return {
      status: 410,
      body: { error: 'Este enlace de descarga ha expirado.', isExpired: true, expiresAt: link.expires_at }
    }
  }

  const safeLockedLink = {
    id: link.id,
    targetType: link.target_type,
    title: link.title,
    token: link.token,
    requiresPassword: Boolean(link.password),
    expiresAt: link.expires_at,
    createdAt: link.created_at
  }

  if (link.password && String(suppliedPassword || '').trim() !== link.password) {
    if (rejectWrongPassword) {
      return { status: 401, body: { error: 'Contraseña incorrecta. Por favor intenta de nuevo.' } }
    }
    return { status: 200, body: { locked: true, link: safeLockedLink } }
  }

  const owner = queryOne('SELECT name FROM users WHERE id = ?', [link.user_id])
  const safeLink = {
    ...safeLockedLink,
    userId: link.user_id,
    targetId: link.target_id,
    downloadsCount: Number(link.downloads_count || 0)
  }

  if (link.target_type === 'folder') {
    const folderRow = queryOne('SELECT * FROM folders WHERE id = ? AND is_deleted = 0', [link.target_id])
    if (!folderRow) {
      return { status: 404, body: { error: 'La carpeta compartida ya no está disponible.' } }
    }
    const restrictedAncestor = findRestrictedFolderInAncestors(folderRow.id)
    const mappedFolder = mapFolder(folderRow)
    if (restrictedAncestor) {
      mappedFolder.isRestricted = true
      mappedFolder.restrictionReason = restrictedAncestor.restriction_reason || mappedFolder.restrictionReason || 'Carpeta restringida por moderación.'
    }
    const folderFiles = queryAll(
      'SELECT * FROM files WHERE folder_id = ? AND is_deleted = 0 ORDER BY created_at DESC',
      [link.target_id]
    ).map(mapFile)
    return {
      status: 200,
      body: {
        locked: false,
        link: safeLink,
        ownerName: owner?.name || 'Usuario',
        folder: mappedFolder,
        folderFiles,
        file: null
      }
    }
  }

  const fileRow = queryOne('SELECT * FROM files WHERE id = ? AND is_deleted = 0', [link.target_id])
  if (!fileRow) {
    return { status: 404, body: { error: 'El archivo compartido ya no está disponible.' } }
  }
  const mappedFile = mapFile(fileRow)
  const restrictedParent = findRestrictedFolderInAncestors(fileRow.folder_id)
  if (!mappedFile.isRestricted && restrictedParent) {
    mappedFile.isRestricted = true
    mappedFile.restrictionReason = restrictedParent.restriction_reason || 'La carpeta contenedora está restringida por moderación.'
  }
  return {
    status: 200,
    body: {
      locked: false,
      link: safeLink,
      ownerName: owner?.name || 'Usuario',
      file: mappedFile,
      folder: null,
      folderFiles: []
    }
  }
}

app.get('/api/public/share/:token', (req, res) => {
  const result = buildPublicSharePayload(req.params.token, req.query.pwd || '', false)
  res.status(result.status).json(result.body)
})

app.post('/api/public/share/:token/unlock', (req, res) => {
  const result = buildPublicSharePayload(req.params.token, req.body?.password || '', true)
  res.status(result.status).json(result.body)
})

app.get('/api/download-links', requireAuth, (req, res) => {
  const rows = req.authUser.role === 'admin'
    ? queryAll('SELECT * FROM download_links ORDER BY created_at DESC')
    : queryAll('SELECT * FROM download_links WHERE user_id = ? ORDER BY created_at DESC', [req.authUser.id])
  res.json(rows.map(mapLink))
})

app.get('/api/reports/traceability', requireAuth, (req, res) => {
  const targetType = String(req.query.targetType || '').trim()
  const targetId = String(req.query.targetId || '').trim()
  const includeChildren = isTruthyFlag(req.query.includeChildren)
  const isAdmin = req.authUser.role === 'admin'
  const requestedUserId = String(req.query.userId || '').trim()
  const userId = isAdmin ? requestedUserId : req.authUser.id

  const fileRows = queryAll('SELECT id, name, folder_id FROM files')
  const folderRows = queryAll('SELECT id, name FROM folders')
  const folderNames = new Map(folderRows.map(f => [f.id, f.name]))
  const fileInfo = new Map(fileRows.map(f => [f.id, f]))

  let rows = []
  if (targetType === 'folder' && targetId && includeChildren) {
    const folderTreeIds = collectFolderTreeIds(targetId)
    const childFileIds = fileRows
      .filter(f => f.folder_id && folderTreeIds.includes(f.folder_id))
      .map(f => f.id)
    const userClause = userId ? 'AND user_id = ?' : ''
    const allRows = queryAll(
      `SELECT * FROM download_links WHERE 1=1 ${userClause} ORDER BY created_at DESC`,
      userId ? [userId] : []
    )
    rows = allRows.filter(r =>
      (r.target_type === 'folder' && folderTreeIds.includes(r.target_id)) ||
      (r.target_type === 'file' && childFileIds.includes(r.target_id))
    )
  } else {
    const clauses = []
    const params = []
    if (targetType) {
      clauses.push('target_type = ?')
      params.push(targetType)
    }
    if (targetId) {
      clauses.push('target_id = ?')
      params.push(targetId)
    }
    if (userId) {
      clauses.push('user_id = ?')
      params.push(userId)
    }
    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
    rows = queryAll(
      `SELECT * FROM download_links ${whereClause} ORDER BY created_at DESC`,
      params
    )
  }

  const now = new Date()
  res.json(
    rows.map(row => {
      const link = mapLink(row)
      const isExpired = Boolean(link.expiresAt && new Date(link.expiresAt) < now)
      const fileRecord = link.targetType === 'file' ? fileInfo.get(link.targetId) : null
      const targetName = link.targetType === 'folder'
        ? folderNames.get(link.targetId) || link.title
        : fileRecord?.name || link.title
      const folderId = link.targetType === 'folder' ? link.targetId : (fileRecord?.folder_id || null)
      const folderName = folderId ? (folderNames.get(folderId) || null) : null
      return {
        ...link,
        targetName,
        folderId,
        folderName,
        requiresPassword: Boolean(link.password),
        status: link.isRevoked ? 'Revocado' : isExpired ? 'Expirado' : 'Activo'
      }
    })
  )
})

app.get('/api/reports/activity', requireAuth, (req, res) => {
  const folderId = String(req.query.folderId || '').trim()
  const targetType = String(req.query.targetType || '').trim()
  const targetId = String(req.query.targetId || '').trim()
  const isAdmin = req.authUser.role === 'admin'
  const requestedUserId = String(req.query.userId || '').trim()
  const userId = isAdmin ? requestedUserId : req.authUser.id

  const clauses = []
  const params = []
  if (userId) {
    clauses.push('user_id = ?')
    params.push(userId)
  }
  if (folderId) {
    const folderIds = collectFolderTreeIds(folderId)
    const placeholders = folderIds.map(() => '?').join(',')
    clauses.push(`(folder_id IN (${placeholders}) OR (target_type = 'folder' AND target_id IN (${placeholders})))`)
    params.push(...folderIds, ...folderIds)
  }
  if (targetType) {
    clauses.push('target_type = ?')
    params.push(targetType)
  }
  if (targetId) {
    clauses.push('target_id = ?')
    params.push(targetId)
  }

  const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
  const eventRows = queryAll(
    `SELECT * FROM traceability_events ${whereClause} ORDER BY created_at DESC LIMIT 200`,
    params
  ).map(e => ({
    id: e.id,
    userId: e.user_id,
    action: e.action,
    targetType: e.target_type,
    targetId: e.target_id,
    targetName: e.target_name,
    folderId: e.folder_id || null,
    folderName: e.folder_name || null,
    linkId: e.link_id || null,
    details: e.details || null,
    createdAt: e.created_at
  }))

  res.json(eventRows)
})

app.post('/api/download-links', requireAuth, (req, res) => {
  const l = req.body || {}
  const ownerId = req.authUser.id
  const targetTable = l.targetType === 'folder' ? 'folders' : l.targetType === 'file' ? 'files' : null
  if (!targetTable) {
    return res.status(400).json({ error: 'Tipo de recurso inválido.' })
  }
  const targetRow = l.targetType === 'folder'
    ? queryOne('SELECT id, user_id, name FROM folders WHERE id = ?', [l.targetId])
    : queryOne('SELECT id, user_id, name, folder_id FROM files WHERE id = ?', [l.targetId])
  if (!targetRow) {
    return res.status(404).json({ error: 'El recurso compartido no existe.' })
  }
  if (req.authUser.role !== 'admin' && targetRow.user_id !== ownerId) {
    return res.status(403).json({ error: 'No tienes permiso para compartir este recurso.' })
  }

  runStatement(
    `INSERT INTO download_links (id, user_id, target_type, target_id, title, token, password, include_password_in_url, expires_at, downloads_count, is_revoked, revoked_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      l.id,
      ownerId,
      l.targetType,
      l.targetId,
      l.title,
      l.token,
      l.password || null,
      l.includePasswordInUrl ? 1 : 0,
      l.expiresAt || null,
      0,
      0,
      null,
      l.createdAt
    ]
  )
  logTraceabilityEvent({
    userId: ownerId,
    action: 'Enlace generado',
    targetType: l.targetType,
    targetId: l.targetId,
    targetName: targetRow.name || l.title,
    folderId: l.targetType === 'folder' ? l.targetId : (targetRow.folder_id || null),
    linkId: l.id,
    details: `${l.title || 'Enlace'} (${l.password ? 'Con contraseña' : 'Sin contraseña'})`,
    createdAt: l.createdAt
  })
  res.json({ ...l, userId: ownerId, downloadsCount: 0, isRevoked: false, revokedAt: null })
})

app.patch('/api/download-links/:id', requireAuth, (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM download_links WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Enlace no encontrado' })
  if (req.authUser.role !== 'admin' && existing.user_id !== req.authUser.id) {
    return res.status(403).json({ error: 'No tienes permiso para modificar este enlace.' })
  }
  if (existing.is_revoked) {
    return res.status(410).json({ error: 'Este enlace ha sido revocado.', isRevoked: true })
  }

  if (existing.target_type === 'file') {
    const target = queryOne('SELECT name, folder_id, is_restricted, restriction_reason FROM files WHERE id = ?', [existing.target_id])
    if (target && target.is_restricted) {
      return res.status(403).json({
        error: `Descarga bloqueada: "${target.name}" está restringido por moderación. Motivo: ${target.restriction_reason || 'Contenido sujeto a moderación.'}`,
        isRestricted: true,
        restrictionReason: target.restriction_reason || null
      })
    }
    const restrictedParent = target ? findRestrictedFolderInAncestors(target.folder_id) : null
    if (restrictedParent) {
      return res.status(403).json({
        error: `Descarga bloqueada: la carpeta "${restrictedParent.name}" está restringida por moderación. Motivo: ${restrictedParent.restriction_reason || 'Contenido sujeto a moderación.'}`,
        isRestricted: true,
        restrictionReason: restrictedParent.restriction_reason || null
      })
    }
  } else if (existing.target_type === 'folder') {
    const restrictedFolder = findRestrictedFolderInAncestors(existing.target_id)
    if (restrictedFolder) {
      return res.status(403).json({
        error: `Descarga bloqueada: la carpeta "${restrictedFolder.name}" está restringida por moderación. Motivo: ${restrictedFolder.restriction_reason || 'Contenido sujeto a moderación.'}`,
        isRestricted: true,
        restrictionReason: restrictedFolder.restriction_reason || null
      })
    }
  }

  const mapped = { ...mapLink(existing), ...req.body, userId: existing.user_id }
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
  if (link.is_revoked) {
    return res.status(410).json({ error: 'Este enlace de descarga ha sido revocado.', isRevoked: true })
  }
  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return res.status(410).json({ error: 'Este enlace de descarga ha expirado.', isExpired: true })
  }
  if (link.password) {
    const sessionUser = resolveSessionFromRequest(req).user
    const isOwnerOrAdmin = sessionUser && (sessionUser.role === 'admin' || sessionUser.id === link.user_id)
    if (!isOwnerOrAdmin && String(req.body?.password || '').trim() !== link.password) {
      return res.status(403).json({ error: 'Contraseña requerida para descargar mediante este enlace.' })
    }
  }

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
  const restrictedParent = findRestrictedFolderInAncestors(link.target_type === 'folder' ? link.target_id : file.folder_id)
  if (restrictedParent) {
    return res.status(403).json({
      error: `Descarga bloqueada: la carpeta "${restrictedParent.name}" está restringida por moderación. Motivo: ${restrictedParent.restriction_reason || 'Contenido sujeto a moderación.'}`,
      isRestricted: true,
      restrictionReason: restrictedParent.restriction_reason || null
    })
  }

  runStatement('UPDATE download_links SET downloads_count = downloads_count + 1 WHERE id = ?', [id])
  runStatement('UPDATE files SET downloads_count = downloads_count + 1 WHERE id = ?', [fileId])

  logTraceabilityEvent({
    userId: link.user_id,
    action: 'Descarga por enlace',
    targetType: 'file',
    targetId: fileId,
    targetName: file.name,
    folderId: link.target_type === 'folder' ? link.target_id : (file.folder_id || null),
    linkId: id,
    details: `Descargado mediante enlace "${link.title}"`
  })

  const updatedLink = queryOne('SELECT downloads_count FROM download_links WHERE id = ?', [id])
  const updatedFile = queryOne('SELECT downloads_count FROM files WHERE id = ?', [fileId])
  res.json({
    linkId: id,
    downloadsCount: Number(updatedLink.downloads_count),
    fileId,
    fileDownloads: Number(updatedFile.downloads_count)
  })
})

app.patch('/api/download-links/:id/revoke', requireAuth, (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM download_links WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Enlace no encontrado' })
  if (req.authUser.role !== 'admin' && existing.user_id !== req.authUser.id) {
    return res.status(403).json({ error: 'No tienes permiso para revocar este enlace.' })
  }

  const revokedAt = existing.revoked_at || new Date().toISOString()
  runStatement(
    'UPDATE download_links SET is_revoked = 1, revoked_at = ? WHERE id = ?',
    [revokedAt, id]
  )
  const targetRow = existing.target_type === 'folder'
    ? queryOne('SELECT name FROM folders WHERE id = ?', [existing.target_id])
    : queryOne('SELECT name, folder_id FROM files WHERE id = ?', [existing.target_id])
  logTraceabilityEvent({
    userId: existing.user_id,
    action: 'Enlace revocado',
    targetType: existing.target_type,
    targetId: existing.target_id,
    targetName: targetRow?.name || existing.title,
    folderId: existing.target_type === 'folder' ? existing.target_id : (targetRow?.folder_id || null),
    linkId: id,
    details: `Enlace "${existing.title}" revocado`
  })
  res.json({
    revoked: true,
    link: mapLink(queryOne('SELECT * FROM download_links WHERE id = ?', [id]))
  })
})

app.delete('/api/download-links/:id', requireAuth, (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM download_links WHERE id = ?', [id])
  if (!existing) return res.json({ revoked: true, link: null })
  if (req.authUser.role !== 'admin' && existing.user_id !== req.authUser.id) {
    return res.status(403).json({ error: 'No tienes permiso para eliminar este enlace.' })
  }

  if (isTruthyFlag(req.query.permanent)) {
    runStatement('DELETE FROM download_links WHERE id = ?', [id])
    return res.json({ deleted: true })
  }

  const revokedAt = existing.revoked_at || new Date().toISOString()
  runStatement(
    'UPDATE download_links SET is_revoked = 1, revoked_at = ? WHERE id = ?',
    [revokedAt, id]
  )
  const targetRow = existing.target_type === 'folder'
    ? queryOne('SELECT name FROM folders WHERE id = ?', [existing.target_id])
    : queryOne('SELECT name, folder_id FROM files WHERE id = ?', [existing.target_id])
  logTraceabilityEvent({
    userId: existing.user_id,
    action: 'Enlace revocado',
    targetType: existing.target_type,
    targetId: existing.target_id,
    targetName: targetRow?.name || existing.title,
    folderId: existing.target_type === 'folder' ? existing.target_id : (targetRow?.folder_id || null),
    linkId: id,
    details: `Enlace "${existing.title}" revocado`
  })
  res.json({
    revoked: true,
    link: mapLink(queryOne('SELECT * FROM download_links WHERE id = ?', [id]))
  })
})

app.delete('/api/download-links/by-target/:targetId', requireAuth, (req, res) => {
  const targetId = req.params.targetId
  if (req.authUser.role !== 'admin') {
    const ownerCheck =
      queryOne('SELECT user_id FROM files WHERE id = ?', [targetId]) ||
      queryOne('SELECT user_id FROM folders WHERE id = ?', [targetId]) ||
      queryOne('SELECT user_id FROM download_links WHERE target_id = ? LIMIT 1', [targetId])
    if (ownerCheck && ownerCheck.user_id !== req.authUser.id) {
      return res.status(403).json({ error: 'No tienes permiso para modificar los enlaces de este recurso.' })
    }
  }
  if (isTruthyFlag(req.query.permanent)) {
    runStatement('DELETE FROM download_links WHERE target_id = ?', [targetId])
    return res.json({ deleted: true })
  }
  const revokedAt = new Date().toISOString()
  runStatement(
    'UPDATE download_links SET is_revoked = 1, revoked_at = ? WHERE target_id = ? AND is_revoked = 0',
    [revokedAt, targetId]
  )
  res.json({ revoked: true })
})

app.get('/api/chat-messages', requireAuth, (req, res) => {
  const isAdmin = req.authUser.role === 'admin'
  const userId = isAdmin ? String(req.query.userId || '').trim() : req.authUser.id
  const withUserId = String(req.query.withUserId || '').trim()

  if (isAdmin && !userId && !withUserId) {
    const rows = queryAll('SELECT * FROM chat_messages ORDER BY created_at ASC')
    return res.json(rows.map(mapMessage))
  }

  const requester = userId ? queryOne('SELECT id, role FROM users WHERE id = ?', [userId]) : req.authUser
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
  if (!isAdmin) {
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

app.post('/api/chat-messages', requireAuth, (req, res) => {
  const { id, senderId, recipientId, text, createdAt } = req.body || {}
  const cleanSenderId = req.authUser.id
  if (senderId && String(senderId).trim() !== cleanSenderId) {
    return res.status(403).json({ error: 'No puedes enviar mensajes en nombre de otro usuario.' })
  }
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

app.patch('/api/chat-messages/:id', requireAuth, requireAdmin, (req, res) => {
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

app.delete('/api/chat-messages/:id', requireAuth, requireAdmin, (req, res) => {
  if (isTruthyFlag(req.query.permanent)) {
    runStatement('DELETE FROM chat_messages WHERE id = ?', [req.params.id])
    return res.json({ deleted: true })
  }
  const existing = queryOne('SELECT * FROM chat_messages WHERE id = ?', [req.params.id])
  if (!existing) return res.status(404).json({ error: 'Mensaje no encontrado' })
  runStatement('UPDATE chat_messages SET is_moderated = 1 WHERE id = ?', [req.params.id])
  res.json({
    deleted: true,
    moderated: true,
    message: mapMessage(queryOne('SELECT * FROM chat_messages WHERE id = ?', [req.params.id]))
  })
})

app.get('/api/chat-read-state', requireAuth, (req, res) => {
  const row = queryOne('SELECT value FROM settings WHERE key = ?', [`chat_read_state_${req.authUser.id}`])
  if (!row?.value) return res.json({})
  try {
    const parsed = JSON.parse(row.value)
    res.json(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {})
  } catch {
    res.json({})
  }
})

app.put('/api/chat-read-state', requireAuth, (req, res) => {
  const payload = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {}
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [`chat_read_state_${req.authUser.id}`, JSON.stringify(payload)]
  )
  res.json(payload)
})

app.get('/api/emails', requireAuth, (req, res) => {
  const rows = req.authUser.role === 'admin'
    ? queryAll('SELECT * FROM emails ORDER BY sent_at DESC')
    : queryAll('SELECT * FROM emails WHERE LOWER(to_email) = LOWER(?) ORDER BY sent_at DESC', [req.authUser.email])
  res.json(rows.map(mapEmail))
})

app.post('/api/send-email', requireAuth, requireAdmin, async (req, res) => {
  const record = await dispatchAndStoreEmail(req.body)
  res.json(record)
})

app.post('/api/emails', requireAuth, requireAdmin, (req, res) => {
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

app.patch('/api/emails/:id', requireAuth, (req, res) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM emails WHERE id = ?', [id])
  if (!existing) return res.status(404).json({ error: 'Correo no encontrado' })
  if (
    req.authUser.role !== 'admin' &&
    String(existing.to_email || '').toLowerCase() !== String(req.authUser.email || '').toLowerCase()
  ) {
    return res.status(403).json({ error: 'No tienes permiso para acceder a este correo.' })
  }

  const mapped = { ...mapEmail(existing), ...req.body }
  runStatement('UPDATE emails SET is_read = ? WHERE id = ?', [mapped.isRead ? 1 : 0, id])
  res.json(mapped)
})

app.delete('/api/emails/:id', requireAuth, (req, res) => {
  const existing = queryOne('SELECT * FROM emails WHERE id = ?', [req.params.id])
  if (
    existing &&
    req.authUser.role !== 'admin' &&
    String(existing.to_email || '').toLowerCase() !== String(req.authUser.email || '').toLowerCase()
  ) {
    return res.status(403).json({ error: 'No tienes permiso para eliminar este correo.' })
  }
  runStatement('DELETE FROM emails WHERE id = ?', [req.params.id])
  res.json({ deleted: true })
})

app.delete('/api/emails', requireAuth, (req, res) => {
  if (req.authUser.role === 'admin') {
    runStatement('DELETE FROM emails')
  } else {
    runStatement('DELETE FROM emails WHERE LOWER(to_email) = LOWER(?)', [req.authUser.email])
  }
  saveDatabase()
  res.json({ cleared: true })
})

app.get('/api/email-config', requireAuth, requireAdmin, (req, res) => {
  const row = queryOne('SELECT value FROM settings WHERE key = ?', ['email_service_config'])
  res.json(row ? JSON.parse(row.value) : { serviceId: '', templateId: '', publicKey: '' })
})

app.put('/api/email-config', requireAuth, requireAdmin, (req, res) => {
  runStatement(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ['email_service_config', JSON.stringify(req.body)]
  )
  res.json(req.body)
})

app.get('/api/proxy-download', async (req, res) => {
  const { url, filename, shareToken, pwd } = req.query
  if (!url || typeof url !== 'string' || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return res.status(400).json({ error: 'URL inválida para descarga' })
  }

  const sessionUser = resolveSessionFromRequest(req).user
  if (!sessionUser) {
    if (!shareToken) {
      return res.status(401).json({ error: 'No autorizado. Debes iniciar sesión o usar un enlace compartido válido.' })
    }
    const shareResult = buildPublicSharePayload(String(shareToken), String(pwd || ''), true)
    if (shareResult.status !== 200 || shareResult.body?.locked) {
      return res.status(403).json({ error: 'Enlace compartido inválido o no desbloqueado.' })
    }
    if (shareResult.body.folder?.isRestricted) {
      return res.status(403).json({ error: 'La carpeta compartida está restringida por moderación.' })
    }
    const allowedFiles = shareResult.body.file ? [shareResult.body.file] : (shareResult.body.folderFiles || [])
    const matching = allowedFiles.find(f => f && !f.isRestricted && f.url === url)
    if (!matching) {
      return res.status(403).json({ error: 'El recurso solicitado no está disponible para descarga pública.' })
    }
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
