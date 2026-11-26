import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './AuthContext'
import BookCover from './BookCover'
import ClubDiscussion from './ClubDiscussion'
import { colorFor, formatDate, LoadError, Loading, useApi, useDebounced } from './ui'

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

  return <main className="clubs-page">
    <Link className="text-link" to="/clubs/new">Start a reading circle →</Link>
    <header className="clubs-intro"><p className="eyebrow">The reading society</p><h1>Good books.<br /><em>Better company.</em></h1><p className="lede">Find your people between the pages. A place for every reading pace, curious question, and unfinished thought.</p></header>
    <div className="collection-controls"><label>Find a reading circle<input type="search" placeholder="Club name, book or genre" value={query} onChange={event => setQuery(event.target.value)} /></label></div>
    {user && <div className="shelf-tabs" role="group" aria-label="Which clubs to show">
      <button type="button" aria-pressed={!mine} onClick={() => setMine(false)}>All circles</button>
      <button type="button" aria-pressed={mine} onClick={() => setMine(true)}>My circles</button>
    </div>}
    <p className="result-count" role="status">{status.loading ? 'Looking for circles…' : `${count} reading ${count === 1 ? 'circle' : 'circles'} to discover`}</p>
    {status.error && <LoadError error={status.error} onRetry={() => setVersion(value => value + 1)} />}
    {status.loading && !clubs.length && <Loading label="Gathering the circles…" />}
    <div className="club-list">{clubs.map((club, index) => <ClubRow key={club.id} club={club} index={index} />)}</div>
    {nextPage && !status.loading && <div className="load-more"><button type="button" className="button button-primary" onClick={loadMore} disabled={status.more}>{status.more ? 'Loading…' : 'Show more circles'}</button></div>}
    {!status.loading && !status.error && !clubs.length && <div className="empty-results">
      <h2>{search ? 'No circles found.' : showMine ? 'You haven’t joined a circle yet.' : 'No reading circles yet.'}</h2>
      <p>{search ? 'Try a book title or genre, or clear your search.' : 'Start one and invite fellow readers.'}</p>
      {search ? <button className="button button-primary" onClick={() => setQuery('')}>Clear search</button> : <Link className="button button-primary" to="/clubs/new">Start a reading circle →</Link>}
    </div>}
  </main>
}

function ClubRow({ club, index }) {
  const book = club.current_book_detail
  return <article className="club-row">
    <div className="club-art" style={{ backgroundColor: colorFor(club.name) }}><span className="club-edition">READING CIRCLE / {String(index + 1).padStart(2, '0')}</span><div className="club-book"><BookCover book={book} /></div><span className="club-edition">A STORY WORTH SHARING</span></div>
    <div className="club-copy"><p className="eyebrow">{book?.genre || 'Open reading'}{club.is_member && ' · You are a member'}</p>
      <h2><Link to={`/clubs/${club.id}`}>{club.name}</Link></h2><p>{club.description}</p>
      <p className="club-meta">{club.member_count} {club.member_count === 1 ? 'member' : 'members'} · {book ? `Currently reading ${book.title}` : 'No book chosen yet'}</p>
      <Link className="text-link" to={`/clubs/${club.id}`}>Step inside <span aria-hidden="true">→</span></Link></div>
  </article>
}

function MembershipButton({ club, onChange }) {
  const { user } = useAuth()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ kind: '', text: '' })
  if (!user) return <p className="discussion-empty"><Link className="text-link" to="/login" state={{ from: location.pathname }}>Sign in</Link> to join this circle and take part in the conversation.</p>
  if (club.creator.id === user.id) return <p className="demo-note">You started this circle.</p>

  async function act() {
    setBusy(true); setMessage({ kind: '', text: '' })
    try {
      const result = await api.post(`/clubs/${club.id}/${club.is_member ? 'leave' : 'join'}/`)
      setMessage({ kind: 'success', text: club.is_member ? result.detail : 'Welcome to the circle. You can now post and reply.' })
      onChange()
    } catch (error) { setMessage({ kind: 'error', text: error.message }) } finally { setBusy(false) }
  }
  return <>
    <button className="button button-primary" onClick={act} disabled={busy}>{busy ? 'One moment…' : club.is_member ? 'Leave circle' : 'Join this circle'}</button>
    {message.text && <p className={message.kind === 'error' ? 'form-alert' : 'form-success'} role={message.kind === 'error' ? 'alert' : 'status'}>{message.text}</p>}
  </>
}

