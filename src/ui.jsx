import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

/**
 * Loads `path` from the API (null path = don't load).
 * Returns { data, error, loading, reload, setData }.
 */
export function useApi(path, options) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) })
  const [version, setVersion] = useState(0)
  const optionsRef = useRef(options)
  optionsRef.current = options

  useEffect(() => {
    if (!path) { setState({ data: null, error: null, loading: false }); return }
    let active = true
    setState(current => ({ ...current, loading: true, error: null }))
    api.get(path, optionsRef.current)
      .then(data => { if (active) setState({ data, error: null, loading: false }) })
      .catch(error => { if (active) setState({ data: null, error, loading: false }) })
    return () => { active = false }
  }, [path, version])

  const reload = useCallback(() => setVersion(value => value + 1), [])
  const setData = useCallback(update => setState(current => ({
    ...current, data: typeof update === 'function' ? update(current.data) : update,
  })), [])
  return { ...state, reload, setData }
}

/** Returns `value` only after it stopped changing for `delay` ms (for search boxes). */
export function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export function Loading({ label = 'Loading…' }) {
  return <p className="load-state" role="status" aria-live="polite">{label}</p>
}

export function LoadError({ error, onRetry }) {
  return <div className="form-alert" role="alert"><p>{error?.message || 'Something went wrong.'}</p>
    {onRetry && <p><button type="button" className="text-link" onClick={onRetry}>Try again</button></p>}
  </div>
}

export function Stars({ value, label }) {
  const rounded = Math.round(value || 0)
  return <span className="review-stars" aria-label={label || `${rounded} out of 5 stars`}>
    <span aria-hidden="true">{'★'.repeat(rounded)}{'☆'.repeat(5 - rounded)}</span>
  </span>
}

export function RatingSummary({ book }) {
  if (!book.review_count) return <span className="rating-summary">No ratings yet</span>
  // Whole stars rounded down so a 4.5 average never looks like a perfect 5; the exact number is shown beside it.
  return <span className="rating-summary"><Stars value={Math.floor(book.avg_rating)} label={`Average rating ${book.avg_rating.toFixed(1)} out of 5`} /> {book.avg_rating.toFixed(1)} · {book.review_count} {book.review_count === 1 ? 'review' : 'reviews'}</span>
}

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
export function formatDate(value) {
  return value ? dateFormat.format(new Date(value)) : ''
}

export function wasEdited(item) {
  return item.updated_at && item.created_at && new Date(item.updated_at) - new Date(item.created_at) > 2000
}

const PALETTE = ['#71343b', '#355b60', '#454c39', '#856032', '#96523d', '#3c6250']
/** Stable colour for a book or club (used by fallback covers and club art). */
export function colorFor(text = '') {
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return PALETTE[hash % PALETTE.length]
}

export function formatYear(year) {
  if (year === null || year === undefined) return ''
  return year < 0 ? `${-year} BC` : String(year)
}
