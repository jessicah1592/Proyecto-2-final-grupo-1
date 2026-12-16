import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import initSqlJs from 'sql.js'
import bcrypt from 'bcryptjs'
import {
  INITIAL_USERS,
  INITIAL_FOLDERS,
  INITIAL_FILES,
  INITIAL_DOWNLOAD_LINKS,
  INITIAL_CHAT_MESSAGES
} from '../src/data/initialData.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const dbDir = path.resolve(__dirname, '..', 'database')
const dbPath = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.join(dbDir, 'cloudbox.sqlite')

let SQL = null
let db = null
let lastSavedMtimeMs = 0
let hasPendingSave = false
let retryTimer = null

const RETRYABLE_FS_CODES = new Set(['EBUSY', 'EPERM', 'EACCES', 'UNKNOWN'])

const sleepSync = (ms) => {
  try {
    const sab = new SharedArrayBuffer(4)
    const view = new Int32Array(sab)
    Atomics.wait(view, 0, 0, ms)
  } catch (e) {
  }
}

const writeBufferToDbPath = (buffer) => {
  const targetDir = path.dirname(dbPath)
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true })
  }

  const tempPath = `${dbPath}.${process.pid}.tmp`
  let lastError = null

  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      fs.writeFileSync(tempPath, buffer)
      fs.renameSync(tempPath, dbPath)
      lastSavedMtimeMs = fs.statSync(dbPath).mtimeMs
      hasPendingSave = false
      return true
    } catch (err) {
      lastError = err
      try {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath)
      } catch (cleanupErr) {
      }
      if (!RETRYABLE_FS_CODES.has(err?.code)) {
        throw err
      }
      sleepSync(60 * (attempt + 1))
    }
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      fs.writeFileSync(dbPath, buffer)
      lastSavedMtimeMs = fs.statSync(dbPath).mtimeMs
      hasPendingSave = false
      return true
    } catch (err) {
      lastError = err
      if (!RETRYABLE_FS_CODES.has(err?.code)) {
        throw err
      }
      sleepSync(100 * (attempt + 1))
    }
  }

  hasPendingSave = true
  if (!retryTimer) {
    retryTimer = setTimeout(() => {
      retryTimer = null
      if (hasPendingSave) {
        saveDatabase()
      }
    }, 1000)
  }
  console.warn(`[DB] Archivo bloqueado temporalmente al guardar (${lastError?.code || 'LOCK'}); se reintentará automáticamente en 1s.`)
  return false
}

const syncDatabaseFromDiskIfModified = () => {
  if (hasPendingSave || !SQL || !db || !lastSavedMtimeMs || !fs.existsSync(dbPath)) return
  try {
    const currentMtime = fs.statSync(dbPath).mtimeMs
    if (currentMtime > lastSavedMtimeMs + 5) {
      const fileBuffer = fs.readFileSync(dbPath)
      const nextDb = new SQL.Database(fileBuffer)
      db.close()
      db = nextDb
      lastSavedMtimeMs = currentMtime
    }
  } catch (e) {
  }
}

export const saveDatabase = () => {
  if (!db) return
  const data = db.export()
  writeBufferToDbPath(Buffer.from(data))
}

