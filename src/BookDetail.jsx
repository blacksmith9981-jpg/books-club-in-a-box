import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import { RecommendForm } from './Recommendations'
import { ShelfButton, ShelfNotice } from './Shelf'
import { formatDate, formatYear, LoadError, Loading, RatingSummary, Stars, useApi } from './ui'

function ReviewForm({ book, existing, onSaved, onCancel }) {
  const [rating, setRating] = useState(existing?.rating || 0)
  const [text, setText] = useState(existing?.text || '')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!rating || !text.trim()) return
    setBusy(true); setError(null)
    try {
      const saved = existing
        ? await api.patch(`/reviews/${existing.id}/`, { rating, text: text.trim() })
        : await api.post(`/books/${book.id}/reviews/`, { rating, text: text.trim() })
      onSaved(saved, existing ? 'Your review was updated.' : 'Thank you, your review is published.')
    } catch (err) {
      setError(err)
      setBusy(false)
    }
  }

  return <form className="discussion-form" onSubmit={submit}>
    {error && <LoadError error={error} />}
    <fieldset className="rating-picker"><legend>Your rating</legend>{[1, 2, 3, 4, 5].map(value => <label key={value}>
      <input type="radio" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} required />
      <span aria-hidden="true">{value <= rating ? '★' : '☆'}</span><span className="sr-only">{value} {value === 1 ? 'star' : 'stars'}</span>
    </label>)}</fieldset>
    <label htmlFor="review-body">Your review</label>
    <textarea id="review-body" rows={5} maxLength={2000} required value={text} onChange={event => setText(event.target.value)} placeholder="Tell fellow readers what moved you, challenged you, or surprised you." />
    <div className="profile-actions">
      <button className="button button-primary" disabled={busy || !rating || !text.trim()}>{busy ? 'Saving…' : existing ? 'Update review' : 'Publish review'}</button>
      {onCancel && <button type="button" className="text-link" onClick={onCancel}>Cancel</button>}
    </div>
  </form>
}

function Reviews({ book, onChanged }) {
  const { user } = useAuth()
  const location = useLocation()
  const reviews = useApi(`/books/${book.id}/reviews/`, { auth: false })
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState('')
  const mine = user && reviews.data?.find(review => review.user.id === user.id)
  const others = (reviews.data || []).filter(review => review !== mine)

  function saved(review, message) {
    reviews.setData(current => mine ? current.map(item => item.id === review.id ? review : item) : [review, ...(current || [])])
    setEditing(false); setNotice(message); onChanged()
  }

  async function remove() {
    if (!window.confirm('Delete your review? This cannot be undone.')) return
    try {
      await api.delete(`/reviews/${mine.id}/`)
      reviews.setData(current => current.filter(item => item.id !== mine.id))
      setNotice('Your review was deleted.'); onChanged()
    } catch (error) { setNotice(error.message) }
  }

  return <section className="discussions" aria-labelledby="review-heading"><p className="eyebrow">In the margins</p><h2 id="review-heading">What stayed with readers.</h2>
    <p role="status" className="demo-note">{notice}</p>
    {!user && <p className="discussion-empty"><Link className="text-link" to="/login" state={{ from: location.pathname }}>Sign in</Link> to rate and review this book.</p>}
    {user && !mine && <ReviewForm book={book} onSaved={saved} />}
    {mine && (editing ? <ReviewForm book={book} existing={mine} onSaved={saved} onCancel={() => setEditing(false)} />
      : <article className="discussion-entry own-entry"><p className="eyebrow">Your review · {formatDate(mine.created_at)}</p><Stars value={mine.rating} /><p className="discussion-body">{mine.text}</p>
        <div className="entry-actions"><button type="button" className="text-link" onClick={() => setEditing(true)}>Edit</button><button type="button" className="text-link" onClick={remove}>Delete</button></div></article>)}
    {reviews.loading && <Loading label="Loading reviews…" />}
    {reviews.error && <LoadError error={reviews.error} onRetry={reviews.reload} />}
    {reviews.data && !reviews.data.length && <p className="discussion-empty">No reviews yet. Be the first to share what you thought.</p>}
    {others.map(review => <article className="discussion-entry" key={review.id}><p className="eyebrow">{review.user.username} · {formatDate(review.created_at)}</p><Stars value={review.rating} />{review.text && <p className="discussion-body">{review.text}</p>}</article>)}
  </section>
}

export default function BookDetail() {
  const { bookId } = useParams()
  const book = useApi(`/books/${bookId}/`, { auth: false })
  if (book.loading && !book.data) return <main className="clubs-page"><Loading label="Opening the book…" /></main>
  if (book.error) {
    return book.error.status === 404
      ? <main className="page-placeholder"><h1>Book not found.</h1><Link className="text-link" to="/#collection">Back to collection</Link></main>
      : <main className="clubs-page"><LoadError error={book.error} onRetry={book.reload} /></main>
  }
  const data = book.data
  return <main className="clubs-page"><Link className="text-link" to="/#collection">← Back to collection</Link>
    <header className="clubs-intro"><p className="eyebrow">{data.genre}{data.published_year != null && ` · ${formatYear(data.published_year)}`}</p><h1>{data.title}</h1><p className="lede">by {data.author}</p><p className="book-rating"><RatingSummary book={data} /></p></header>
    <section className="club-detail-grid"><BookCover key={data.id} book={data} /><div className="club-copy"><p className="eyebrow">Between the covers</p><p className="book-description">{data.description || 'No description yet.'}</p><ShelfButton book={data} /><ShelfNotice /></div></section>
    <Reviews key={data.id} book={data} onChanged={book.reload} />
    <RecommendForm key={data.id + '-recommend'} book={data} />
  </main>
}
