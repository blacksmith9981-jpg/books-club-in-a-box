import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import { formatYear } from './ui'

/**
 * Phase 5: search Google Books for a title that is not in the collection yet,
 * and save a result into the local catalog (POST /books/import/).
 * Rendered by Collection with key={query}, so a new search text starts fresh.
 */
export default function GoogleSearch({ query, onImported }) {
  const [state, setState] = useState({ loading: false, error: null, results: null })

  async function search() {
    setState({ loading: true, error: null, results: null })
    try {
      const results = await api.get(`/books/external-search/?${new URLSearchParams({ q: query })}`, { auth: false })
      setState({ loading: false, error: null, results })
    } catch (error) {
      setState({ loading: false, error, results: null })
    }
  }

  function markImported(volumeId, localId) {
    setState(current => ({ ...current, results: current.results.map(item => item.google_volume_id === volumeId ? { ...item, local_id: localId } : item) }))
    onImported?.()
  }

  return <section className="google-search" aria-labelledby="google-search-title">
    <p className="eyebrow">Beyond our shelves</p>
    <h3 id="google-search-title">Can’t find it here?</h3>
    <p className="hint">Look it up on Google Books and add it to the collection, so everyone can review, save and discuss it.</p>
    {!state.results && <button type="button" className="button button-primary" onClick={search} disabled={state.loading}>
      {state.loading ? 'Searching Google Books…' : `Search Google Books for “${query}”`}
    </button>}
    {state.error && <div className="form-alert" role="alert"><p>{state.error.message}</p>
      <p><button type="button" className="text-link" onClick={search}>Try again</button></p></div>}
    {state.results && <>
      <p className="result-count" role="status">{state.results.length ? `${state.results.length} ${state.results.length === 1 ? 'result' : 'results'} from Google Books` : 'Google Books found nothing for that search.'}</p>
      <div className="book-grid">{state.results.map(item => <GoogleResult key={item.google_volume_id} item={item} onImported={markImported} />)}</div>
    </>}
  </section>
}

function GoogleResult({ item, onImported }) {
  const { user } = useAuth()
  const location = useLocation()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function add() {
    setSaving(true); setError('')
    try {
      const book = await api.post('/books/import/', { google_volume_id: item.google_volume_id })
      onImported(item.google_volume_id, book.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const year = formatYear(item.published_year)
  return <article className="book-card">
    <BookCover book={item} />
    <div className="book-card-body">
    <p className="book-genre">{item.genre || 'Google Books'}</p>
    <h3>{item.title}</h3>
    <p className="book-author">by {item.author}{year && ` · ${year}`}</p>
    {item.description && <details><summary>About this book</summary><p>{item.description}</p></details>}
    {item.local_id
      ? <Link className="review-link" to={`/books/${item.local_id}`}>In the collection · Open {item.title} →</Link>
      : user
        ? <button type="button" className="shelf-button" onClick={add} disabled={saving} aria-label={`Add ${item.title} to the collection`}>{saving ? 'Adding…' : '+ Add to the collection'}</button>
        : <Link className="shelf-button" to="/login" state={{ from: location.pathname + location.hash }}>+ Sign in to add</Link>}
    {error && <p className="form-alert" role="alert">{error}</p>}
    </div>
  </article>
}
