import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { api, authApi } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import { EASE, Reveal, SkeletonRows, Stagger, StaggerItem } from './motion'
import { Avatar, formatDate, LoadError, Stamp, Stars, useApi } from './ui'

const FALLBACK_INTERESTS = ['Classics', 'Literary Fiction', 'Fantasy', 'Science Fiction', 'Mystery & Thriller', 'Romance', 'Poetry', 'Biography & Memoir']
const toDraft = user => ({ username: user.username, bio: user.bio || '', interests: user.interests || [] })

/** Rolls a number up from zero when it scrolls into view. */
function CountUp({ value }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!value) { setShown(0); return }
    let frame
    const start = performance.now()
    const tick = now => {
      const progress = Math.min(1, (now - start) / 900)
      setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <>{shown}</>
}

/** Library borrower's card: the shared look for your own profile and other readers' pages. */
function ReaderView({ reader, own, actions }) {
  const stats = [['shelf', 'on the shelf'], ['finished', 'finished'], ['reviews', 'reviews'], ['clubs', 'circles']]
  return <>
    <motion.section className="borrower-card paper-card" initial={{ opacity: 0, y: 30, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, ease: EASE }}>
      <div className="borrower-top">
        <Avatar name={reader.username} size={88} className="borrower-avatar" />
        <div className="borrower-id">
          <p className="mono-label">Borrower’s card · No. {String(reader.id).padStart(4, '0')}</p>
          <h1>{reader.username}</h1>
          <p className="meta">Member since {formatDate(reader.date_joined)}</p>
          {reader.interests.length > 0 && <div className="interest-tags">{reader.interests.map(item => <span key={item}>{item}</span>)}</div>}
        </div>
        <motion.span className="borrower-stamp" initial={{ scale: 2.2, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -8 }} transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 14 }}>
          <Stamp>{own ? 'Your card' : 'Reader'}</Stamp>
        </motion.span>
      </div>
      <p className="borrower-bio prose">{reader.bio || (own ? 'Add a few words about yourself so fellow readers know what you love.' : 'A reader of few words, and many books.')}</p>
      <div className="borrower-stats">
        {stats.map(([key, label]) => <div className="stat" key={key}><span className="stat-number"><CountUp value={reader.stats[key]} /></span><span className="stat-label">{label}</span></div>)}
      </div>
      {actions && <div className="borrower-actions">{actions}</div>}
    </motion.section>

    <div className="reader-sections">
      <Reveal as="section" className="reader-section" aria-labelledby="reading-now">
        <h2 id="reading-now" className="eyebrow">Currently reading</h2>
        {reader.currently_reading.length
          ? <Stagger className="cover-row">{reader.currently_reading.map(book => <StaggerItem key={book.id}><Link to={`/books/${book.id}`} aria-label={`Open ${book.title}`}><BookCover book={book} size="small" /></Link></StaggerItem>)}</Stagger>
          : <p className="hint">{own ? <>Nothing marked “Currently reading”. Change a status on <Link className="text-link" to="/shelf">your shelf</Link>.</> : 'Between books right now.'}</p>}
      </Reveal>

      <Reveal as="section" className="reader-section" aria-labelledby="reader-clubs">
        <h2 id="reader-clubs" className="eyebrow">Reading circles</h2>
        {reader.clubs.length
          ? <Stagger className="mini-club-list">{reader.clubs.map(club => <StaggerItem key={club.id}><Link className="mini-club paper-card" to={`/clubs/${club.id}`}>
            <strong>{club.name}</strong><span className="meta">{club.role === 'admin' ? 'Founder' : 'Member'}{club.current_book && <> · reading <em>{club.current_book.title}</em></>}</span>
          </Link></StaggerItem>)}</Stagger>
          : <p className="hint">{own ? <>Not in a circle yet. <Link className="text-link" to="/clubs">Find one</Link>.</> : 'Not in a circle yet.'}</p>}
      </Reveal>

      <Reveal as="section" className="reader-section wide" aria-labelledby="reader-reviews">
        <h2 id="reader-reviews" className="eyebrow">Notes in the margins</h2>
        {reader.recent_reviews.length
          ? <Stagger className="review-strip">{reader.recent_reviews.map(review => <StaggerItem key={review.id} as="article" className="paper-card mini-review">
            <Link to={`/books/${review.book.id}`} aria-label={`Open ${review.book.title}`}><BookCover book={review.book} size="tiny" /></Link>
            <div><h3><Link to={`/books/${review.book.id}`}>{review.book.title}</Link></h3><Stars value={review.rating} />{review.text && <p className="prose clamp-3">{review.text}</p>}<p className="meta">{formatDate(review.created_at)}</p></div>
          </StaggerItem>)}</Stagger>
          : <p className="hint">No reviews yet.</p>}
      </Reveal>
    </div>
  </>
}