export const queryAll = (sql, params = []) => {
  syncDatabaseFromDiskIfModified()
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

export const queryOne = (sql, params = []) => {
  const rows = queryAll(sql, params)
  return rows[0] || null
}

export const runStatement = (sql, params = []) => {
  syncDatabaseFromDiskIfModified()
  const stmt = db.prepare(sql)
  stmt.run(params)
  stmt.free()
  saveDatabase()
}

export const runStatements = (statements) => {
  db.run('BEGIN TRANSACTION')
  try {
    for (const [sql, params = []] of statements) {
      db.run(sql, params)
    }
    db.run('COMMIT')
  } catch (error) {
    db.run('ROLLBACK')
    throw error
  }
  saveDatabase()
}

const seedInitialData = () => {
  const existingUsers = queryOne('SELECT COUNT(*) AS count FROM users')
  if (existingUsers && existingUsers.count > 0) return

  for (const u of INITIAL_USERS) {
    const hashedPassword = bcrypt.hashSync(u.password, 10)
    db.run(
      `INSERT INTO users (id, name, email, password, role, bio, avatar, plan, storage_limit, is_verified, verification_token, reset_token, is_blocked, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id,
        u.name,
        u.email,
        hashedPassword,
        u.role,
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
  }

  for (const f of INITIAL_FOLDERS) {
    db.run(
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
  }

  for (const fi of INITIAL_FILES) {
    db.run(
      `INSERT INTO files (id, user_id, folder_id, name, size, type, mime_type, url, content, is_deleted, deleted_at, is_restricted, restriction_reason, downloads_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        fi.id,
        fi.userId,
        fi.folderId || null,
        fi.name,
        fi.size || 0,
        fi.type,
        fi.mimeType || 'application/octet-stream',
        fi.url || null,
        fi.content || null,
        fi.isDeleted ? 1 : 0,
        fi.deletedAt || null,
        fi.isRestricted ? 1 : 0,
        fi.restrictionReason || null,
        fi.downloadsCount || 0,
        fi.createdAt
      ]
    )
  }

  for (const l of INITIAL_DOWNLOAD_LINKS) {
    db.run(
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
  }

  for (const m of INITIAL_CHAT_MESSAGES) {
    db.run(
      `INSERT INTO chat_messages (id, sender_id, sender_name, sender_avatar, channel_id, recipient_id, text, is_moderated, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        m.id,
        m.senderId,
        m.senderName,
        m.senderAvatar || '',
        m.channelId || 'direct',
        m.recipientId || null,
        m.text,
        m.isModerated ? 1 : 0,
        m.createdAt
      ]
    )
  }

  db.run(
    `INSERT INTO emails (id, to_email, from_email, subject, type, body, token, action_url, is_read, sent_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'welcome-email-1',
      'jessica@ceutec.edu',
      'CloudBox Security <seguridad@cloudbox.com>',
      '¡Cuenta confirmada con éxito en CloudBox!',
      'NOTIFICATION',
      'Hola Jessica, tu cuenta ha sido verificada satisfactoriamente. Ya puedes disfrutar de 50 GB de almacenamiento seguro y compartir archivos mediante enlaces protegidos.',
      null,
      null,
      0,
      '2026-02-15T08:35:00.000Z'
    ]
  )

  db.run(
    `INSERT INTO settings (key, value) VALUES (?, ?)`,
    ['current_user_id', JSON.stringify('user-jessica')]
  )

  db.run(
    `INSERT INTO settings (key, value) VALUES (?, ?)`,
    ['email_service_config', JSON.stringify({ serviceId: '', templateId: '', publicKey: '' })]
  )

  saveDatabase()
}

export const initDatabase = async () => {
  if (db) return db
  SQL = await initSqlJs()

  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
    lastSavedMtimeMs = fs.statSync(dbPath).mtimeMs
  } else {
    db = new SQL.Database()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      bio TEXT,
      avatar TEXT,
      plan TEXT NOT NULL DEFAULT 'free',
      storage_limit INTEGER NOT NULL DEFAULT 5368709120,
      is_verified INTEGER NOT NULL DEFAULT 0,
      verification_token TEXT,
      verification_token_expires_at TEXT,
      reset_token TEXT,
      reset_token_expires_at TEXT,
      is_blocked INTEGER NOT NULL DEFAULT 0,
      failed_login_attempts INTEGER NOT NULL DEFAULT 0,
      session_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      parent_id TEXT,
      color TEXT DEFAULT '#6366f1',
      is_deleted INTEGER NOT NULL DEFAULT 0,
      deleted_at TEXT,
      is_restricted INTEGER NOT NULL DEFAULT 0,
      restriction_reason TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      folder_id TEXT,
      name TEXT NOT NULL,
      size INTEGER NOT NULL DEFAULT 0,
      type TEXT NOT NULL,
      mime_type TEXT,
      url TEXT,
      content TEXT,
      is_deleted INTEGER NOT NULL DEFAULT 0,
      deleted_at TEXT,
      is_restricted INTEGER NOT NULL DEFAULT 0,
      restriction_reason TEXT,
      downloads_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS download_links (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      title TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      password TEXT,
      include_password_in_url INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT,
      downloads_count INTEGER NOT NULL DEFAULT 0,
      is_revoked INTEGER NOT NULL DEFAULT 0,
      revoked_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_avatar TEXT,
      channel_id TEXT NOT NULL DEFAULT 'general',
      recipient_id TEXT,
      text TEXT NOT NULL,
      is_moderated INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emails (
      id TEXT PRIMARY KEY,
      to_email TEXT NOT NULL,
      from_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      type TEXT NOT NULL,
      body TEXT NOT NULL,
      token TEXT,
      action_url TEXT,
      delivery_status TEXT NOT NULL DEFAULT 'sent',
      delivery_note TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      sent_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS traceability_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      target_name TEXT NOT NULL,
      folder_id TEXT,
      folder_name TEXT,
      link_id TEXT,
      details TEXT,
      created_at TEXT NOT NULL
    );
  `)

  const userCols = queryAll('PRAGMA table_info(users)').map(c => c.name)
  let migratedUsersSchema = false
  if (!userCols.includes('verification_token_expires_at')) {
    db.run(`ALTER TABLE users ADD COLUMN verification_token_expires_at TEXT`)
    migratedUsersSchema = true
  }
  if (!userCols.includes('reset_token_expires_at')) {
    db.run(`ALTER TABLE users ADD COLUMN reset_token_expires_at TEXT`)
    migratedUsersSchema = true
  }
  if (!userCols.includes('failed_login_attempts')) {
    db.run(`ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER NOT NULL DEFAULT 0`)
    migratedUsersSchema = true
  }
  if (!userCols.includes('session_version')) {
    db.run(`ALTER TABLE users ADD COLUMN session_version INTEGER NOT NULL DEFAULT 1`)
    migratedUsersSchema = true
  }
  if (migratedUsersSchema) {
    saveDatabase()
  }

  const linkCols = queryAll('PRAGMA table_info(download_links)').map(c => c.name)
  let migratedLinksSchema = false
  if (!linkCols.includes('is_revoked')) {
    db.run(`ALTER TABLE download_links ADD COLUMN is_revoked INTEGER NOT NULL DEFAULT 0`)
    migratedLinksSchema = true
  }
  if (!linkCols.includes('revoked_at')) {
    db.run(`ALTER TABLE download_links ADD COLUMN revoked_at TEXT`)
    migratedLinksSchema = true
  }
  if (migratedLinksSchema) {
    saveDatabase()
  }

  const folderCols = queryAll('PRAGMA table_info(folders)').map(c => c.name)
  let migratedFoldersSchema = false
  if (!folderCols.includes('is_restricted')) {
    db.run(`ALTER TABLE folders ADD COLUMN is_restricted INTEGER NOT NULL DEFAULT 0`)
    migratedFoldersSchema = true
  }
  if (!folderCols.includes('restriction_reason')) {
    db.run(`ALTER TABLE folders ADD COLUMN restriction_reason TEXT`)
    migratedFoldersSchema = true
  }
  if (migratedFoldersSchema) {
    saveDatabase()
  }

  const chatCols = queryAll('PRAGMA table_info(chat_messages)').map(c => c.name)
  if (!chatCols.includes('recipient_id')) {
    db.run(`ALTER TABLE chat_messages ADD COLUMN recipient_id TEXT`)
    // Los mensajes semilla originales eran del canal general: se convierten en conversaciones 1 a 1
    db.run(`UPDATE chat_messages SET recipient_id = 'user-jessica' WHERE id = 'msg-1' AND recipient_id IS NULL`)
    db.run(`UPDATE chat_messages SET recipient_id = 'user-carlos' WHERE id = 'msg-2' AND recipient_id IS NULL`)
    db.run(`UPDATE chat_messages SET recipient_id = 'user-jessica' WHERE id = 'msg-3' AND recipient_id IS NULL`)
    saveDatabase()
  }

  const emailCols = queryAll('PRAGMA table_info(emails)').map(c => c.name)
  if (!emailCols.includes('delivery_status')) {
    db.run(`ALTER TABLE emails ADD COLUMN delivery_status TEXT NOT NULL DEFAULT 'sent'`)
  }
  if (!emailCols.includes('delivery_note')) {
    db.run(`ALTER TABLE emails ADD COLUMN delivery_note TEXT`)
  }

  seedInitialData()
  const legacyPremiumUsers = queryOne(
    'SELECT COUNT(*) AS count FROM users WHERE plan = ? AND storage_limit = ?',
    ['enterprise', 536870912000]
  )
  if (legacyPremiumUsers?.count > 0) {
    runStatement(
      'UPDATE users SET storage_limit = ? WHERE plan = ? AND storage_limit = ?',
      [1099511627776, 'enterprise', 536870912000]
    )
  }

  const usersToHash = queryAll('SELECT id, password FROM users')
  let migratedPasswords = false
  for (const row of usersToHash) {
    if (row.password && !String(row.password).startsWith('$2')) {
      const hashed = bcrypt.hashSync(String(row.password), 10)
      db.run('UPDATE users SET password = ? WHERE id = ?', [hashed, row.id])
      migratedPasswords = true
    }
  }
  if (migratedPasswords) {
    saveDatabase()
  }
  runStatement(
    `UPDATE files SET url = ?, size = ? WHERE url LIKE '%commondatastorage.googleapis.com%ForBiggerBlazes.mp4%'`,
    ['https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', 1128375]
  )

  const existingEventsCount = queryOne('SELECT COUNT(*) AS count FROM traceability_events')
  if ((existingEventsCount?.count || 0) === 0) {
    const folderNameMap = new Map(queryAll('SELECT id, name FROM folders').map(f => [f.id, f.name]))
    const existingFiles = queryAll('SELECT id, user_id, folder_id, name, size, created_at FROM files')
    for (const fileRow of existingFiles) {
      const folderName = fileRow.folder_id ? (folderNameMap.get(fileRow.folder_id) || 'Carpeta') : null
      db.run(
        `INSERT INTO traceability_events (id, user_id, action, target_type, target_id, target_name, folder_id, folder_name, link_id, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `evt_seed_${fileRow.id}`,
          fileRow.user_id,
          fileRow.folder_id ? 'Archivo guardado en carpeta' : 'Archivo guardado en raíz',
          'file',
          fileRow.id,
          fileRow.name,
          fileRow.folder_id || null,
          folderName,
          null,
          fileRow.folder_id
            ? `Guardado en la carpeta "${folderName}" (${fileRow.size} bytes)`
            : `Guardado en la raíz de la unidad (${fileRow.size} bytes)`,
          fileRow.created_at
        ]
      )
    }
    const existingLinks = queryAll('SELECT id, user_id, target_type, target_id, title, password, created_at FROM download_links')
    const fileMap = new Map(existingFiles.map(f => [f.id, f]))
    for (const linkRow of existingLinks) {
      const targetName = linkRow.target_type === 'folder'
        ? (folderNameMap.get(linkRow.target_id) || linkRow.title)
        : (fileMap.get(linkRow.target_id)?.name || linkRow.title)
      const fId = linkRow.target_type === 'folder' ? linkRow.target_id : (fileMap.get(linkRow.target_id)?.folder_id || null)
      const fName = fId ? (folderNameMap.get(fId) || null) : null
      db.run(
        `INSERT INTO traceability_events (id, user_id, action, target_type, target_id, target_name, folder_id, folder_name, link_id, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `evt_link_${linkRow.id}`,
          linkRow.user_id,
          'Enlace generado',
          linkRow.target_type,
          linkRow.target_id,
          targetName,
          fId,
          fName,
          linkRow.id,
          `${linkRow.title} (${linkRow.password ? 'Con contraseña' : 'Sin contraseña'})`,
          linkRow.created_at
        ]
      )
    }
    saveDatabase()
  }

  return db
}
