import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { books } from './books'
import BookCover from './BookCover'
import { ShelfButton, ShelfNotice } from './Shelf'
import { RecommendForm } from './Recommendations'

function readReview(id) {
  try {
    const value = JSON.parse(localStorage.getItem('books-club-review:' + id))
    return value && Number.isInteger(value.rating) && value.rating >= 1 && value.rating <= 5 && typeof value.body === 'string' ? value : null
  } catch { return null }
}

function Review({ book }) {
  const [saved, setSaved] = useState(() => readReview(book.id))
  const [rating, setRating] = useState(saved?.rating || 0)
  const [body, setBody] = useState(saved?.body || '')
  const [notice, setNotice] = useState('')
  function submit(event) {
    event.preventDefault()
    if (!rating || !body.trim()) return
    const review = { rating, body: body.trim() }
    setSaved(review)
    try {
      localStorage.setItem('books-club-review:' + book.id, JSON.stringify(review))
      setNotice('Your review is saved.')
    } catch { setNotice('Review displayed, but browser storage is unavailable. It will not survive a reload.') }
  }
  return <section className="discussions" aria-labelledby="review-heading"><p className="eyebrow">In the margins</p><h2 id="review-heading">What stayed with you?</h2><p className="demo-note">Your demo review · Saved in this browser only.</p>
    {saved && <article className="discussion-entry"><p className="eyebrow">Guest Reader · Your review</p><p aria-label={saved.rating + ' out of 5 stars'} className="review-stars">{'★'.repeat(saved.rating)}{'☆'.repeat(5 - saved.rating)}</p><p className="discussion-body">{saved.body}</p></article>}
    <form className="discussion-form" onSubmit={submit}><fieldset className="rating-picker"><legend>Your rating</legend>{[1,2,3,4,5].map(value => <label key={value}><input type="radio" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} required /><span aria-hidden="true">{value <= rating ? '★' : '☆'}</span><span className="sr-only">{value} {value === 1 ? 'star' : 'stars'}</span></label>)}</fieldset><label htmlFor="review-body">Your review</label><textarea id="review-body" rows={5} maxLength={2000} required value={body} onChange={event => setBody(event.target.value)} placeholder="Tell fellow readers what moved you, challenged you, or surprised you." /><button className="button button-primary" disabled={!rating || !body.trim()}>{saved ? 'Update review' : 'Save review'}</button><p role="status" className="demo-note">{notice}</p></form>
  </section>
}

export default function BookDetail() {
  const { bookId } = useParams()
  const book = books.find(item => item.id === bookId)
  if (!book) return <main className="page-placeholder"><h1>Book not found.</h1><Link to="/">Back to collection</Link></main>
  return <main className="clubs-page"><Link className="text-link" to="/#collection">← Back to collection</Link><header className="clubs-intro"><p className="eyebrow">{book.genre}</p><h1>{book.title}</h1><p className="lede">by {book.author}</p></header><section className="club-detail-grid"><BookCover key={book.id} book={book} /><div className="club-copy"><p className="eyebrow">Between the covers</p><p>{book.description}</p><ShelfButton book={book} /><ShelfNotice /></div></section><Review key={book.id} book={book} /><RecommendForm key={book.id + "-recommend"} book={book} /></main>
}
