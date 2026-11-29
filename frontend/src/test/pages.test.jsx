import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { tokens } from '../api'
import { ALICE, fakeServer } from './fakeServer'

afterEach(() => vi.unstubAllGlobals())

const renderAt = path => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const book = (id, title, extra = {}) => ({ id, title, author: 'Author ' + id, genre: 'Classics', description: 'About ' + title, cover_url: '', published_year: 1900, avg_rating: null, review_count: 0, ...extra })
const page = (results, next = null, count = results.length) => ({ count, next, previous: null, results })
const signIn = () => tokens.set({ access: 'A', refresh: 'R' })

describe('book catalog', () => {
  it('lists books from the API and loads more pages', async () => {
    const { calls } = fakeServer({
      'GET /books/genres/': () => [200, [{ genre: 'Classics', count: 3 }]],
      'GET /books/': (_, __, all) => all.at(-1).path.includes('page=2')
        ? [200, page([book(3, 'Third Book')], null, 3)]
        : [200, page([book(1, 'First Book'), book(2, 'Second Book')], 'next', 3)],
    })
    const user = userEvent.setup()
    renderAt('/')
    expect(await screen.findByRole('link', { name: 'First Book' })).toBeInTheDocument()
    expect(screen.getByText('3 books to explore')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /show more books/i }))
    expect(await screen.findByRole('link', { name: 'Third Book' })).toBeInTheDocument()
    expect(calls.filter(call => call.key === 'GET /books/').at(-1).path).toContain('page=2')
  })

  it('sends the search text to the server', async () => {
    const { calls } = fakeServer({
      'GET /books/genres/': () => [200, []],
      'GET /books/': (_, __, all) => all.at(-1).path.includes('search=orwell') ? [200, page([book(9, '1984')])] : [200, page([book(1, 'First Book')])],
    })
    const user = userEvent.setup()
    renderAt('/')
    await screen.findByRole('link', { name: 'First Book' })
    await user.type(screen.getByLabelText('Search the collection'), 'orwell')
    expect(await screen.findByRole('link', { name: '1984' })).toBeInTheDocument()
    expect(calls.some(call => call.path.includes('search=orwell'))).toBe(true)
  })

  it('asks signed-out visitors to sign in before saving', async () => {
    fakeServer({ 'GET /books/genres/': () => [200, []], 'GET /books/': () => [200, page([book(1, 'First Book')])] })
    renderAt('/')
    expect(await screen.findByRole('link', { name: /sign in to save/i })).toBeInTheDocument()
  })
})

describe('Google Books search', () => {
  const dune = { google_volume_id: 'vol1', title: 'Dune Messiah', author: 'Frank Herbert', genre: 'Fiction', description: '', cover_url: '', published_year: 1969, isbn: '', local_id: null }
  const catalog = { 'GET /books/genres/': () => [200, []], 'GET /books/': () => [200, page([])] }

  it('searches Google for the typed text and imports a result', async () => {
    signIn()
    const { calls } = fakeServer({
      ...catalog,
      'GET /me/': () => [200, ALICE],
      'GET /reading-list/': () => [200, []],
      'GET /books/external-search/': () => [200, [dune]],
      'POST /books/import/': () => [201, book(42, 'Dune Messiah')],
      // After an import the collection reloads; answer slowly, like a real server.
      'GET /books/': (_, __, all) => all.some(call => call.key === 'POST /books/import/')
        ? new Promise(resolve => setTimeout(() => resolve([200, page([book(42, 'Dune Messiah')])]), 150))
        : [200, page([])],
    })
    const user = userEvent.setup()
    renderAt('/')
    await user.type(await screen.findByLabelText('Search the collection'), 'dune')
    await user.click(await screen.findByRole('button', { name: 'Search Google Books for “dune”' }))
    expect(await screen.findByText('1 result from Google Books')).toBeInTheDocument()
    expect(calls.find(call => call.key === 'GET /books/external-search/').path).toContain('q=dune')
    const catalogLoads = calls.filter(call => call.key === 'GET /books/').length
    await user.click(screen.getByRole('button', { name: 'Add Dune Messiah to the collection' }))
    expect(await screen.findByRole('link', { name: /open dune messiah/i })).toHaveAttribute('href', '/books/42')
    expect(calls.find(call => call.key === 'POST /books/import/').body).toEqual({ google_volume_id: 'vol1' })
    // The collection reloads to include the new book; the Google results must stay on screen.
    await waitFor(() => expect(calls.filter(call => call.key === 'GET /books/').length).toBeGreaterThan(catalogLoads))
    expect(await screen.findByText('1 result from Google Books')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open dune messiah/i })).toBeInTheDocument()
  })

  it('asks visitors to sign in before importing and shows the unavailable message', async () => {
    let available = true
    fakeServer({
      ...catalog,
      'GET /books/external-search/': () => available ? [200, [dune]] : [503, { detail: 'Google Books is unavailable right now.' }],
    })
    const user = userEvent.setup()
    renderAt('/')
    await user.type(await screen.findByLabelText('Search the collection'), 'dune')
    await user.click(await screen.findByRole('button', { name: /search google books/i }))
    expect(await screen.findByRole('link', { name: '+ Sign in to add' })).toBeInTheDocument()

    available = false
    await user.type(screen.getByLabelText('Search the collection'), 's')
    await user.click(await screen.findByRole('button', { name: 'Search Google Books for “dunes”' }))
    expect(await screen.findByText('Google Books is unavailable right now.')).toBeInTheDocument()
  })
})

