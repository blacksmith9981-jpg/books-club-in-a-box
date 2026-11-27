import { vi } from 'vitest'

/** Minimal fetch replacement: routes = { 'POST /auth/login/': (body, headers) => [status, json] } (a handler may also return a Promise, to simulate a slow server). */
export function fakeServer(routes) {
  const calls = []
  const fetchMock = vi.fn(async (url, options = {}) => {
    const path = url.replace(/^https?:\/\/[^/]+\/api/, '')
    const key = `${options.method || 'GET'} ${path.split('?')[0]}`
    const body = options.body ? JSON.parse(options.body) : undefined
    calls.push({ key, path, body, headers: options.headers || {} })
    const handler = routes[key]
    if (!handler) return new Response(JSON.stringify({ detail: 'Not found.' }), { status: 404 })
    const [status, json] = await handler(body, options.headers || {}, calls)
    return new Response(json === undefined ? '' : JSON.stringify(json), { status })
  })
  vi.stubGlobal('fetch', fetchMock)
  return { calls, fetchMock }
}

export const ALICE = { id: 1, username: 'alice', email: 'alice@example.com', bio: '', interests: [] }