function EditProfile({ user, onSaved, onClose }) {
  const [draft, setDraft] = useState(() => toDraft(user))
  const [options, setOptions] = useState(FALLBACK_INTERESTS)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState({ kind: '', text: '' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/books/genres/', { auth: false })
      .then(rows => { if (active && rows.length) setOptions(rows.map(row => row.genre)) })
      .catch(() => { /* keep the fallback list */ })
    return () => { active = false }
  }, [])

  // Show saved interests even if a genre is no longer in the catalog.
  const choices = [...options, ...draft.interests.filter(item => !options.includes(item))]
  const changed = JSON.stringify(toDraft(user)) !== JSON.stringify({ ...draft })

  async function submit(event) {
    event.preventDefault()
    if (!draft.username.trim()) return
    setBusy(true)
    setNotice({ kind: '', text: '' })
    try {
      const saved = await authApi.updateMe({ username: draft.username.trim(), bio: draft.bio.trim(), interests: draft.interests })
      setDraft(toDraft(saved))
      setErrors({})
      setNotice({ kind: 'success', text: 'Your profile is saved.' })
      onSaved(saved)
    } catch (error) {
      setErrors(error.fields || {})
      setNotice({ kind: 'error', text: error.message })
    } finally {
      setBusy(false)
    }
  }

  function toggleInterest(item) {
    setDraft({ ...draft, interests: draft.interests.includes(item) ? draft.interests.filter(value => value !== item) : [...draft.interests, item] })
  }

  return <motion.section className="edit-panel paper-card" aria-labelledby="edit-heading" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.45, ease: EASE }}>
    <form className="form-stack" onSubmit={submit}>
      <div className="section-head small"><h2 id="edit-heading">Edit your card</h2><button type="button" className="text-link" onClick={onClose}>Close</button></div>
      <p className="hint">Signed in as {user.email}. Other readers see your username, bio, interests, circles, reviews and what you are currently reading, never your email.</p>
      {notice.text && <p className={notice.kind === 'error' ? 'form-alert' : 'form-success'} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
      <label htmlFor="profile-name">Username</label>
      <input id="profile-name" autoComplete="username" required minLength={2} maxLength={40} aria-invalid={errors.username ? 'true' : undefined} value={draft.username} onChange={event => setDraft({ ...draft, username: event.target.value })} />
      {errors.username && <p className="field-error">{errors.username}</p>}
      <label htmlFor="profile-bio">A few words about you <span className="hint">(optional)</span></label>
      <textarea id="profile-bio" className="ruled" rows={4} maxLength={500} value={draft.bio} onChange={event => setDraft({ ...draft, bio: event.target.value })} placeholder="The books you return to, the stories you seek…" />
      {errors.bio && <p className="field-error">{errors.bio}</p>}
      <fieldset className="chip-picker"><legend>Reading interests <span className="hint">(up to 10)</span></legend>
        {choices.map(item => <label key={item} className={draft.interests.includes(item) ? 'chip selected' : 'chip'}>
          <input type="checkbox" checked={draft.interests.includes(item)} disabled={!draft.interests.includes(item) && draft.interests.length >= 10} onChange={() => toggleInterest(item)} />{item}
        </label>)}
      </fieldset>
      {errors.interests && <p className="field-error">{errors.interests}</p>}
      <div className="form-actions">
        <button className="button button-primary" disabled={busy || !draft.username.trim() || !changed}>{busy ? 'Saving…' : 'Save profile'}</button>
        <button type="button" className="text-link" disabled={busy || !changed} onClick={() => { setDraft(toDraft(user)); setErrors({}); setNotice({ kind: 'status', text: 'Unsaved changes discarded.' }) }}>Cancel changes</button>
      </div>
    </form>
  </motion.section>
}

/** Your own profile (/profile): the borrower's card plus an "Edit profile" panel. */
export default function Profile() {
  const { user, setUser } = useAuth()
  const reader = useApi(`/readers/${encodeURIComponent(user.username)}/`, { auth: false })
  const [editing, setEditing] = useState(false)
  const fallback = { ...user, id: user.id, date_joined: user.date_joined, stats: { shelf: 0, finished: 0, reviews: 0, clubs: 0 }, currently_reading: [], clubs: [], recent_reviews: [] }
  const data = reader.data ? { ...reader.data, bio: user.bio, interests: user.interests, username: user.username } : fallback

  return <main className="page profile-page">
    {reader.error && reader.error.status !== 404 && <LoadError error={reader.error} onRetry={reader.reload} />}
    {reader.loading && !reader.data ? <SkeletonRows count={2} label="Opening your card…" /> : <ReaderView reader={data} own
      actions={<button type="button" className="button button-ghost" aria-expanded={editing} onClick={() => setEditing(value => !value)}>{editing ? 'Close editor' : 'Edit profile'}</button>} />}
    <AnimatePresence>{editing && <EditProfile user={user} onClose={() => setEditing(false)} onSaved={saved => { setUser(saved); reader.reload() }} />}</AnimatePresence>
  </main>
}

/** Another reader's public page (/readers/:username). */
export function ReaderPage() {
  const { username } = useParams()
  const { user } = useAuth()
  const reader = useApi(`/readers/${encodeURIComponent(username)}/`, { auth: false })
  if (reader.loading && !reader.data) return <main className="page profile-page"><SkeletonRows count={2} label="Finding this reader…" /></main>
  if (reader.error) {
    return reader.error.status === 404
      ? <main className="page page-narrow not-found"><h1>Reader not found.</h1><Link className="text-link" to="/clubs">Back to the circles</Link></main>
      : <main className="page"><LoadError error={reader.error} onRetry={reader.reload} /></main>
  }
  const own = user && user.id === reader.data.id
  return <main className="page profile-page">
    <ReaderView reader={reader.data} own={own} actions={own ? <Link className="button button-ghost" to="/profile">Edit profile</Link> : null} />
  </main>
}
