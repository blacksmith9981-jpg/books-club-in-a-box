import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from './api'
import BookCover from './BookCover'
import { LoadError, useApi, useDebounced } from './ui'

export default function CreateClub() {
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

  return <main className="clubs-page"><Link className="text-link" to="/clubs">← All circles</Link>
    <header className="clubs-intro"><p className="eyebrow">Make room for conversation</p><h1>Start your<br /><em>own circle.</em></h1><p className="lede">You’ll be the circle’s founder and its first member.</p></header>
    <div className="profile-layout">
      <div>{book ? <><BookCover key={book.id} book={book} /><p className="demo-note">First shared book: {book.title}</p></> : <p className="discussion-empty">Choose a first shared book (optional).</p>}</div>
      <form className="discussion-form profile-form" onSubmit={submit}>
        {alert && <LoadError error={alert} />}
        <label htmlFor="club-name">Club name</label>
        <input id="club-name" required maxLength={80} value={name} aria-invalid={errors.name ? 'true' : undefined} onChange={event => setName(event.target.value)} />
        {errors.name && <p className="field-error">{errors.name}</p>}
        <label htmlFor="club-description">What brings your readers together?</label>
        <textarea id="club-description" required maxLength={1000} rows={5} value={description} aria-invalid={errors.description ? 'true' : undefined} onChange={event => setDescription(event.target.value)} />
        {errors.description && <p className="field-error">{errors.description}</p>}
        <label htmlFor="club-book-search">Find your first shared book</label>
        <input id="club-book-search" type="search" placeholder="Search by title or author" value={query} onChange={event => setQuery(event.target.value)} />
        <fieldset className="book-choices"><legend className="sr-only">Choose a book</legend>
          {results.loading && <p className="demo-note">Searching…</p>}
          {results.error && <LoadError error={results.error} onRetry={results.reload} />}
          {results.data?.results.map(item => <label key={item.id} className={book?.id === item.id ? 'selected' : undefined}>
            <input type="radio" name="club-book" checked={book?.id === item.id} onChange={() => setBook(item)} />
            <span>{item.title}</span> <span className="demo-note">{item.author}</span></label>)}
          {results.data && !results.data.results.length && <p className="demo-note">No books match that search.</p>}
          {book && <button type="button" className="text-link" onClick={() => setBook(null)}>Clear selected book</button>}
        </fieldset>
        {errors.current_book && <p className="field-error">{errors.current_book}</p>}
        <button className="button button-primary" disabled={busy || !name.trim() || !description.trim()}>{busy ? 'Creating…' : 'Create circle'}</button>
      </form>
    </div></main>
}
