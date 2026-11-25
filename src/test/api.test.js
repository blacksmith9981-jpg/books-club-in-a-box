import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, authApi, LOGOUT_EVENT, tokens } from '../api'
import { ALICE, fakeServer } from './fakeServer'

afterEach(() => vi.unstubAllGlobals())

describe('api client', () => {
  it('sends the access token on requests when signed in', async () => {
    const { calls } = fakeServer({ 'GET /me/': () => [200, ALICE] })
    tokens.set({ access: 'A1', refresh: 'R1' })
    await api.get('/me/')
    expect(calls[0].headers.Authorization).toBe('Bearer A1')
  })

  it('does not send a token for public auth calls', async () => {
    const { calls } = fakeServer({ 'POST /auth/login/': () => [200, { access: 'A', refresh: 'R', user: ALICE }] })
    tokens.set({ access: 'OLD', refresh: 'OLD' })
    await authApi.login({ email: 'alice@example.com', password: 'x' })
    expect(calls[0].headers.Authorization).toBeUndefined()
    expect(tokens.get()).toEqual({ access: 'A', refresh: 'R' })
  })

  it('renews an expired access token once, saves the rotated pair, and retries', async () => {
    const { calls } = fakeServer({
      'GET /me/': (_, headers) => headers.Authorization === 'Bearer A2' ? [200, ALICE] : [401, { detail: 'Token expired' }],
      'POST /auth/token/refresh/': body => body.refresh === 'R1' ? [200, { access: 'A2', refresh: 'R2' }] : [401, {}],
    })
    tokens.set({ access: 'A1', refresh: 'R1' })
    await expect(api.get('/me/')).resolves.toEqual(ALICE)
    expect(tokens.get()).toEqual({ access: 'A2', refresh: 'R2' })
    expect(calls.map(call => call.key)).toEqual(['GET /me/', 'POST /auth/token/refresh/', 'GET /me/'])
  })

  it('signs out locally when the refresh token is no longer valid', async () => {
    fakeServer({
      'GET /me/': () => [401, { detail: 'Token expired' }],
      'POST /auth/token/refresh/': () => [401, { detail: 'Token is blacklisted' }],
    })
    tokens.set({ access: 'A1', refresh: 'R1' })
    const listener = vi.fn()
    window.addEventListener(LOGOUT_EVENT, listener)
    await expect(api.get('/me/')).rejects.toMatchObject({ status: 401 })
    expect(tokens.get()).toBeNull()
    expect(listener).toHaveBeenCalled()
    window.removeEventListener(LOGOUT_EVENT, listener)
  })

  it('turns validation errors into a message plus per-field messages', async () => {
    fakeServer({ 'POST /auth/register/': () => [400, { email: ['This email is already registered.'], password: ['Too short.', 'Too common.'] }] })
    const error = await authApi.register({ username: 'a', email: 'b', password: 'c' }).catch(e => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('This email is already registered.')
    expect(error.fields).toEqual({ email: 'This email is already registered.', password: 'Too short. Too common.' })
  })

  it('explains clearly when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))
    const error = await api.get('/books/').catch(e => e)
    expect(error.status).toBe(0)
    expect(error.message).toMatch(/cannot reach/i)
  })

  it('logout blacklists the refresh token and forgets both tokens', async () => {
    const { calls } = fakeServer({ 'POST /auth/logout/': () => [200, { detail: 'Logged out.' }] })
    tokens.set({ access: 'A1', refresh: 'R1' })
    await authApi.logout()
    expect(calls[0].body).toEqual({ refresh: 'R1' })
    expect(tokens.get()).toBeNull()
  })
})
