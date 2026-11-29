import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from './api'
import { BookCard } from './BookCover'
import GoogleSearch from './GoogleSearch'
import { Reveal, SkeletonCards, Stagger, StaggerItem } from './motion'
import { ShelfButton, ShelfNotice } from './Shelf'
import { InkRule, LoadError, RatingSummary, Stamp, useApi, useDebounced } from './ui'

const PAGE_SIZE = 24
const SORTS = [['title', 'Title A–Z'], ['author', 'Author A–Z'], ['newest', 'Newest first'], ['oldest', 'Oldest first'], ['rating', 'Highest rated']]

export default function Collection() {
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('')
  const [ordering, setOrdering] = useState('title')
  const [freeOnly, setFreeOnly] = useState(false)
  const search = useDebounced(query.trim(), 300)
  const genres = useApi('/books/genres/', { auth: false })

  const [books, setBooks] = useState([])
  const [count, setCount] = useState(0)
  const [nextPage, setNextPage] = useState(null)
  const [status, setStatus] = useState({ loading: true, error: null, more: false })
  const [version, setVersion] = useState(0)

  const params = page => new URLSearchParams({ page, page_size: PAGE_SIZE, ordering, ...(search && { search }), ...(genre && { genre }), ...(freeOnly && { free: 'true' }) })

  useEffect(() => {
    let active = true
    setStatus({ loading: true, error: null, more: false })
    api.get(`/books/?${params(1)}`, { auth: false })
      .then(data => {
        if (!active) return
        setBooks(data.results); setCount(data.count); setNextPage(data.next ? 2 : null)
        setStatus({ loading: false, error: null, more: false })
      })
      .catch(error => { if (active) setStatus({ loading: false, error, more: false }) })
    return () => { active = false }
    // params() only depends on the values below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, genre, ordering, freeOnly, version])

  async function loadMore() {
    setStatus(current => ({ ...current, more: true, error: null }))
    try {
      const data = await api.get(`/books/?${params(nextPage)}`, { auth: false })
      setBooks(current => [...current, ...data.results])
      setNextPage(data.next ? nextPage + 1 : null)
      setStatus({ loading: false, error: null, more: false })
    } catch (error) {
      setStatus({ loading: false, error, more: false })
    }
  }

  function reset() { setQuery(''); setGenre(''); setOrdering('title'); setFreeOnly(false) }

  return <section className="collection" id="collection" aria-labelledby="collection-title">
    <Reveal className="section-head"><div><p className="eyebrow">The reading room · The full collection</p>
      <h2 id="collection-title">Your next <em>chapter.</em></h2><InkRule /></div></Reveal>
    <Reveal className="collection-controls paper-card" delay={0.1}>
      <label className="search-field">Search the collection<input type="search" placeholder="Book title or author" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label>Genre<select value={genre} onChange={event => setGenre(event.target.value)}>
        <option value="">All books</option>
        {(genres.data || []).map(row => <option key={row.genre} value={row.genre}>{row.genre} ({row.count})</option>)}
      </select></label>
      <label>Sort by<select value={ordering} onChange={event => setOrdering(event.target.value)}>
        {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </Reveal>
    <div className="result-row">
      <p className="result-count" role="status">{status.loading ? 'Searching the shelves…' : `${count} ${count === 1 ? 'book' : 'books'} to explore`}</p>
      <button type="button" className={`chip${freeOnly ? ' selected' : ''}`} aria-pressed={freeOnly} onClick={() => setFreeOnly(value => !value)}>Free to read only</button>
    </div>
    <ShelfNotice />
    {status.error && <LoadError error={status.error} onRetry={() => setVersion(value => value + 1)} />}
    {status.loading && !books.length && <SkeletonCards count={6} label="Gathering the collection…" />}
    <Stagger key={`${search}|${genre}|${ordering}|${freeOnly}`} className="book-grid" aria-busy={status.loading} gap={0.05}>
      {books.map(book => <StaggerItem as="article" className="book-card" key={book.id}>
        <BookCard book={book}>
          {book.free_to_read && <p className="free-meta"><Stamp tone="teal">Free to read</Stamp></p>}
          <p className="book-rating"><RatingSummary book={book} /></p>
          <details><summary>About this book</summary><p>{book.description || 'No description yet.'}</p></details>
          <div className="book-card-actions"><ShelfButton book={book} />
            {book.free_to_read
              ? <Link className="review-link" to={`/books/${book.id}/read`} aria-label={`Read ${book.title} free`}>Read free <span aria-hidden="true">→</span></Link>
              : <Link className="review-link" to={`/books/${book.id}`}>Read & review <span aria-hidden="true">→</span></Link>}</div>
        </BookCard>
      </StaggerItem>)}
    </Stagger>
    {nextPage && !status.loading && <div className="load-more"><button type="button" className="button button-primary" onClick={loadMore} disabled={status.more}>{status.more ? 'Loading…' : `Show more books (${books.length} of ${count})`}</button></div>}
    {!status.loading && !status.error && !books.length && <div className="empty-state"><h3>No books found.</h3><p>Try another title, author, or genre.</p><button className="button button-primary" onClick={reset}>Reset filters</button></div>}
    {search && <GoogleSearch key={search} query={search} onImported={() => { setVersion(value => value + 1); genres.reload() }} />}
  </section>
}
