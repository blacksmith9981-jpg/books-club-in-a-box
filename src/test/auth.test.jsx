import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { tokens } from '../api'
import { ALICE, fakeServer } from './fakeServer'

afterEach(() => vi.unstubAllGlobals())

const renderAt = path => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const header = () => document.querySelector('.site-header')

describe('sign in, register, sign out', () => {
  it('signs in with email and shows the username in the header', async () => {
    fakeServer({ 'POST /auth/login/': body => body.password === 'Correct-pass-1' ? [200, { access: 'A', refresh: 'R', user: ALICE }] : [401, { detail: 'Invalid email or password.' }] })
    const user = userEvent.setup()
    renderAt('/login')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'Correct-pass-1')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('link', { name: /signed in as alice/i })).toBeInTheDocument()
    expect(tokens.get()).toEqual({ access: 'A', refresh: 'R' })
  })

  it('shows the server message for wrong credentials and stays signed out', async () => {
    fakeServer({ 'POST /auth/login/': () => [401, { detail: 'Invalid email or password.' }] })
    const user = userEvent.setup()
    renderAt('/login')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')
    expect(screen.getByRole('link', { name: /create an account with this email/i })).toHaveAttribute('href', '/register')
    expect(tokens.get()).toBeNull()
  })

  it('register checks matching passwords before calling the server', async () => {
    const { fetchMock } = fakeServer({})
    const user = userEvent.setup()
    renderAt('/register')
    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'Correct-pass-1')
    await user.type(screen.getByLabelText('Confirm password'), 'Different-pass-1')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText('The two passwords do not match.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('register shows field errors from the server (duplicate email)', async () => {
    fakeServer({ 'POST /auth/register/': () => [400, { email: ['This email is already registered.'] }] })
    const user = userEvent.setup()
    renderAt('/register')
    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'Correct-pass-1')
    await user.type(screen.getByLabelText('Confirm password'), 'Correct-pass-1')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('This email is already registered.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('register creates the account and signs in automatically', async () => {
    const { calls } = fakeServer({
      'POST /auth/register/': () => [201, { id: 1, username: 'alice', email: 'alice@example.com' }],
      'POST /auth/login/': () => [200, { access: 'A', refresh: 'R', user: ALICE }],
    })
    const user = userEvent.setup()
    renderAt('/register')
    await user.type(screen.getByLabelText('Username'), 'alice')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'Correct-pass-1')
    await user.type(screen.getByLabelText('Confirm password'), 'Correct-pass-1')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('link', { name: /signed in as alice/i })).toBeInTheDocument()
    expect(calls.map(call => call.key).slice(0, 2)).toEqual(['POST /auth/register/', 'POST /auth/login/'])
  })

  it('restores a saved session on reload and signs out', async () => {
    tokens.set({ access: 'A', refresh: 'R' })
    const { calls } = fakeServer({ 'GET /me/': () => [200, ALICE], 'POST /auth/logout/': () => [200, {}] })
    const user = userEvent.setup()
    renderAt('/')
    expect(await screen.findByRole('link', { name: /signed in as alice/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(tokens.get()).toBeNull()
    expect(calls.some(call => call.key === 'POST /auth/logout/')).toBe(true)
  })

  it('sends signed-out visitors from /profile to the login page', async () => {
    fakeServer({})
    renderAt('/profile')
    expect(await screen.findByText('Please sign in to continue.')).toBeInTheDocument()
    expect(header()).toHaveTextContent('Sign in')
  })

  it('profile loads and saves username, bio and interests', async () => {
    tokens.set({ access: 'A', refresh: 'R' })
    const { calls } = fakeServer({
      'GET /me/': () => [200, ALICE],
      'GET /books/genres/': () => [200, [{ genre: 'Fantasy', count: 11 }, { genre: 'Poetry', count: 4 }]],
      'PATCH /me/': body => [200, { ...ALICE, ...body }],
    })
    const user = userEvent.setup()
    renderAt('/profile')
    await user.click(await screen.findByRole('button', { name: 'Edit profile' }))
    const bio = await screen.findByLabelText(/a few words about you/i)
    await user.type(bio, 'I read slowly.')
    await user.click(await screen.findByLabelText('Poetry'))
    await user.click(screen.getByRole('button', { name: 'Save profile' }))
    expect(await screen.findByText('Your profile is saved.')).toBeInTheDocument()
    expect(calls.find(call => call.key === 'PATCH /me/').body).toEqual({ username: 'alice', bio: 'I read slowly.', interests: ['Poetry'] })
  })
})
