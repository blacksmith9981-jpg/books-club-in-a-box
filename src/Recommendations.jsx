import { useState } from 'react'
import { Link } from 'react-router-dom'
import { books } from './books'
import BookCover from './BookCover'

function readRecommendations() {
  try {
    const saved = JSON.parse(localStorage.getItem('books-club-recommendations'))
    return Array.isArray(saved) ? saved.filter(item => item && books.some(book => book.id === item.bookId) && typeof item.message === 'string') : []
  } catch { return [] }
}

export function RecommendForm({ book }) {
  const [message, setMessage] = useState(() => readRecommendations().find(item => item.bookId === book.id)?.message || '')
  const [notice, setNotice] = useState('')
  function submit(event) {
    event.preventDefault()
    const next = [{ bookId: book.id, message: message.trim() }, ...readRecommendations().filter(item => item.bookId !== book.id)]
    try {
      localStorage.setItem('books-club-recommendations', JSON.stringify(next))
      setNotice('Recommendation saved. You can find it in Reader picks.')
    } catch { setNotice('Could not save your recommendation. Browser storage may be unavailable or full; please try again.') }
  }
  return <section className="discussions" aria-labelledby="recommend-heading"><p className="eyebrow">Pass a good story along</p><h2 id="recommend-heading">A book worth recommending.</h2><p className="demo-note">Demo recommendation · Saved in this browser, not sent to other people.</p><form className="discussion-form" onSubmit={submit}><label htmlFor="recommend-message">Why this book? <span className="demo-note">(optional)</span></label><textarea id="recommend-message" rows={3} maxLength={500} value={message} onChange={event => setMessage(event.target.value)} placeholder="For anyone who enjoys…" /><button className="button button-primary">Save recommendation</button><p role="status" className="demo-note">{notice}</p></form><Link className="text-link" to="/recommendations">Explore reader picks →</Link></section>
}

export default function Recommendations() {
  const [items] = useState(readRecommendations)
  return <main className="clubs-page"><header className="clubs-intro"><p className="eyebrow">Reader picks · Browser-only demo</p><h1>Good stories<br /><em>deserve company.</em></h1><p className="lede">Your personal collection of books worth passing along.</p></header>{items.length ? <div className="club-list">{items.map(item => { const book = books.find(book => book.id === item.bookId); return <article className="club-row" key={item.bookId}><BookCover book={book} /><div className="club-copy"><p className="eyebrow">Recommended by you · Demo</p><h2><Link to={`/books/${book.id}`}>{book.title}</Link></h2><p>by {book.author}</p>{item.message ? <p className="discussion-body">{item.message}</p> : <p>A recommendation that speaks for itself.</p>}<Link className="text-link" to={`/books/${book.id}`}>View book & edit your note →</Link></div></article> })}</div> : <section className="empty-shelf"><h2>Which book would you pass along?</h2><p>Open a book from the collection and save your first recommendation.</p><Link className="button button-primary" to="/#collection">Explore books →</Link></section>}</main>
}
