import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { tokens } from '../api'
import { ALICE, fakeServer } from './fakeServer'

afterEach(() => vi.unstubAllGlobals())

const renderAt = path => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const book = (id, title, extra = {}) => ({ id, title, author: 'Jane Austen', genre: 'Classics', description: 'About ' + title, cover_url: '', published_year: 1815, avg_rating: null, review_count: 0, free_to_read: false, reading_minutes: 0, ...extra })
const page = results => ({ count: results.length, next: null, previous: null, results })
const emma = book(5, 'Emma', { free_to_read: true, reading_minutes: 640 })
const toc = (progress = null) => ({ book: emma, source_url: 'https://standardebooks.org/ebooks/jane-austen/emma', license: 'Public domain.', reading_minutes: 640, progress,
  chapters: [{ number: 1, title: 'Chapter I', words: 3000 }, { number: 2, title: 'Chapter II', words: 3000 }, { number: 3, title: 'Chapter III', words: 3000 }] })
const chapter = number => [200, { number, title: `Chapter ${number}`, content: `<h2>Chapter ${number}</h2><p>Text of chapter ${number}.</p>`, words: 3000, total: 3, previous: number > 1 ? number - 1 : null, next: number < 3 ? number + 1 : null }]

describe('free library', () => {
  it('has its own menu entry and lists free books with a Read button', async () => {
    const { calls } = fakeServer({
      'GET /books/': () => [200, page([emma, book(6, 'Persuasion', { free_to_read: true, reading_minutes: 400, genre: 'Romance' })])],
      'GET /books/genres/': () => [200, []],
    })
    const user = userEvent.setup()
    renderAt('/')
    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Free library' }))
    expect(await screen.findByRole('link', { name: 'Read Emma' })).toHaveAttribute('href', '/books/5/read')
    expect(calls.some(call => call.path.includes('free=true'))).toBe(true)
    expect(screen.getByText('2 free books')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Search the free library'), 'persu')
    expect(await screen.findByText('1 free book')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Read Emma' })).not.toBeInTheDocument()
  })
})

describe('reader', () => {
  it('opens the first chapter, moves to the next one and saves the place of a signed-in reader', async () => {
    tokens.set({ access: 'A', refresh: 'R' })
    const { calls } = fakeServer({
      'GET /me/': () => [200, ALICE],
      'GET /reading-list/': () => [200, []],
      'GET /books/5/chapters/': () => [200, toc()],
      'GET /books/5/chapters/1/': () => chapter(1),
      'GET /books/5/chapters/2/': () => chapter(2),
      'PUT /reading-progress/5/': body => [200, { book: 5, ...body }],
    })
    const user = userEvent.setup()
    renderAt('/books/5/read')
    expect(await screen.findByText('Text of chapter 1.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next chapter: Chapter II' }))
    expect(await screen.findByText('Text of chapter 2.')).toBeInTheDocument()
    await waitFor(() => expect(calls.filter(call => call.key === 'PUT /reading-progress/5/').map(call => call.body.chapter)).toContain(2))
    expect(screen.getByRole('combobox', { name: 'Chapter' })).toHaveValue('2')
  })

  it('continues from the saved chapter and offers to review at the end', async () => {
    tokens.set({ access: 'A', refresh: 'R' })
    fakeServer({
      'GET /me/': () => [200, ALICE],
      'GET /reading-list/': () => [200, []],
      'GET /books/5/chapters/': () => [200, toc({ chapter: 3, position: 0 })],
      'GET /books/5/chapters/3/': () => chapter(3),
      'PUT /reading-progress/5/': body => [200, body],
    })
    renderAt('/books/5/read')
    expect(await screen.findByText('Text of chapter 3.')).toBeInTheDocument()
    expect(screen.getByText(/you finished emma/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Write a review' })).toHaveAttribute('href', '/books/5#review-heading')
  })

  it('remembers text size and theme', async () => {
    fakeServer({ 'GET /books/5/chapters/': () => [200, toc()], 'GET /books/5/chapters/1/': () => chapter(1) })
    const user = userEvent.setup()
    renderAt('/books/5/read/1')
    await screen.findByText('Text of chapter 1.')
    await user.click(screen.getByRole('button', { name: 'Larger text' }))
    await user.click(screen.getByRole('button', { name: 'Night theme' }))
    expect(localStorage.getItem('bc-reader-size')).toBe('large')
    expect(localStorage.getItem('bc-reader-theme')).toBe('night')
    expect(document.querySelector('main.reader')).toHaveClass('reader-night', 'reader-size-large')
  })
})

describe('book page', () => {
  it('offers the reader for free books and library links for others', async () => {
    fakeServer({
      'GET /books/5/': () => [200, emma],
      'GET /books/5/reviews/': () => [200, []],
      'GET /books/7/': () => [200, book(7, 'Dune', { author: 'Frank Herbert', isbn: '9780441172719' })],
      'GET /books/7/reviews/': () => [200, []],
    })
    const { unmount } = renderAt('/books/5')
    expect(await screen.findByRole('link', { name: 'Start reading' })).toHaveAttribute('href', '/books/5/read')
    unmount()
    renderAt('/books/7')
    expect(await screen.findByRole('link', { name: /open library/i })).toHaveAttribute('href', 'https://openlibrary.org/isbn/9780441172719')
    expect(screen.queryByRole('link', { name: 'Start reading' })).not.toBeInTheDocument()
  })
})
