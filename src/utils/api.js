export const apiRequest = async (path, options = {}) => {
  const response = await fetch(`/api${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  })

  if (!response.ok) {
    const text = await response.text()
    let message = text || `Error HTTP ${response.status}`
    try {
      const parsed = JSON.parse(text)
      if (parsed?.error) message = parsed.error
    } catch (e) {
    }
    const err = new Error(message)
    err.status = response.status
    throw err
  }

  return response.json()
}
