import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { books } from './books'
import BookCover from './BookCover'
import ClubDiscussion from './ClubDiscussion'
import { customClubs } from './customClubs'

const clubs = [
  { id: 'classics', name: 'The Classics Circle', genre: 'Classics', book: 'pride', members: 24, rhythm: 'One book a month', description: 'Old books, fresh perspectives. A welcoming circle for revisiting the stories that shaped our shelves.', prompt: 'When did your first impression of a character change?', color: '#71343b' },
  { id: 'slow-pages', name: 'Slow Pages Society', genre: 'Literary fiction', book: 'lighthouse', members: 18, rhythm: 'A chapter each week', description: 'For readers who underline sentences and linger over a page. Read slowly, notice more, and bring your questions.', prompt: 'Which passage made you pause and read it again?', color: '#355b60' },
  { id: 'after-dark', name: 'After Dark Readers', genre: 'Gothic', book: 'frankenstein', members: 32, rhythm: 'Fortnightly conversations', description: 'Strange worlds and difficult questions. Explore the human stories behind literature’s most haunting creations.', prompt: 'Who carries responsibility for the creature’s loneliness?', color: '#454c39' },
]

export default function Clubs() {
  const [query, setQuery] = useState('')
  const results = [...clubs, ...customClubs()].filter(club => `${club.name} ${club.genre}`.toLowerCase().includes(query.trim().toLowerCase()))
  return <main className="clubs-page">
    <Link className="text-link" to="/clubs/new">Start a reading circle →</Link>
    <header className="clubs-intro"><p className="eyebrow">The reading society · Demo clubs</p><h1>Good books.<br /><em>Better company.</em></h1><p className="lede">Find your people between the pages. A place for every reading pace, curious question, and unfinished thought.</p></header>
    <div className="collection-controls"><label>Find a reading circle<input type="search" placeholder="Club name or genre" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
    <p className="result-count" role="status">{results.length} reading {results.length === 1 ? 'circle' : 'circles'} to discover</p>
    <div className="club-list">{results.map((club, index) => <article className="club-row" key={club.id}>
      <div className="club-art" style={{ backgroundColor: club.color }}><span className="club-edition">READING CIRCLE / {String(index + 1).padStart(2, '0')}</span><div className="club-book"><BookCover book={books.find(book => book.id === club.book)} /></div><span className="club-edition">A STORY WORTH SHARING</span></div>
      <div className="club-copy"><p className="eyebrow">{club.genre} · {club.rhythm}</p><h2><Link to={`/clubs/${club.id}`}>{club.name}</Link></h2><p>{club.description}</p><p className="club-meta">{club.members} sample members · Currently reading {books.find(book => book.id === club.book).title}</p><Link className="text-link" to={`/clubs/${club.id}`}>Step inside <span aria-hidden="true">→</span></Link></div>
    </article>)}</div>
    {!results.length && <div className="empty-results"><h2>No circles found.</h2><p>Try a genre such as Classics, or clear your search.</p><button className="button button-primary" onClick={() => setQuery('')}>Clear search</button></div>}
  </main>
}

export function ClubDetail() {
  const { clubId } = useParams()
  const club = [...clubs, ...customClubs()].find(item => item.id === clubId)
  if (!club) return <main className="page-placeholder"><h1>Circle not found.</h1><Link className="text-link" to="/clubs">Back to clubs</Link></main>
  const book = books.find(item => item.id === club.book)
  return <main className="clubs-page"><Link className="text-link" to="/clubs">← All reading circles</Link><header className="clubs-intro"><p className="eyebrow">{club.genre} · Demo club</p><h1>{club.name}</h1><p className="lede">{club.description}</p></header><section className="club-detail-grid"><div><p className="eyebrow">On the shared shelf</p><BookCover book={book} /></div><div className="club-copy"><p className="eyebrow">Currently reading</p><h2>{book.title}</h2><p>by {book.author}</p><p>{book.description}</p><p className="club-meta">{club.members} sample members · {club.rhythm}</p><div className="discussion-prompt"><p className="eyebrow">A conversation starter</p><h3>{club.prompt}</h3></div></div></section><ClubDiscussion key={club.id} club={club} /></main>
}
