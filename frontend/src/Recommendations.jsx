import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { api } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import { EASE, Reveal, RevealTitle, SkeletonRows, Stagger, StaggerItem } from './motion'
import { Avatar, formatDate, LoadError, Segmented, useApi } from './ui'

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

  return <section className="book-section" aria-labelledby="recommend-heading">
    <Reveal className="section-head small"><div><p className="eyebrow">Pass a good story along</p><h2 id="recommend-heading">A book worth recommending.</h2></div></Reveal>
    {!user ? <p className="hint"><Link className="text-link" to="/login" state={{ from: location.pathname }}>Sign in</Link> to recommend this book to another reader or to one of your clubs.</p> : <Reveal>
      <form className="letter-form paper-card form-stack" onSubmit={submit}>
        <p className="mono-label">To be passed along · {book.title}</p>
        <AnimatePresence>{notice.text && <motion.p key={notice.text} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className={notice.kind === 'error' ? 'form-alert' : 'form-success'} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</motion.p>}</AnimatePresence>
        <fieldset className="choice-row"><legend>Recommend to</legend>
          <label className={target === 'reader' ? 'chip selected' : 'chip'}><input type="radio" name="recommend-target" checked={target === 'reader'} onChange={() => setTarget('reader')} /> A reader</label>
          <label className={target === 'club' ? 'chip selected' : 'chip'}><input type="radio" name="recommend-target" checked={target === 'club'} onChange={() => setTarget('club')} disabled={!clubs.length} /> One of my clubs{!myClubs.loading && !clubs.length && ' (join a club first)'}</label>
        </fieldset>
        {target === 'reader' ? <>
          <label htmlFor="recommend-user">Reader’s username</label>
          <input id="recommend-user" required maxLength={40} autoComplete="off" value={username} aria-invalid={errors.to_username ? 'true' : undefined} onChange={event => setUsername(event.target.value)} placeholder="e.g. hayyan" />
          {errors.to_username && <p className="field-error">{errors.to_username}</p>}
        </> : <>
          <label htmlFor="recommend-club">Club</label>
          <select id="recommend-club" required value={clubId} onChange={event => setClubId(event.target.value)}>
            <option value="">Choose a club…</option>
            {clubs.map(club => <option key={club.id} value={club.id}>{club.name}</option>)}
          </select>
          {errors.club && <p className="field-error">{errors.club}</p>}
        </>}
        <label htmlFor="recommend-message">Why this book? <span className="hint">(optional)</span></label>
        <textarea id="recommend-message" className="ruled" rows={3} maxLength={500} value={message} onChange={event => setMessage(event.target.value)} placeholder="For anyone who enjoys…" />
        <div className="form-actions">
          <motion.button className="button button-primary" disabled={busy || !ready} whileTap={{ scale: 0.95 }}>{busy ? 'Sending…' : 'Send recommendation'}</motion.button>
          <Link className="text-link" to="/recommendations">See your reader picks →</Link>
        </div>
      </form>
    </Reveal>}
  </section>
}

function RecommendationList({ box }) {
  const list = useApi(`/recommendations/?box=${box}`)
  if (list.loading) return <SkeletonRows count={3} label="Loading recommendations…" />
  if (list.error) return <LoadError error={list.error} onRetry={list.reload} />
  if (!list.data.length) {
    return <Reveal className="empty-state"><div className="empty-letter" aria-hidden="true">✉</div>
      <h2>{box === 'received' ? 'No recommendations for you yet.' : 'You haven’t recommended a book yet.'}</h2>
      <p>{box === 'received' ? 'When another reader sends you a book, it will appear here.' : 'Open a book and send it to a fellow reader or one of your clubs.'}</p>
      <Link className="button button-primary" to="/#collection">Explore books</Link></Reveal>
  }
  return <Stagger className="letter-list">{list.data.map(item => {
    const book = item.book_detail
    const person = box === 'received' ? item.from_user.username : item.to_user?.username
    const who = box === 'received'
      ? `From ${item.from_user.username}`
      : `To ${item.to_user ? item.to_user.username : ''}${item.to_user && item.club_detail ? ' and ' : ''}${item.club_detail ? item.club_detail.name : ''}`
    return <StaggerItem as="article" className="letter-card paper-card" key={item.id}>
      <Link to={`/books/${book.id}`} aria-label={`Open ${book.title}`} className="letter-cover"><BookCover book={book} size="small" /></Link>
      <div className="letter-body">
        <p className="letter-from">{person && <Avatar name={person} size={26} />}<span>{who}</span><span className="meta"> · {formatDate(item.created_at)}</span></p>
        <h2><Link to={`/books/${book.id}`}>{book.title}</Link></h2><p className="meta">by {book.author}</p>
        {item.message ? <p className="prose quote">“{item.message}”</p> : <p className="prose">A recommendation that speaks for itself.</p>}
        <Link className="text-link" to={`/books/${book.id}`}>Open the book →</Link>
      </div>
    </StaggerItem>
  })}</Stagger>
}

export default function Recommendations() {
  const [box, setBox] = useState('received')
  return <main className="page">
    <header className="page-intro"><p className="eyebrow">Reader picks</p>
      <RevealTitle lines={[{ text: 'Good stories' }, { text: 'deserve company.', em: true }]} />
      <Reveal delay={0.4} y={12}><p className="lede">Books other readers sent you, and the ones you passed along.</p></Reveal></header>
    <Segmented id="picks" label="Choose recommendations" value={box} onChange={setBox} options={[['received', 'Received'], ['sent', 'Sent']]} />
    <AnimatePresence mode="wait">
      <motion.div key={box} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
        <RecommendationList box={box} />
      </motion.div>
    </AnimatePresence>
  </main>
}
