import { createContext, useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { books } from './books'
import BookCover from './BookCover'

const ShelfContext = createContext(null)
export function ShelfProvider({ children }) {
  const [ids, setIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('books-club-shelf'))
      return Array.isArray(saved) ? [...new Set(saved.filter(id => books.some(book => book.id === id)))] : []
    } catch { return [] }
  })
  const [notice, setNotice] = useState('')
  function toggle(id) {
    const removing = ids.includes(id)
    const next = removing ? ids.filter(item => item !== id) : [...ids, id]
    setIds(next)
    const title = books.find(book => book.id === id)?.title
    try {
      localStorage.setItem('books-club-shelf', JSON.stringify(next))
      setNotice(removing ? title + ' removed from your shelf.' : title + ' saved to your shelf.')
    } catch { setNotice('Your shelf changed, but browser storage is unavailable. Changes will not survive a reload.') }
  }
  return <ShelfContext.Provider value={{ ids, toggle, notice }}>{children}</ShelfContext.Provider>
}
export function ShelfButton({ book }) {
  const { ids, toggle } = useContext(ShelfContext)
  const saved = ids.includes(book.id)
  return <button className="shelf-button" aria-pressed={saved} aria-label={saved ? 'Remove ' + book.title + ' from shelf' : 'Save ' + book.title + ' to shelf'} onClick={() => toggle(book.id)}>{saved ? '✓ Saved · Remove' : '+ Save to my shelf'}</button>
}
export function ShelfNotice() {
  const { notice } = useContext(ShelfContext)
  return <p className="demo-note shelf-notice" role="status">{notice}</p>
}
export default function Shelf() {
  const { ids } = useContext(ShelfContext)
  const saved = ids.map(id => books.find(book => book.id === id))
  return <main className="clubs-page"><header className="clubs-intro"><p className="eyebrow">Your personal reading list</p><h1>A little space<br /><em>for your next escape.</em></h1><p className="lede">The books you want to come back to, all in one place.</p><p className="demo-note">Demo shelf · Saved in this browser only.</p></header><ShelfNotice />{saved.length ? <><p className="result-count">{saved.length} {saved.length === 1 ? 'book' : 'books'} on your shelf</p><div className="book-grid">{saved.map(book => <article className="book-card" key={book.id}><BookCover book={book} /><p className="book-genre">{book.genre}</p><h2>{book.title}</h2><p className="book-author">by {book.author}</p><ShelfButton book={book} /></article>)}</div></> : <section className="empty-shelf"><p className="eyebrow">A fresh beginning</p><h2>Every shelf starts with one book.</h2><p>Explore the collection and save something that speaks to you.</p><Link className="button button-primary" to="/#collection">Find your first book →</Link></section>}</main>
}
