import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { useAuth } from './AuthContext'
import BookCover, { BookCard } from './BookCover'
import { Reveal, RevealTitle, SkeletonCards, Stagger, StaggerItem } from './motion'
import { ShelfButton, ShelfNotice } from './Shelf'
import { formatYear, InkRule, LoadError, Stamp, useApi } from './ui'

const SORTS = [['title', 'Title A–Z'], ['author', 'Author A–Z'], ['oldest', 'Oldest first'], ['short', 'Shortest read']]

/** "about 3 h" / "about 40 min" from a reading time in minutes. */
export function readingTime(minutes) {
  if (!minutes) return ''
  return minutes < 60 ? `about ${minutes} min` : `about ${Math.round(minutes / 60)} h`
}

function ContinueReading() {
  const progress = useApi('/reading-progress/')
  const items = progress.data || []
  if (!items.length) return null
  return <section className="continue-reading" aria-labelledby="continue-heading">
    <h2 id="continue-heading" className="eyebrow">Continue reading</h2>
    <Stagger className="continue-row">
      {items.slice(0, 4).map(item => {
        const done = Math.min(1, ((item.chapter - 1) + item.position) / Math.max(1, item.total_chapters))
        return <StaggerItem key={item.book}>
          <Link className="continue-card paper-card" to={`/books/${item.book}/read/${item.chapter}`}>
            <span className="continue-cover"><BookCover book={item.book_detail} size="tiny" /></span>
            <span className="continue-copy">
              <strong>{item.book_detail.title}</strong>
              <span className="meta">{item.chapter_title || `Chapter ${item.chapter}`} · {item.chapter} of {item.total_chapters}</span>
              <span className="progress-track" aria-label={`${Math.round(done * 100)}% read`}><motion.span className="progress-fill" initial={{ scaleX: 0 }} animate={{ scaleX: done }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} /></span>
              <span className="text-link">Continue <span aria-hidden="true">→</span></span>
            </span>
          </Link>
        </StaggerItem>
      })}
    </Stagger>
  </section>
}

export default function FreeLibrary() {
  const { user } = useAuth()
  const books = useApi('/books/?free=true&page_size=100&ordering=title', { auth: false })
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('')
  const [sort, setSort] = useState('title')

  const all = useMemo(() => books.data?.results || [], [books.data])
  const genres = useMemo(() => [...new Set(all.map(book => book.genre).filter(Boolean))].sort(), [all])
  const visible = useMemo(() => {
    const words = query.trim().toLowerCase()
    const list = all.filter(book => (!genre || book.genre === genre) &&
      (!words || `${book.title} ${book.author}`.toLowerCase().includes(words)))
    const by = {
      title: (a, b) => a.title.localeCompare(b.title),
      author: (a, b) => a.author.localeCompare(b.author),
      oldest: (a, b) => (a.published_year ?? 0) - (b.published_year ?? 0),
      short: (a, b) => a.reading_minutes - b.reading_minutes,
    }
    return [...list].sort(by[sort])
  }, [all, query, genre, sort])

  return <main className="page free-library">
    <header className="page-intro free-intro">
      <div>
        <p className="eyebrow">The free library</p>
        <RevealTitle lines={[{ text: 'Classics, free' }, { text: 'to read in full.', em: true }]} />
        <Reveal delay={0.4} y={12}><p className="lede">Every page of {all.length || 'our'} public-domain classics, right here: no limits, no sign-up needed. Read a chapter, then bring your thoughts to a reading circle.</p></Reveal>
      </div>
      <Reveal delay={0.5} y={12} className="free-badge-wrap"><span className="free-seal" aria-hidden="true"><span>Free</span><small>public domain</small></span></Reveal>
    </header>

    {user && <ContinueReading />}

    <Reveal className="collection-controls paper-card" delay={0.1}>
      <label className="search-field">Search the free library<input type="search" placeholder="Title or author" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label>Genre<select value={genre} onChange={event => setGenre(event.target.value)}>
        <option value="">All genres</option>
        {genres.map(name => <option key={name} value={name}>{name}</option>)}
      </select></label>
      <label>Sort by<select value={sort} onChange={event => setSort(event.target.value)}>
        {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </Reveal>

    <p className="result-count" role="status">{books.loading ? 'Opening the free library…' : `${visible.length} free ${visible.length === 1 ? 'book' : 'books'}`}</p>
    <ShelfNotice />
    {books.error && <LoadError error={books.error} onRetry={books.reload} />}
    {books.loading && <SkeletonCards count={6} label="Opening the free library…" />}
    <Stagger key={`${query}|${genre}|${sort}`} className="book-grid" gap={0.04}>
      {visible.map(book => <StaggerItem as="article" className="book-card free-card" key={book.id}>
        <BookCard book={book}>
          <p className="free-meta"><Stamp tone="teal">Free to read</Stamp><span className="meta">{formatYear(book.published_year)} · {readingTime(book.reading_minutes)}</span></p>
          <div className="book-card-actions">
            <Link className="button button-primary button-small" to={`/books/${book.id}/read`} aria-label={`Read ${book.title}`}>Read now</Link>
            <ShelfButton book={book} />
          </div>
        </BookCard>
      </StaggerItem>)}
    </Stagger>
    {!books.loading && !books.error && !visible.length && <div className="empty-state"><h2>No free books match.</h2><p>Try another title, author or genre.</p>
      <button type="button" className="button button-primary" onClick={() => { setQuery(''); setGenre('') }}>Clear filters</button></div>}

    <InkRule />
    <p className="hint credit">Texts from <a className="text-link" href="https://standardebooks.org" target="_blank" rel="noreferrer">Standard Ebooks</a>, carefully proofread public-domain editions (CC0). Covers from Open Library.</p>
  </main>
}
