// One place for all calls to your PHP API.
// Set VITE_API_BASE_URL to the API base in staging; defaults to same-origin /api.
//
// DEMO MODE: if the PHP API is not reachable yet (no XAMPP, endpoint not written),
// the first call to auth.php fails and we switch to an in-browser demo (mock.js)
// that follows the SAME endpoints and rules. Once your PHP answers with JSON,
// the real API is used automatically and demo mode never turns on.

import { handle, resetMock } from './mock.js'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '')
let mock = false

async function real(path, options) {
  const res = await fetch(`${apiBaseUrl}/${path}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: apiBaseUrl.startsWith('/') ? 'same-origin' : 'include',
    ...options,
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = undefined }
  if (data === undefined) {
    const err = new Error('API did not return JSON')
    err.notJson = true
    throw err
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return data
}

async function request(path, options = {}) {
  if (mock) return handle(options.method || 'GET', path, options.body ? JSON.parse(options.body) : {})
  try {
    return await real(path, options)
  } catch (e) {
    const unreachable = e.notJson || e instanceof TypeError
    if (unreachable && path.startsWith('auth.php')) {
      mock = true
      return handle(options.method || 'GET', path, options.body ? JSON.parse(options.body) : {})
    }
    throw e
  }
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  del: (path) => request(path, { method: 'DELETE' }),
  isDemo: () => mock,
  resetDemo: () => resetMock(),
}
