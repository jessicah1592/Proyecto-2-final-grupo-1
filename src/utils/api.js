export const apiRequest = async (path, options = {}) => {
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  })

  if (!response.ok) {
    const text = await response.text()
    let message = text || `Error HTTP ${response.status}`
    let parsedData = null
    try {
      const parsed = JSON.parse(text)
      parsedData = parsed
      if (parsed?.error) message = parsed.error
    } catch (e) {
    }
    const err = new Error(message)
    err.status = response.status
    err.data = parsedData
    throw err
  }

  return response.json()
}
