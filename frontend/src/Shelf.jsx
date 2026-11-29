import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { api } from './api'
import { useAuth } from './AuthContext'
import { BookCard } from './BookCover'
import { RevealTitle, Reveal, SkeletonCards } from './motion'
import { LoadError, Segmented } from './ui'

export const STATUSES = [
  ['want_to_read', 'Want to read'],
  ['reading', 'Currently reading'],
  ['finished', 'Finished'],
]
export const statusLabel = Object.fromEntries(STATUSES)

const ShelfContext = createContext(null)

export function ShelfProvider({ children }) {
  const { user } = useAuth()
  const [items, setItems] = useState([])       // reading-list entries from the API
  const [state, setState] = useState({ loading: false, error: null })
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(() => new Set())

  const load = useCallback(() => {
    if (!user) { setItems([]); return }
    setState({ loading: true, error: null })
    api.get('/reading-list/')
      .then(data => { setItems(data); setState({ loading: false, error: null }) })
      .catch(error => setState({ loading: false, error }))
  }, [user])
  useEffect(() => { load() }, [load])

  const byBook = useMemo(() => new Map(items.map(item => [item.book, item])), [items])

  const withBusy = useCallback(async (bookId, work) => {
    setBusy(current => new Set(current).add(bookId))
    try { await work() } finally {
      setBusy(current => { const next = new Set(current); next.delete(bookId); return next })
    }
  }, [])

  const toggle = useCallback(book => withBusy(book.id, async () => {
    try {
      if (byBook.has(book.id)) {
        await api.delete(`/reading-list/${book.id}/`)
        setItems(current => current.filter(item => item.book !== book.id))
        setNotice(`${book.title} removed from your shelf.`)
      } else {
        const created = await api.post('/reading-list/', { book: book.id })
        setItems(current => [created, ...current])
        setNotice(`${book.title} saved to your shelf.`)
      }
    } catch (error) {
      setNotice(`Could not update your shelf: ${error.message}`)
    }
  }), [byBook, withBusy])

  const setStatus = useCallback((book, status) => withBusy(book.id, async () => {
    try {
      const updated = await api.patch(`/reading-list/${book.id}/`, { status })
      setItems(current => current.map(item => item.book === book.id ? updated : item))
      setNotice(`${book.title} marked as “${statusLabel[status]}”.`)
    } catch (error) {
      setNotice(`Could not change the status: ${error.message}`)
    }
  }), [withBusy])

  const value = useMemo(() => ({ items, byBook, toggle, setStatus, notice, busy, ...state, reload: load }), [items, byBook, toggle, setStatus, notice, busy, state, load])
  return <ShelfContext.Provider value={value}>{children}</ShelfContext.Provider>
}

export function useShelf() {
  return useContext(ShelfContext)
}

export function ShelfButton({ book, large = false }) {
  const { user } = useAuth()
  const { byBook, toggle, busy } = useShelf()
  const location = useLocation()
  const className = `shelf-button${large ? ' shelf-button-large' : ''}`
  if (!user) return <Link className={className} to="/login" state={{ from: location.pathname + location.hash }}>+ Sign in to save</Link>
  const entry = byBook.get(book.id)
  const working = busy.has(book.id)
  return <motion.button className={className} aria-pressed={Boolean(entry)} disabled={working} whileTap={{ scale: 0.95 }}
    aria-label={entry ? `Remove ${book.title} from shelf` : `Save ${book.title} to shelf`}
    onClick={() => toggle(book)}>
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={working ? 'busy' : entry ? entry.status : 'none'} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.18 }}>
        {working ? 'Saving…' : entry ? `✓ ${statusLabel[entry.status]} · Remove` : '+ Save to my shelf'}
      </motion.span>
    </AnimatePresence>
  </motion.button>
}

export function ShelfNotice() {
  const { notice } = useShelf()
  return <p className="toast-line shelf-notice" role="status">{notice}</p>
}

export default function Shelf() {
  const { items, loading, error, reload, setStatus, busy } = useShelf()
  const [filter, setFilter] = useState('all')
  const visible = filter === 'all' ? items : items.filter(item => item.status === filter)
  const count = status => items.filter(item => item.status === status).length

  return <main className="page">
    <header className="page-intro">
      <p className="eyebrow">Your personal reading list</p>
      <RevealTitle lines={[{ text: 'A little space' }, { text: 'for your next escape.', em: true }]} />
      <Reveal delay={0.4} y={12}><p className="lede">The books you want to read, are reading, and have finished, all in one place.</p></Reveal>
    </header>
    <div className="shelf-stats">
      {[['all', 'On the shelf', items.length], ...STATUSES.map(([value, label]) => [value, label, count(value)])].map(([value, label, number]) =>
        <div className="stat" key={value}><span className="stat-number">{number}</span><span className="stat-label">{label}</span></div>)}
    </div>
    <Segmented id="shelf" label="Filter by reading status" value={filter} onChange={setFilter}
      options={[['all', `All (${items.length})`], ...STATUSES.map(([value, label]) => [value, `${label} (${count(value)})`])]} />
    <ShelfNotice />
    {loading && <SkeletonCards count={3} label="Opening your shelf…" />}
    {error && <LoadError error={error} onRetry={reload} />}
    {!loading && !error && (visible.length ? <>
      <p className="result-count">{visible.length} {visible.length === 1 ? 'book' : 'books'}{filter !== 'all' ? ` · ${statusLabel[filter]}` : ''}</p>
      <motion.div className="book-grid" layout>
        <AnimatePresence mode="popLayout">
          {visible.map(item => {
            const book = item.book_detail
            return <motion.article layout className="book-card" key={item.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.3 }}>
              <BookCard book={book}>
                <label className="status-picker">Reading status
                  <select value={item.status} disabled={busy.has(book.id)} onChange={event => setStatus(book, event.target.value)}>
                    {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <ShelfButton book={book} />
              </BookCard>
            </motion.article>
          })}
        </AnimatePresence>
      </motion.div>
    </> : <Reveal className="empty-state empty-shelf">
      <div className="empty-books" aria-hidden="true"><span /><span /><span /></div>
      <h2>{filter === 'all' ? 'Every shelf starts with one book.' : `Nothing marked “${statusLabel[filter]}” yet.`}</h2>
      <p>{filter === 'all' ? 'Explore the collection and save something that speaks to you.' : 'Change a book’s status from the list, or browse the collection.'}</p>
      <Link className="button button-primary" to="/#collection">Find a book</Link></Reveal>)}
  </main>
}
