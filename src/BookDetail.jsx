import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { api } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import { RecommendForm } from './Recommendations'
import { ShelfButton, ShelfNotice } from './Shelf'
import { EASE, Parallax, Reveal, SkeletonRows, Stagger, StaggerItem } from './motion'
import { Avatar, formatYear, LoadError, RatingSummary, Stamp, Stars, timeAgo, useApi } from './ui'

function ReviewForm({ book, existing, onSaved, onCancel }) {
  const [rating, setRating] = useState(existing?.rating || 0)
  const [hover, setHover] = useState(0)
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

  const shown = hover || rating
  return <form className="review-form paper-card form-stack" onSubmit={submit}>
    {error && <LoadError error={error} />}
    <fieldset className="rating-picker" onMouseLeave={() => setHover(0)}><legend>Your rating</legend>{[1, 2, 3, 4, 5].map(value => <label key={value} onMouseEnter={() => setHover(value)}>
      <input type="radio" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} required />
      <motion.span aria-hidden="true" animate={{ scale: value <= shown ? 1.15 : 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>{value <= shown ? '★' : '☆'}</motion.span>
      <span className="sr-only">{value} {value === 1 ? 'star' : 'stars'}</span>
    </label>)}</fieldset>
    <label htmlFor="review-body">Your review</label>
    <textarea id="review-body" className="ruled" rows={5} maxLength={2000} required value={text} onChange={event => setText(event.target.value)} placeholder="Tell fellow readers what moved you, challenged you, or surprised you." />
    <div className="form-actions">
      <button className="button button-primary" disabled={busy || !rating || !text.trim()}>{busy ? 'Saving…' : existing ? 'Update review' : 'Publish review'}</button>
      {onCancel && <button type="button" className="text-link" onClick={onCancel}>Cancel</button>}
    </div>
  </form>
}

function ReviewCard({ review, mine, actions }) {
  return <article className={`review-card paper-card${mine ? ' is-own' : ''}`}>
    <header className="thread-head">
      <Avatar name={review.user.username} size={36} />
      <p className="thread-byline">{mine ? 'Your review' : <Link className="reader-link" to={`/readers/${review.user.username}`}>{review.user.username}</Link>}
        <span className="meta"> · {timeAgo(review.created_at)}</span></p>
      {actions}
    </header>
    <Stars value={review.rating} />
    {review.text && <p className="prose">{review.text}</p>}
  </article>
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

  return <section className="book-section" aria-labelledby="review-heading">
    <Reveal className="section-head small"><div><p className="eyebrow">In the margins</p><h2 id="review-heading">What stayed with readers.</h2></div>
      <div className="rating-big">{book.review_count ? <><span className="rating-number">{book.avg_rating.toFixed(1)}</span><RatingSummary book={book} /></> : <span className="meta">No ratings yet</span>}</div></Reveal>
    <p role="status" className="toast-line">{notice}</p>
    {!user && <p className="hint"><Link className="text-link" to="/login" state={{ from: location.pathname }}>Sign in</Link> to rate and review this book.</p>}
    {user && !mine && <ReviewForm book={book} onSaved={saved} />}
    {mine && (editing ? <ReviewForm book={book} existing={mine} onSaved={saved} onCancel={() => setEditing(false)} />
      : <ReviewCard review={mine} mine actions={<div className="entry-actions"><button type="button" className="text-link" onClick={() => setEditing(true)}>Edit</button><button type="button" className="text-link" onClick={remove}>Delete</button></div>} />)}
    {reviews.loading && <SkeletonRows count={2} label="Loading reviews…" />}
    {reviews.error && <LoadError error={reviews.error} onRetry={reviews.reload} />}
    {reviews.data && !reviews.data.length && <p className="hint">No reviews yet. Be the first to share what you thought.</p>}
    <Stagger className="review-list">{others.map(review => <StaggerItem key={review.id}><ReviewCard review={review} /></StaggerItem>)}</Stagger>
  </section>
}

/** "Read a preview": Google Books' embedded viewer (whole book for public-domain titles, sample pages otherwise). */
function Reader({ book }) {
  const preview = useApi(`/books/${book.id}/preview/`, { auth: false })
  const [open, setOpen] = useState(false)
  const { full_view: full, volume_id: volume } = preview.data || {}
  let action
  if (preview.loading) action = <span className="button button-ghost is-waiting" aria-live="polite">Looking for a preview…</span>
  else if (preview.error || !preview.data?.available) action = <span className="hint no-preview">{preview.error ? 'Previews are unavailable right now.' : 'No free preview for this book.'}</span>
  else action = <button type="button" className="button button-primary" aria-expanded={open} aria-controls="book-reader" onClick={() => setOpen(value => !value)}>
    {open ? 'Close the reader' : full ? 'Read the full book' : 'Read a preview'}
  </button>
  return <>
    <section className="reader-strip paper-card" aria-label="Read this book">
      <div><p className="eyebrow">Read before you discuss</p><p className="prose">Open the book right here: the whole text for public-domain classics, sample pages for newer titles.</p></div>
      <div className="reader-strip-action">{action}</div>
    </section>
    <AnimatePresence>
      {open && <motion.section id="book-reader" className="reader-panel" aria-label={`Reading ${book.title}`}
        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <div className="reader-bar"><Stamp tone={full ? 'teal' : 'brass'}>{full ? 'Full book · public domain' : 'Free preview pages'}</Stamp>
          <a className="text-link" href={`https://books.google.com/books?id=${encodeURIComponent(volume)}`} target="_blank" rel="noreferrer">Open on Google Books ↗</a></div>
        <iframe title={`${book.title}, Google Books reader`} src={`https://books.google.com/books?id=${encodeURIComponent(volume)}&pg=PP1&output=embed`} loading="lazy" allowFullScreen />
        <p className="hint">Provided by Google Books. Pages shown depend on the publisher.</p>
      </motion.section>}
    </AnimatePresence>
  </>
}

export default function BookDetail() {
  const { bookId } = useParams()
  const book = useApi(`/books/${bookId}/`, { auth: false })
  if (book.loading && !book.data) return <main className="page"><SkeletonRows count={2} label="Opening the book…" /></main>
  if (book.error) {
    return book.error.status === 404
      ? <main className="page page-narrow not-found"><h1>Book not found.</h1><Link className="text-link" to="/#collection">Back to collection</Link></main>
      : <main className="page"><LoadError error={book.error} onRetry={book.reload} /></main>
  }
  const data = book.data
  return <main className="page book-page">
    <Link className="back-link" to="/#collection">← Back to collection</Link>
    <section className="book-hero">
      <Parallax speed={0.1} className="book-hero-cover"><BookCover key={data.id} book={data} size="large" /></Parallax>
      <div className="book-hero-copy">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
          <div className="book-hero-tags">{data.genre && <Stamp>{data.genre}</Stamp>}{data.published_year != null && <span className="mono-label">{formatYear(data.published_year)}</span>}</div>
          <h1>{data.title}</h1>
          <p className="lede">by {data.author}</p>
          <p className="book-rating"><RatingSummary book={data} /></p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15, ease: EASE }}>
          <p className="eyebrow">Between the covers</p>
          <p className="book-description prose">{data.description || 'No description yet.'}</p>
          <div className="book-actions"><ShelfButton book={data} large /><a className="text-link" href="#recommend-heading">Recommend it <span aria-hidden="true">→</span></a></div>
          <ShelfNotice />
        </motion.div>
      </div>
    </section>
    <Reader key={data.id} book={data} />
    <Reviews key={data.id} book={data} onChanged={book.reload} />
    <RecommendForm key={data.id + '-recommend'} book={data} />
  </main>
}
