import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import { formatDate, LoadError, Loading, useApi } from './ui'

export function RecommendForm({ book }) {
  const { user } = useAuth()
  const location = useLocation()
  const myClubs = useApi(user ? '/clubs/?mine=true&page_size=100' : null)
  const [target, setTarget] = useState('reader')
  const [username, setUsername] = useState('')
  const [clubId, setClubId] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState({ kind: '', text: '' })
  const [busy, setBusy] = useState(false)
  const clubs = myClubs.data?.results || []
  const ready = target === 'reader' ? username.trim() : clubId

  async function submit(event) {
    event.preventDefault()
    if (!ready) return
    setBusy(true); setErrors({}); setNotice({ kind: '', text: '' })
    try {
      const body = { book: book.id, message: message.trim(), ...(target === 'reader' ? { to_username: username.trim() } : { club: Number(clubId) }) }
      const saved = await api.post('/recommendations/', body)
      const who = saved.to_user ? saved.to_user.username : saved.club_detail?.name
      setNotice({ kind: 'success', text: `Recommendation sent to ${who}.` })
      setUsername(''); setMessage('')
    } catch (error) {
      setErrors(error.fields || {})
      setNotice({ kind: 'error', text: error.message })
    } finally { setBusy(false) }
  }

  return <section className="discussions" aria-labelledby="recommend-heading"><p className="eyebrow">Pass a good story along</p><h2 id="recommend-heading">A book worth recommending.</h2>
    {!user ? <p className="discussion-empty"><Link className="text-link" to="/login" state={{ from: location.pathname }}>Sign in</Link> to recommend this book to another reader or to one of your clubs.</p> : <>
      <form className="discussion-form" onSubmit={submit}>
        {notice.text && <p className={notice.kind === 'error' ? 'form-alert' : 'form-success'} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
        <fieldset className="choice-row"><legend>Recommend to</legend>
          <label><input type="radio" name="recommend-target" checked={target === 'reader'} onChange={() => setTarget('reader')} /> A reader</label>
          <label><input type="radio" name="recommend-target" checked={target === 'club'} onChange={() => setTarget('club')} disabled={!clubs.length} /> One of my clubs{!myClubs.loading && !clubs.length && ' (join a club first)'}</label>
        </fieldset>
        {target === 'reader' ? <>
          <label htmlFor="recommend-user">Reader’s username</label>
          <input id="recommend-user" className="text-input" required maxLength={40} autoComplete="off" value={username} aria-invalid={errors.to_username ? 'true' : undefined} onChange={event => setUsername(event.target.value)} placeholder="e.g. hayyan" />
          {errors.to_username && <p className="field-error">{errors.to_username}</p>}
        </> : <>
          <label htmlFor="recommend-club">Club</label>
          <select id="recommend-club" className="text-input" required value={clubId} onChange={event => setClubId(event.target.value)}>
            <option value="">Choose a club…</option>
            {clubs.map(club => <option key={club.id} value={club.id}>{club.name}</option>)}
          </select>
          {errors.club && <p className="field-error">{errors.club}</p>}
        </>}
        <label htmlFor="recommend-message">Why this book? <span className="demo-note">(optional)</span></label>
        <textarea id="recommend-message" rows={3} maxLength={500} value={message} onChange={event => setMessage(event.target.value)} placeholder="For anyone who enjoys…" />
        <button className="button button-primary" disabled={busy || !ready}>{busy ? 'Sending…' : 'Send recommendation'}</button>
      </form>
      <Link className="text-link" to="/recommendations">See your reader picks →</Link>
    </>}
  </section>
}

function RecommendationList({ box }) {
  const list = useApi(`/recommendations/?box=${box}`)
  if (list.loading) return <Loading label="Loading recommendations…" />
  if (list.error) return <LoadError error={list.error} onRetry={list.reload} />
  if (!list.data.length) {
    return <section className="empty-shelf"><h2>{box === 'received' ? 'No recommendations for you yet.' : 'You haven’t recommended a book yet.'}</h2>
      <p>{box === 'received' ? 'When another reader sends you a book, it will appear here.' : 'Open a book and send it to a fellow reader or one of your clubs.'}</p>
      <Link className="button button-primary" to="/#collection">Explore books →</Link></section>
  }
  return <div className="club-list">{list.data.map(item => {
    const book = item.book_detail
    const who = box === 'received'
      ? `From ${item.from_user.username}`
      : `To ${item.to_user ? item.to_user.username : ''}${item.to_user && item.club_detail ? ' and ' : ''}${item.club_detail ? item.club_detail.name : ''}`
    return <article className="club-row" key={item.id}><BookCover book={book} /><div className="club-copy">
      <p className="eyebrow">{who} · {formatDate(item.created_at)}</p>
      <h2><Link to={`/books/${book.id}`}>{book.title}</Link></h2><p>by {book.author}</p>
      {item.message ? <p className="discussion-body">“{item.message}”</p> : <p>A recommendation that speaks for itself.</p>}
      <Link className="text-link" to={`/books/${book.id}`}>Open the book →</Link></div></article>
  })}</div>
}

export default function Recommendations() {
  const [box, setBox] = useState('received')
  return <main className="clubs-page"><header className="clubs-intro"><p className="eyebrow">Reader picks</p><h1>Good stories<br /><em>deserve company.</em></h1><p className="lede">Books other readers sent you, and the ones you passed along.</p></header>
    <div className="shelf-tabs" role="group" aria-label="Choose recommendations">
      <button type="button" aria-pressed={box === 'received'} onClick={() => setBox('received')}>Received</button>
      <button type="button" aria-pressed={box === 'sent'} onClick={() => setBox('sent')}>Sent</button>
    </div>
    <RecommendationList key={box} box={box} />
  </main>
}
