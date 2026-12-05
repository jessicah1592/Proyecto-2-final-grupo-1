const FULL_NAME_PATTERN = /^[\p{L}\p{M}0-9._ -]+$/u

export const hasAllowedFullNameCharacters = (name) =>
  typeof name === 'string' && /^[\p{L}\p{M}0-9._ -]*$/u.test(name)

export const isValidFullName = (name) =>
  typeof name === 'string' && name.trim().length > 0 && FULL_NAME_PATTERN.test(name)