export function ClubDetail() {
  const { clubId } = useParams()
  const club = useApi(`/clubs/${clubId}/`)
  const members = useApi(`/clubs/${clubId}/members/`, { auth: false })
  const { user } = useAuth()

  // Refresh membership flags when the reader signs in or out (not on first render).
  const { reload } = club
  const firstUser = useRef(user)
  useEffect(() => {
    if (firstUser.current === user) return
    firstUser.current = user
    reload()
  }, [user, reload])

  if (club.loading && !club.data) return <main className="clubs-page"><Loading label="Opening the circle…" /></main>
  if (club.error) {
    return club.error.status === 404
      ? <main className="page-placeholder"><h1>Circle not found.</h1><Link className="text-link" to="/clubs">Back to clubs</Link></main>
      : <main className="clubs-page"><LoadError error={club.error} onRetry={club.reload} /></main>
  }
  const data = club.data
  const book = data.current_book_detail
  const refresh = () => { club.reload(); members.reload() }
  return <main className="clubs-page"><Link className="text-link" to="/clubs">← All reading circles</Link>
    <header className="clubs-intro"><p className="eyebrow">{book?.genre || 'Reading circle'} · Started by {data.creator.username} · {formatDate(data.created_at)}</p><h1>{data.name}</h1><p className="lede">{data.description}</p></header>
    <section className="club-detail-grid">
      <div><p className="eyebrow">On the shared shelf</p>{book ? <Link to={`/books/${book.id}`} aria-label={`Open ${book.title}`}><BookCover book={book} /></Link> : <p className="discussion-empty">No book chosen yet.</p>}</div>
      <div className="club-copy">
        {book && <><p className="eyebrow">Currently reading</p><h2><Link to={`/books/${book.id}`}>{book.title}</Link></h2><p>by {book.author}</p></>}
        <p className="club-meta">{data.member_count} {data.member_count === 1 ? 'member' : 'members'}</p>
        {members.data && <p className="member-list">{members.data.slice(0, 12).map(member => <span key={member.user.id}>{member.user.username}{member.role === 'admin' ? ' (founder)' : ''}</span>)}{members.data.length > 12 && <span>+{members.data.length - 12} more</span>}</p>}
        <MembershipButton club={data} onChange={refresh} />
      </div>
    </section>
    {user && data.is_member && <ClubRecommendations clubId={data.id} />}
    <ClubDiscussion key={data.id} club={data} />
  </main>
}

/** FR-10: books members recommended to this circle (visible to members only, like the API). */
function ClubRecommendations({ clubId }) {
  const list = useApi(`/recommendations/?box=club&club=${clubId}`)
  if (list.loading || list.error || !list.data?.length) return null
  return <section className="discussions" aria-labelledby="club-picks-heading"><p className="eyebrow">Passed around the table</p><h2 id="club-picks-heading">Recommended to this circle.</h2>
    {list.data.slice(0, 6).map(item => <article className="discussion-entry" key={item.id}>
      <p className="eyebrow">{item.from_user.username} · {formatDate(item.created_at)}</p>
      <h3><Link to={`/books/${item.book_detail.id}`}>{item.book_detail.title}</Link> <span className="demo-note">by {item.book_detail.author}</span></h3>
      {item.message && <p className="discussion-body">“{item.message}”</p>}
    </article>)}
  </section>
}
