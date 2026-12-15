const FULL_NAME_PATTERN = /^[\p{L}\p{M}0-9._ -]+$/u

export const PASSWORD_REQUIREMENT_TEXT =
  'Debe tener mínimo 8 caracteres, al menos una mayúscula, una minúscula y un número.'

export const hasAllowedFullNameCharacters = (name) =>
  typeof name === 'string' && /^[\p{L}\p{M}0-9._ -]*$/u.test(name)

export const isValidFullName = (name) =>
  typeof name === 'string' && name.trim().length > 0 && FULL_NAME_PATTERN.test(name)

export const isStrongPassword = (password) => {
  const value = String(password || '')
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value)
  )
}

export const isAllowedAvatarFile = (file) => {
  if (!file) return false
  const mime = String(file.type || '').toLowerCase()
  const name = String(file.name || '').toLowerCase()
  return (
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    mime === 'image/png' ||
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg') ||
    name.endsWith('.png')
  )
}
