import { useState } from 'react'
import { Link } from 'react-router-dom'
import { books, filterBooks } from './books'
import BookCover from './BookCover'
import { ShelfButton, ShelfNotice } from './Shelf'

export default function Collection() {
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('All books')
  const results = filterBooks(query, genre)
  return <section className="collection" id="collection" aria-labelledby="collection-title">
    <p className="eyebrow">The reading room · Sample collection</p>
    <h2 id="collection-title">Your next chapter.</h2>
    <div className="collection-controls">
      <label>Search the collection<input type="search" placeholder="Book title or author" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label>Genre<select value={genre} onChange={event => setGenre(event.target.value)}>{['All books', ...new Set(books.map(book => book.genre))].map(value => <option key={value}>{value}</option>)}</select></label>
    </div>
    <p className="result-count" role="status">{results.length} {results.length === 1 ? 'book' : 'books'} to explore</p>
    <ShelfNotice />
    <div className="book-grid">{results.map(book => <article className="book-card" key={book.id}>
      <BookCover book={book} />
      <p className="book-genre">{book.genre}</p><h3>{book.title}</h3><p className="book-author">by {book.author}</p>
      <details><summary>About this book</summary><p>{book.description}</p></details>
      <ShelfButton book={book} />
      <Link className="review-link" to={`/books/${book.id}`}>Read & write a review →</Link>
    </article>)}</div>
    {!results.length && <div className="empty-results"><h3>No books found.</h3><p>Try another title, author, or genre.</p><button className="button button-primary" onClick={() => { setQuery(''); setGenre('All books') }}>Reset filters</button></div>}
  </section>
}