describe('reading list', () => {
  it('saves a book and changes its status', async () => {
    signIn()
    const shelf = []
    const { calls } = fakeServer({
      'GET /me/': () => [200, ALICE],
      'GET /books/genres/': () => [200, []],
      'GET /books/': () => [200, page([book(1, 'First Book')])],
      'GET /reading-list/': () => [200, shelf],
      'POST /reading-list/': body => { const item = { id: 5, book: body.book, book_detail: book(1, 'First Book'), status: 'want_to_read' }; shelf.push(item); return [201, item] },
      'PATCH /reading-list/1/': body => [200, { ...shelf[0], status: body.status }],
    })
    const user = userEvent.setup()
    renderAt('/')
    await user.click(await screen.findByRole('button', { name: 'Save First Book to shelf' }))
    expect(await screen.findByRole('button', { name: 'Remove First Book from shelf' })).toHaveTextContent('Want to read')
    expect(calls.find(call => call.key === 'POST /reading-list/').body).toEqual({ book: 1 })

    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'My shelf' }))
    await user.selectOptions(await screen.findByLabelText('Reading status'), 'finished')
    expect(await screen.findByText(/marked as “Finished”/)).toBeInTheDocument()
    expect(calls.find(call => call.key === 'PATCH /reading-list/1/').body).toEqual({ status: 'finished' })
  })
})

describe('book detail and reviews', () => {
  it('shows other readers’ reviews and publishes my review', async () => {
    signIn()
    const { calls } = fakeServer({
      'GET /me/': () => [200, ALICE],
      'GET /reading-list/': () => [200, []],
      'GET /books/7/': () => [200, book(7, 'Middlemarch', { review_count: 1, avg_rating: 4 })],
      'GET /books/7/reviews/': () => [200, [{ id: 1, book: 7, user: { id: 2, username: 'bob' }, rating: 4, text: 'Rich and slow.', created_at: '2026-11-20T10:00:00Z' }]],
      'POST /books/7/reviews/': body => [201, { id: 2, book: 7, user: { id: 1, username: 'alice' }, created_at: '2026-11-26T10:00:00Z', ...body }],
      'GET /clubs/': () => [200, page([])],
    })
    const user = userEvent.setup()
    renderAt('/books/7')
    expect(await screen.findByText('Rich and slow.')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: /5 stars/ }))
    await user.type(screen.getByLabelText('Your review'), 'A whole town on the page.')
    await user.click(screen.getByRole('button', { name: 'Publish review' }))
    expect(await screen.findByText('Thank you, your review is published.')).toBeInTheDocument()
    expect(calls.find(call => call.key === 'POST /books/7/reviews/').body).toEqual({ rating: 5, text: 'A whole town on the page.' })
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  })

  it('recommends a book to a reader and shows field errors', async () => {
    signIn()
    fakeServer({
      'GET /me/': () => [200, ALICE],
      'GET /reading-list/': () => [200, []],
      'GET /books/7/': () => [200, book(7, 'Middlemarch')],
      'GET /books/7/reviews/': () => [200, []],
      'GET /clubs/': () => [200, page([])],
      'POST /recommendations/': body => body.to_username === 'ghost'
        ? [400, { to_username: ['No reader with this username.'] }]
        : [201, { id: 1, to_user: { id: 2, username: body.to_username }, club_detail: null }],
    })
    const user = userEvent.setup()
    renderAt('/books/7')
    const username = await screen.findByLabelText('Reader’s username')
    await user.type(username, 'ghost')
    await user.click(screen.getByRole('button', { name: 'Send recommendation' }))
    expect(await screen.findByText('No reader with this username.', { selector: '.field-error' })).toBeInTheDocument()
    await user.clear(username)
    await user.type(username, 'bob')
    await user.click(screen.getByRole('button', { name: 'Send recommendation' }))
    expect(await screen.findByText('Recommendation sent to bob.')).toBeInTheDocument()
  })
})

