/**
 * The one place the frontend talks to the Django API.
 *
 * - Adds "Authorization: Bearer <access>" when the reader is signed in.
 * - When the access token expires (401), it asks for a new one with the refresh
 *   token ONCE, saves the rotated pair, and repeats the original request.
 * - Turns every failure into an ApiError with a readable `message` and the
 *   per-field messages in `fields` (for forms).
 *
 * Tokens are kept in localStorage so a reader stays signed in after reload.
 * Trade-off (documented in docs/DECISIONS.md): a script injected into the page
 * could read them, so the app never renders user text as HTML.
 */
export const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '')
const TOKEN_KEY = 'books-club-auth'
export const LOGOUT_EVENT = 'books-club:logged-out'

export class ApiError extends Error {
  constructor(status, data, fallback) {
    super(messageFrom(data) || fallback || `Request failed (${status}).`)
    this.status = status
    this.data = data
    this.fields = fieldErrors(data)
  }
}

function messageFrom(data) {
  if (!data || typeof data !== 'object') return ''
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.non_field_errors)) return data.non_field_errors.join(' ')
  const first = Object.values(data).find(value => Array.isArray(value) || typeof value === 'string')
  return Array.isArray(first) ? String(first[0]) : first || ''
}

function fieldErrors(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  return Object.fromEntries(Object.entries(data)
    .filter(([key]) => key !== 'detail')
    .map(([key, value]) => [key, Array.isArray(value) ? value.join(' ') : String(value)]))
}

export const tokens = {
  get() {
    try {
      const saved = JSON.parse(localStorage.getItem(TOKEN_KEY))
      return saved && typeof saved.access === 'string' && typeof saved.refresh === 'string' ? saved : null
    } catch { return null }
  },
  set(pair) { localStorage.setItem(TOKEN_KEY, JSON.stringify({ access: pair.access, refresh: pair.refresh })) },
  clear() { localStorage.removeItem(TOKEN_KEY) },
}

async function send(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let response
  try {
    response = await fetch(API_URL + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, null, 'Cannot reach the Books Club server. Please check that the backend is running and try again.')
  }
  const text = await response.text()
  let data = null
  if (text) {
    try { data = JSON.parse(text) } catch { data = null }
  }
  return { response, data }
}

let refreshing = null
async function refreshTokens() {
  // Several requests may fail at once; share a single refresh call between them.
  if (!refreshing) {
    refreshing = (async () => {
      const current = tokens.get()
      if (!current) return null
      const { response, data } = await send('/auth/token/refresh/', { method: 'POST', body: { refresh: current.refresh } })
      if (!response.ok || !data?.access) return null
      const next = { access: data.access, refresh: data.refresh || current.refresh }
      tokens.set(next)
      return next
    })().catch(() => null).finally(() => { refreshing = null })
  }
  return refreshing
}

function signOutLocally() {
  tokens.clear()
  window.dispatchEvent(new Event(LOGOUT_EVENT))
}

export async function request(path, options = {}) {
  const stored = tokens.get()
  let { response, data } = await send(path, { ...options, token: options.auth === false ? null : stored?.access })

  if (response.status === 401 && stored && options.auth !== false) {
    const next = await refreshTokens()
    if (next) {
      ({ response, data } = await send(path, { ...options, token: next.access }))
    } else {
      signOutLocally()
      throw new ApiError(401, data, 'Your session has ended. Please sign in again.')
    }
  }
  if (!response.ok) throw new ApiError(response.status, data)
  return data
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body: body ?? {} }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
}

// ---- Accounts ------------------------------------------------------------
export const authApi = {
  register: ({ username, email, password }) => api.post('/auth/register/', { username, email, password }, { auth: false }),
  async login({ email, password }) {
    const data = await api.post('/auth/login/', { email, password }, { auth: false })
    tokens.set(data)
    return data.user
  },
  async logout() {
    const current = tokens.get()
    try {
      if (current) await api.post('/auth/logout/', { refresh: current.refresh })
    } catch {
      // If the access token was renewed during the call, the refresh token rotated: retire the new one too.
      const renewed = tokens.get()
      if (renewed && renewed.refresh !== current?.refresh) {
        try { await api.post('/auth/logout/', { refresh: renewed.refresh }) } catch { /* ignore */ }
      }
    }
    tokens.clear()
  },
  me: () => api.get('/me/'),
  updateMe: changes => api.patch('/me/', changes),
}
