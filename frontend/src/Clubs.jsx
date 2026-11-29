import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { api } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import ClubDiscussion from './ClubDiscussion'
import { EASE, Parallax, Reveal, RevealTitle, SkeletonRows, Stagger, StaggerItem } from './motion'
import { Avatar, AvatarStack, colorFor, formatDate, LoadError, Segmented, Stamp, useApi, useDebounced } from './ui'

const PAGE_SIZE = 12

export default function Clubs() {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [mine, setMine] = useState(false)
  const search = useDebounced(query.trim(), 300)
  const [clubs, setClubs] = useState([])
  const [count, setCount] = useState(0)
  const [nextPage, setNextPage] = useState(null)
  const [status, setStatus] = useState({ loading: true, error: null, more: false })
  const [version, setVersion] = useState(0)
  const showMine = mine && Boolean(user)

  const params = page => new URLSearchParams({ page, page_size: PAGE_SIZE, ...(search && { search }), ...(showMine && { mine: 'true' }) })

  useEffect(() => {
    let active = true
    setStatus({ loading: true, error: null, more: false })
    api.get(`/clubs/?${params(1)}`)
      .then(data => { if (!active) return; setClubs(data.results); setCount(data.count); setNextPage(data.next ? 2 : null); setStatus({ loading: false, error: null, more: false }) })
      .catch(error => { if (active) setStatus({ loading: false, error, more: false }) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, showMine, version, user])

  async function loadMore() {
    setStatus(current => ({ ...current, more: true }))
    try {
      const data = await api.get(`/clubs/?${params(nextPage)}`)
      setClubs(current => [...current, ...data.results]); setNextPage(data.next ? nextPage + 1 : null)
      setStatus({ loading: false, error: null, more: false })
    } catch (error) { setStatus({ loading: false, error, more: false }) }
  }

  const updateClub = updated => setClubs(current => current.map(club => club.id === updated.id ? { ...club, ...updated } : club))

  return <main className="page">
    <header className="page-intro page-intro-split">
      <div>
        <p className="eyebrow">The reading society</p>
        <RevealTitle lines={[{ text: 'Good books.' }, { text: 'Better company.', em: true }]} />
        <Reveal delay={0.4} y={12}><p className="lede">Find your people between the pages. A place for every reading pace, curious question, and unfinished thought.</p></Reveal>
      </div>
      <Reveal delay={0.5} y={12}><Link className="button button-primary" to="/clubs/new">Start a reading circle</Link></Reveal>
    </header>
    <div className="toolbar">
      <label className="search-field grow">Find a reading circle<input type="search" placeholder="Club name, book or genre" value={query} onChange={event => setQuery(event.target.value)} /></label>
      {user && <Segmented id="clubs" label="Which clubs to show" value={mine ? 'mine' : 'all'} onChange={value => setMine(value === 'mine')} options={[['all', 'All circles'], ['mine', 'My circles']]} />}
    </div>
    <p className="result-count" role="status">{status.loading ? 'Looking for circles…' : `${count} reading ${count === 1 ? 'circle' : 'circles'} to discover`}</p>
    {status.error && <LoadError error={status.error} onRetry={() => setVersion(value => value + 1)} />}
    {status.loading && !clubs.length && <SkeletonRows count={3} label="Gathering the circles…" />}
    <Stagger key={`${search}|${showMine}`} className="club-grid" gap={0.08}>
      {clubs.map((club, index) => <StaggerItem key={club.id}><ClubCard club={club} index={index} onChange={updateClub} /></StaggerItem>)}
    </Stagger>
    {nextPage && !status.loading && <div className="load-more"><button type="button" className="button button-primary" onClick={loadMore} disabled={status.more}>{status.more ? 'Loading…' : 'Show more circles'}</button></div>}
    {!status.loading && !status.error && !clubs.length && <Reveal className="empty-state">
      <h2>{search ? 'No circles found.' : showMine ? 'You haven’t joined a circle yet.' : 'No reading circles yet.'}</h2>
      <p>{search ? 'Try a book title or genre, or clear your search.' : 'Start one and invite fellow readers.'}</p>
      {search ? <button className="button button-primary" onClick={() => setQuery('')}>Clear search</button> : <Link className="button button-primary" to="/clubs/new">Start a reading circle</Link>}
    </Reveal>}
  </main>
}

/** Membership-card style club card with quick join. */
function ClubCard({ club, index, onChange }) {
  const book = club.current_book_detail
  return <article className="club-card paper-card" style={{ '--tint': colorFor(club.name) }}>
    <div className="club-card-art">
      <span className="club-edition">Circle No. {String(index + 1).padStart(2, '0')}</span>
      <div className="club-card-book">{book ? <BookCover book={book} size="small" /> : <div className="club-card-empty" aria-hidden="true">❧</div>}</div>
    </div>
    <div className="club-card-body">
      <div className="club-card-top"><Stamp>{book?.genre || 'Open reading'}</Stamp>{club.is_member && <Stamp tone="teal">Member</Stamp>}</div>
      <h2><Link to={`/clubs/${club.id}`}>{club.name}</Link></h2>
      <p className="club-card-text">{club.description}</p>
      <p className="meta">{club.member_count} {club.member_count === 1 ? 'member' : 'members'} · {book ? <>Reading <em>{book.title}</em></> : 'No book chosen yet'}</p>
      <div className="club-card-actions">
        <Link className="text-link" to={`/clubs/${club.id}`}>Step inside <span aria-hidden="true">→</span></Link>
        <QuickJoin club={club} onChange={onChange} />
      </div>
    </div>
  </article>
}

function QuickJoin({ club, onChange }) {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!user || club.is_member) return null
  async function join() {
    setBusy(true); setError('')
    try {
      await api.post(`/clubs/${club.id}/join/`)
      onChange({ id: club.id, is_member: true, member_count: club.member_count + 1 })
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <>
    <motion.button type="button" className="button button-small button-primary" onClick={join} disabled={busy} whileTap={{ scale: 0.94 }} aria-label={`Join ${club.name}`}>{busy ? 'Joining…' : 'Join'}</motion.button>
    {error && <p className="field-error" role="alert">{error}</p>}
  </>
}

function MembershipButton({ club, onChange }) {
  const { user } = useAuth()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ kind: '', text: '' })
  if (!user) return <p className="hint"><Link className="text-link" to="/login" state={{ from: location.pathname }}>Sign in</Link> to join this circle and take part in the conversation.</p>
  if (club.creator.id === user.id) return <Stamp tone="brass">You founded this circle</Stamp>

  async function act() {
    setBusy(true); setMessage({ kind: '', text: '' })
    try {
      const result = await api.post(`/clubs/${club.id}/${club.is_member ? 'leave' : 'join'}/`)
      setMessage({ kind: 'success', text: club.is_member ? result.detail : 'Welcome to the circle. You can now post and reply.' })
      onChange()
    } catch (error) { setMessage({ kind: 'error', text: error.message }) } finally { setBusy(false) }
  }
  return <div className="membership">
    <motion.button className={`button ${club.is_member ? 'button-ghost' : 'button-primary'}`} onClick={act} disabled={busy} whileTap={{ scale: 0.95 }}>
      {busy ? 'One moment…' : club.is_member ? 'Leave circle' : 'Join this circle'}
    </motion.button>
    <AnimatePresence>{message.text && <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className={message.kind === 'error' ? 'form-alert' : 'form-success'} role={message.kind === 'error' ? 'alert' : 'status'}>{message.text}</motion.p>}</AnimatePresence>
  </div>
}

export function ClubDetail() {
  const { clubId } = useParams()
  const club = useApi(`/clubs/${clubId}/`)
  const members = useApi(`/clubs/${clubId}/members/`, { auth: false })
  const { user } = useAuth()
  const [tab, setTab] = useState('discussion')

  // Refresh membership flags when the reader signs in or out (not on first render).
  const { reload } = club
  const firstUser = useRef(user)
  useEffect(() => {
    if (firstUser.current === user) return
    firstUser.current = user
    reload()
  }, [user, reload])

  if (club.loading && !club.data) return <main className="page"><SkeletonRows count={2} label="Opening the circle…" /></main>
  if (club.error) {
    return club.error.status === 404
      ? <main className="page page-narrow not-found"><h1>Circle not found.</h1><Link className="text-link" to="/clubs">Back to clubs</Link></main>
      : <main className="page"><LoadError error={club.error} onRetry={club.reload} /></main>
  }
  const data = club.data
  const book = data.current_book_detail
  const memberList = members.data || []
  const refresh = () => { club.reload(); members.reload() }
  const isMember = Boolean(user && data.is_member)
  const tabs = [['discussion', 'Discussion'], ['members', `Members (${data.member_count})`], ...(isMember ? [['picks', 'Recommended']] : []), ['about', 'About']]

  return <main className="page">
    <Link className="back-link" to="/clubs">← All reading circles</Link>
    <section className="club-banner paper-card" style={{ '--tint': colorFor(data.name) }}>
      <Parallax speed={0.08} className="club-banner-book">
        {book ? <Link to={`/books/${book.id}`} aria-label={`Open ${book.title}`}><BookCover book={book} size="large" /></Link> : <div className="club-card-empty" aria-hidden="true">❧</div>}
      </Parallax>
      <div className="club-banner-copy">
        <Stamp>{book?.genre || 'Reading circle'}</Stamp>
        <h1>{data.name}</h1>
        <p className="meta">Started by <Link className="reader-link" to={`/readers/${data.creator.username}`}>{data.creator.username}</Link> · {formatDate(data.created_at)}</p>
        {book && <p className="club-now">Now reading <Link to={`/books/${book.id}`}><em>{book.title}</em></Link> by {book.author}</p>}
        <div className="club-banner-members">
          <AvatarStack names={memberList.map(member => member.user.username)} total={data.member_count} max={5} />
          <span className="meta">{data.member_count} {data.member_count === 1 ? 'member' : 'members'}</span>
        </div>
        <MembershipButton club={data} onChange={refresh} />
      </div>
    </section>

    <div className="tab-bar"><Segmented tabs id={`club-${data.id}`} label="Circle sections" value={tab} onChange={setTab} options={tabs} /></div>
    <AnimatePresence mode="wait">
      <motion.div key={tab} role="tabpanel" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
        {tab === 'discussion' && <ClubDiscussion key={data.id} club={data} />}
        {tab === 'members' && <MemberList members={memberList} loading={members.loading} />}
        {tab === 'picks' && isMember && <ClubRecommendations clubId={data.id} />}
        {tab === 'about' && <section className="about-club paper-card"><p className="eyebrow">What brings this circle together</p><p className="prose">{data.description}</p>
          <p className="meta">Founded {formatDate(data.created_at)} by {data.creator.username}</p></section>}
      </motion.div>
    </AnimatePresence>
  </main>
}

function MemberList({ members, loading }) {
  if (loading && !members.length) return <SkeletonRows count={2} label="Loading members…" />
  return <Stagger className="member-grid" gap={0.04}>
    {members.map(member => <StaggerItem key={member.user.id}>
      <Link className="member-card paper-card" to={`/readers/${member.user.username}`}>
        <Avatar name={member.user.username} size={44} />
        <span><strong>{member.user.username}</strong><span className="meta">{member.role === 'admin' ? 'Founder' : 'Member'} · joined {formatDate(member.joined_at)}</span></span>
      </Link>
    </StaggerItem>)}
  </Stagger>
}

/** FR-10: books members recommended to this circle (visible to members only, like the API). */
function ClubRecommendations({ clubId }) {
  const list = useApi(`/recommendations/?box=club&club=${clubId}`)
  if (list.loading) return <SkeletonRows count={2} label="Loading recommendations…" />
  if (list.error) return <LoadError error={list.error} onRetry={list.reload} />
  if (!list.data?.length) return <div className="empty-state"><h2>No recommendations yet.</h2><p>Open any book and recommend it to this circle.</p><Link className="button button-primary" to="/#collection">Browse books</Link></div>
  return <section aria-labelledby="club-picks-heading"><h2 id="club-picks-heading" className="sr-only">Recommended to this circle</h2>
    <Stagger className="pick-list">
      {list.data.map(item => <StaggerItem key={item.id} as="article" className="paper-card pick-card">
        <Link to={`/books/${item.book_detail.id}`} aria-label={`Open ${item.book_detail.title}`}><BookCover book={item.book_detail} size="small" /></Link>
        <div>
          <p className="meta"><Avatar name={item.from_user.username} size={22} /> {item.from_user.username} · {formatDate(item.created_at)}</p>
          <h3><Link to={`/books/${item.book_detail.id}`}>{item.book_detail.title}</Link></h3>
          <p className="meta">by {item.book_detail.author}</p>
          {item.message && <p className="prose quote">“{item.message}”</p>}
        </div>
      </StaggerItem>)}
    </Stagger>
  </section>
}