describe('clubs and discussions', () => {
  const club = (extra = {}) => ({ id: 3, name: 'Classics Circle', description: 'Old books.', creator: { id: 9, username: 'amna' }, current_book: null, current_book_detail: null, member_count: 1, is_member: false, created_at: '2026-11-01T10:00:00Z', ...extra })
  const discussion = { id: 11, club: 3, author: { id: 9, username: 'amna' }, title: '', content: 'Who changed your mind?', comment_count: 1, like_count: 0, liked: false, last_activity: '2026-11-02T11:00:00Z', created_at: '2026-11-02T10:00:00Z', updated_at: '2026-11-02T10:00:00Z' }
  const reply = { id: 21, discussion: 11, author: { id: 9, username: 'amna' }, content: 'Darcy, of course.', like_count: 2, liked: false, created_at: '2026-11-02T11:00:00Z', updated_at: '2026-11-02T11:00:00Z' }

  it('lets visitors read but only members post; joining unlocks the form', async () => {
    signIn()
    let member = false
    const { calls } = fakeServer({
      'GET /me/': () => [200, ALICE],
      'GET /reading-list/': () => [200, []],
      'GET /clubs/3/': () => [200, club({ is_member: member, member_count: member ? 2 : 1 })],
      'GET /clubs/3/members/': () => [200, [{ user: { id: 9, username: 'amna' }, role: 'admin', joined_at: '' }]],
      'GET /clubs/3/discussions/': () => [200, page([discussion])],
      'GET /discussions/11/comments/': () => [200, [{ id: 21, discussion: 11, author: { id: 9, username: 'amna' }, content: 'Darcy, of course.', created_at: '2026-11-02T11:00:00Z', updated_at: '2026-11-02T11:00:00Z' }]],
      'POST /clubs/3/join/': () => { member = true; return [201, { detail: 'You joined the club.' }] },
      'POST /clubs/3/discussions/': body => [201, { ...discussion, id: 12, author: { id: 1, username: 'alice' }, content: body.content, comment_count: 0 }],
    })
    const user = userEvent.setup()
    renderAt('/clubs/3')
    expect(await screen.findByText('Who changed your mind?')).toBeInTheDocument()
    expect(screen.queryByLabelText('Start a discussion')).not.toBeInTheDocument()

    expect(screen.getByRole('link', { name: /1 reply/ })).toHaveAttribute('href', '/clubs/3/discussions/11')
    expect(screen.getByText('♡ 0')).toBeInTheDocument()  // visitors see likes but cannot like

    await user.click(screen.getByRole('button', { name: 'Join this circle' }))
    const box = await screen.findByLabelText('Start a discussion')
    await user.type(box, 'Starting chapter two tonight.')
    await user.click(screen.getByRole('button', { name: 'Publish discussion' }))
    const article = (await screen.findByText('Starting chapter two tonight.')).closest('article')
    await user.click(within(article).getByRole('button', { name: 'Discussion actions' }))
    expect(await within(article).findByRole('menuitem', { name: 'Edit' })).toBeInTheDocument()
    expect(calls.some(call => call.key === 'POST /clubs/3/join/')).toBe(true)
  })

  it('thread page shows replies, lets members like and reply', async () => {
    signIn()
    const { calls } = fakeServer({
      'GET /me/': () => [200, ALICE],
      'GET /reading-list/': () => [200, []],
      'GET /clubs/3/': () => [200, club({ is_member: true, member_count: 2 })],
      'GET /discussions/11/': () => [200, discussion],
      'GET /discussions/11/comments/': () => [200, [reply]],
      'POST /comments/21/like/': () => [200, { liked: true, like_count: 3 }],
      'POST /discussions/11/comments/': body => [201, { ...reply, id: 22, author: { id: 1, username: 'alice' }, content: body.content, like_count: 0 }],
    })
    const user = userEvent.setup()
    renderAt('/clubs/3/discussions/11')
    expect(await screen.findByText('Darcy, of course.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('A discussion in Classics Circle')
    await user.click(await screen.findByRole('button', { name: 'Like amna’s reply (2 likes)' }))
    expect(await screen.findByRole('button', { name: 'Unlike amna’s reply (3 likes)' })).toHaveAttribute('aria-pressed', 'true')
    await user.type(screen.getByLabelText('Add a reply'), 'Agreed!')
    await user.click(screen.getByRole('button', { name: 'Post reply' }))
    expect(await screen.findByText('Agreed!')).toBeInTheDocument()
    expect(calls.find(call => call.key === 'POST /discussions/11/comments/').body).toEqual({ content: 'Agreed!' })
  })

  it('opens a reader’s public profile', async () => {
    fakeServer({
      'GET /readers/amna/': () => [200, { id: 9, username: 'amna', bio: 'Slow reader.', interests: ['Classics'], date_joined: '2026-11-01T10:00:00Z',
        stats: { shelf: 4, finished: 2, reviews: 1, clubs: 1 }, currently_reading: [book(5, 'Emma')], clubs: [{ id: 3, name: 'Classics Circle', role: 'admin', current_book: null }],
        recent_reviews: [{ id: 1, rating: 5, text: 'Loved it.', created_at: '2026-11-02T10:00:00Z', book: book(6, 'Persuasion') }] }],
    })
    renderAt('/readers/amna')
    expect(await screen.findByRole('heading', { level: 1, name: 'amna' })).toBeInTheDocument()
    expect(screen.getByText('Slow reader.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /classics circle/i })).toHaveAttribute('href', '/clubs/3')
    expect(screen.getByRole('link', { name: 'Persuasion' })).toHaveAttribute('href', '/books/6')
  })

  it('lists clubs from the API', async () => {
    fakeServer({ 'GET /clubs/': () => [200, page([club()])] })
    renderAt('/clubs')
    expect(await screen.findByRole('link', { name: 'Classics Circle' })).toBeInTheDocument()
    expect(screen.getByText('1 reading circle to discover')).toBeInTheDocument()
  })
})

describe('NFR-03 usability: clearly labelled navigation', () => {
  it('labels browsing, searching, clubs and discussions', async () => {
    const club = { id: 3, name: 'Classics Circle', description: 'Old books.', creator: { id: 9, username: 'amna' }, current_book_detail: null, member_count: 1, is_member: false, created_at: '2026-11-01T10:00:00Z' }
    fakeServer({
      'GET /books/genres/': () => [200, []],
      'GET /books/': () => [200, page([book(1, 'First Book')])],
      'GET /clubs/': () => [200, page([club])],
      'GET /clubs/3/': () => [200, club],
      'GET /clubs/3/members/': () => [200, []],
      'GET /clubs/3/discussions/': () => [200, page([])],
    })
    const user = userEvent.setup()
    renderAt('/')
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    for (const label of ['Discover', 'Clubs', 'My shelf', 'Reader picks']) expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument()
    expect(await screen.findByLabelText('Search the collection')).toBeInTheDocument()
    expect(screen.getByLabelText('Genre')).toBeInTheDocument()
    await user.click(within(nav).getByRole('link', { name: 'Clubs' }))
    expect(await screen.findByLabelText('Find a reading circle')).toBeInTheDocument()
    await user.click(await screen.findByRole('link', { name: 'Classics Circle' }))
    expect(await screen.findByRole('tab', { name: 'Discussion' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('heading', { name: 'The conversation continues.' })).toBeInTheDocument()
  })
})
