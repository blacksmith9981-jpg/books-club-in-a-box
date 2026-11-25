import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { books } from './books'
import BookCover from './BookCover'
import { customClubs } from './customClubs'

export default function CreateClub() {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [bookId, setBookId] = useState(books[0].id)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const book = books.find(item => item.id === bookId)
  function submit(event) {
    event.preventDefault()
    if (!name.trim() || !description.trim()) return
    const club = { id: 'custom-' + crypto.randomUUID(), name: name.trim(), description: description.trim(), book: bookId, genre: book.genre, color: book.color, members: 1, rhythm: 'Read at your own pace', prompt: 'What would you like to discuss about this book?' }
    try {
      localStorage.setItem('books-club-demo:' + club.id, JSON.stringify({ joined: true, posts: [] }))
      localStorage.setItem('books-club-custom', JSON.stringify([...customClubs(), club]))
    } catch { setError('Your club could not be saved. Browser storage may be full or unavailable.'); return }
    navigate('/clubs/' + club.id)
  }
  return <main className="clubs-page"><Link className="text-link" to="/clubs">← All circles</Link><header className="clubs-intro"><p className="eyebrow">Make room for conversation</p><h1>Start your<br /><em>own circle.</em></h1><p className="demo-note">Demo club · Saved in this browser only.</p></header><div className="profile-layout"><div><BookCover key={book.id} book={book} /></div><form className="discussion-form profile-form" onSubmit={submit}><label htmlFor="club-name">Club name</label><input id="club-name" required maxLength={80} value={name} onChange={event => setName(event.target.value)} /><label htmlFor="club-description">What brings your readers together?</label><textarea id="club-description" required maxLength={1000} rows={5} value={description} onChange={event => setDescription(event.target.value)} /><label htmlFor="club-book">Your first shared book</label><select id="club-book" value={bookId} onChange={event => setBookId(event.target.value)}>{books.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select><button className="button button-primary" disabled={!name.trim() || !description.trim()}>Create demo circle</button><p role="alert">{error}</p></form></div></main>
}
