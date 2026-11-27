import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { api } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import { EASE, Reveal, RevealTitle } from './motion'
import { colorFor, LoadError, Stamp, useApi, useDebounced } from './ui'

export default function CreateClub() {
  const { user } = useAuth()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [book, setBook] = useState(null)
  const [query, setQuery] = useState('')
  const search = useDebounced(query.trim(), 300)
  const results = useApi(`/books/?page_size=8${search ? `&search=${encodeURIComponent(search)}` : '&ordering=rating'}`, { auth: false })
  const [errors, setErrors] = useState({})
  const [alert, setAlert] = useState(null)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function submit(event) {
    event.preventDefault()
    if (!name.trim() || !description.trim()) return
    setBusy(true); setErrors({}); setAlert(null)
    try {
      const club = await api.post('/clubs/', { name: name.trim(), description: description.trim(), current_book: book?.id ?? null })
      navigate('/clubs/' + club.id)
    } catch (error) {
      setErrors(error.fields || {}); setAlert(error); setBusy(false)
    }
  }

  return <main className="page">
    <Link className="back-link" to="/clubs">← All circles</Link>
    <header className="page-intro"><p className="eyebrow">Make room for conversation</p>
      <RevealTitle lines={[{ text: 'Start your' }, { text: 'own circle.', em: true }]} />
      <Reveal delay={0.4} y={12}><p className="lede">You’ll be the circle’s founder and its first member.</p></Reveal></header>
    <div className="create-layout">
      <form className="paper-card form-stack" onSubmit={submit}>
        {alert && <LoadError error={alert} />}
        <label htmlFor="club-name">Club name</label>
        <input id="club-name" required maxLength={80} value={name} aria-invalid={errors.name ? 'true' : undefined} onChange={event => setName(event.target.value)} placeholder="The Slow Pages Society" />
        {errors.name && <p className="field-error">{errors.name}</p>}
        <label htmlFor="club-description">What brings your readers together?</label>
        <textarea id="club-description" className="ruled" required maxLength={1000} rows={4} value={description} aria-invalid={errors.description ? 'true' : undefined} onChange={event => setDescription(event.target.value)} placeholder="One chapter a week, tea optional, spoilers never." />
        {errors.description && <p className="field-error">{errors.description}</p>}
        <label htmlFor="club-book-search">Find your first shared book</label>
        <input id="club-book-search" type="search" placeholder="Search by title or author" value={query} onChange={event => setQuery(event.target.value)} />
        <fieldset className="book-choices"><legend className="sr-only">Choose a book</legend>
          {results.loading && <p className="hint">Searching…</p>}
          {results.error && <LoadError error={results.error} onRetry={results.reload} />}
          {results.data?.results.map(item => <label key={item.id} className={book?.id === item.id ? 'selected' : undefined}>
            <input type="radio" name="club-book" checked={book?.id === item.id} onChange={() => setBook(item)} />
            <span>{item.title}</span> <span className="hint">{item.author}</span></label>)}
          {results.data && !results.data.results.length && <p className="hint">No books match that search.</p>}
        </fieldset>
        {book && <button type="button" className="text-link" onClick={() => setBook(null)}>Clear selected book</button>}
        {errors.current_book && <p className="field-error">{errors.current_book}</p>}
        <motion.button className="button button-primary" disabled={busy || !name.trim() || !description.trim()} whileTap={{ scale: 0.95 }}>{busy ? 'Creating…' : 'Create circle'}</motion.button>
      </form>

      <aside className="create-preview" aria-label="Preview of your circle">
        <p className="mono-label">Live preview</p>
        <motion.article layout className="club-card paper-card" style={{ '--tint': colorFor(name || 'Your circle') }} transition={{ duration: 0.4, ease: EASE }}>
          <div className="club-card-art">
            <span className="club-edition">Circle No. 00</span>
            <div className="club-card-book">{book ? <BookCover key={book.id} book={book} size="small" /> : <div className="club-card-empty" aria-hidden="true">❧</div>}</div>
          </div>
          <div className="club-card-body">
            <div className="club-card-top"><Stamp>{book?.genre || 'Open reading'}</Stamp><Stamp tone="brass">Founder</Stamp></div>
            <h2>{name.trim() || 'Your circle’s name'}</h2>
            <p className="club-card-text">{description.trim() || 'A line or two about what brings your readers together.'}</p>
            <p className="meta">1 member ({user.username}) · {book ? <>Reading <em>{book.title}</em></> : 'No book chosen yet'}</p>
          </div>
        </motion.article>
      </aside>
    </div>
  </main>
}
