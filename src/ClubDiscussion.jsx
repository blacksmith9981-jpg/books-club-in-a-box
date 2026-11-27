import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { api } from './api'
import { useAuth } from './AuthContext'
import { EASE, SkeletonRows } from './motion'
import { Avatar, LikeButton, LoadError, MoreMenu, timeAgo, wasEdited } from './ui'

/** Optimistic like/unlike shared by threads and replies. kind: 'discussions' | 'comments' */
export function useLike(kind, item, onChange) {
  const [busy, setBusy] = useState(false)
  async function toggle() {
    if (busy) return
    const liked = !item.liked
    onChange({ id: item.id, liked, like_count: item.like_count + (liked ? 1 : -1) })
    setBusy(true)
    try {
      const result = liked ? await api.post(`/${kind}/${item.id}/like/`) : await api.delete(`/${kind}/${item.id}/like/`)
      onChange({ id: item.id, ...result })
    } catch {
      onChange({ id: item.id, liked: item.liked, like_count: item.like_count })  // undo
    } finally { setBusy(false) }
  }
  return toggle
}

export function Likes({ kind, item, canLike, onChange, label }) {
  const toggle = useLike(kind, item, onChange)
  if (!canLike) return <span className="like-static" title="Join the circle to like posts">♡ {item.like_count}</span>
  return <LikeButton liked={item.liked} count={item.like_count} onToggle={toggle} label={label} />
}

/** Ruled-paper text box with a live character count. */
export function Composer({ id, label, value, onChange, maxLength, rows = 4, placeholder, children, onSubmit, busy, submitLabel, busyLabel, user, autoFocus }) {
  return <form className="composer paper-card" onSubmit={onSubmit}>
    {user && <Avatar name={user.username} size={38} />}
    <div className="composer-body">
      {children}
      <label htmlFor={id} className="composer-label">{label}</label>
      <textarea id={id} className="ruled" required maxLength={maxLength} rows={rows} value={value} autoFocus={autoFocus}
        onChange={event => onChange(event.target.value)} placeholder={placeholder} />
      <div className="composer-foot">
        <span className={`char-count${value.length > maxLength * 0.9 ? ' near' : ''}`}>{value.length} / {maxLength}</span>
        <motion.button className="button button-primary" disabled={busy || !value.trim()} whileTap={{ scale: 0.95 }}>{busy ? busyLabel : submitLabel}</motion.button>
      </div>
    </div>
  </form>
}

export function EditableText({ value, maxLength, onSave, onCancel, label }) {
  const [text, setText] = useState(value)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  async function submit(event) {
    event.preventDefault()
    if (!text.trim()) return
    setBusy(true); setError(null)
    try { await onSave(text.trim()) } catch (err) { setError(err); setBusy(false) }
  }
  return <form className="edit-form" onSubmit={submit}>
    {error && <LoadError error={error} />}
    <label>{label}<textarea className="ruled" required maxLength={maxLength} rows={3} value={text} onChange={event => setText(event.target.value)} /></label>
    <div className="entry-actions"><button className="button button-primary button-small" disabled={busy || !text.trim()}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="text-link" onClick={onCancel}>Cancel</button></div>
  </form>
}

/** Anyone can read; only members can post and reply; authors can edit or delete their own (decision D4). */
export default function ClubDiscussion({ club }) {
  const { user } = useAuth()
  const isMember = Boolean(user && club.is_member)
  const [posts, setPosts] = useState([])
  const [count, setCount] = useState(0)
  const [nextPage, setNextPage] = useState(null)
  const [status, setStatus] = useState({ loading: true, error: null, more: false })
  const [version, setVersion] = useState(0)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [notice, setNotice] = useState({ kind: '', text: '' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    setStatus({ loading: true, error: null, more: false })
    api.get(`/clubs/${club.id}/discussions/?page=1`)
      .then(data => { if (!active) return; setPosts(data.results); setCount(data.count); setNextPage(data.next ? 2 : null); setStatus({ loading: false, error: null, more: false }) })
      .catch(error => { if (active) setStatus({ loading: false, error, more: false }) })
    return () => { active = false }
  }, [club.id, version, user])

  async function loadMore() {
    setStatus(current => ({ ...current, more: true }))
    try {
      const data = await api.get(`/clubs/${club.id}/discussions/?page=${nextPage}`)
      setPosts(current => [...current, ...data.results.filter(item => !current.some(post => post.id === item.id))])
      setNextPage(data.next ? nextPage + 1 : null)
      setStatus({ loading: false, error: null, more: false })
    } catch (error) { setStatus({ loading: false, error, more: false }) }
  }

  async function publish(event) {
    event.preventDefault()
    if (!body.trim()) return
    setBusy(true); setNotice({ kind: '', text: '' })
    try {
      const created = await api.post(`/clubs/${club.id}/discussions/`, { content: body.trim(), title: title.trim() })
      setPosts(current => [created, ...current]); setCount(value => value + 1); setBody(''); setTitle('')
      setNotice({ kind: 'success', text: 'Your discussion was published.' })
    } catch (error) { setNotice({ kind: 'error', text: error.message }) } finally { setBusy(false) }
  }

  const replace = updated => setPosts(current => current.map(post => post.id === updated.id ? { ...post, ...updated } : post))
  const removed = id => { setPosts(current => current.filter(post => post.id !== id)); setCount(value => value - 1) }

  return <section className="discussions" aria-labelledby="discussion-heading">
    <div className="section-head small"><div><p className="eyebrow">Around the table</p><h2 id="discussion-heading">The conversation continues.</h2></div>
      <p className="meta">{count} {count === 1 ? 'discussion' : 'discussions'}{!isMember && ' · Join the circle to post or reply.'}</p></div>
    <AnimatePresence>{notice.text && <motion.p key={notice.text} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className={notice.kind === 'error' ? 'form-alert' : 'form-success'} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</motion.p>}</AnimatePresence>
    {isMember && <Composer id="discussion-body" label="Start a discussion" value={body} onChange={setBody} maxLength={2000} user={user}
      placeholder="What stayed with you after reading?" onSubmit={publish} busy={busy} submitLabel="Publish discussion" busyLabel="Publishing…">
      <input className="composer-title" aria-label="Discussion title (optional)" maxLength={200} value={title} onChange={event => setTitle(event.target.value)} placeholder="Give it a title (optional)" />
    </Composer>}
    {status.loading && !posts.length && <SkeletonRows count={3} label="Loading the conversation…" />}
    {status.error && <LoadError error={status.error} onRetry={() => setVersion(value => value + 1)} />}
    {!status.loading && !status.error && !posts.length && <div className="empty-state small"><h3>A quiet table, ready for the first thought.</h3>{isMember && <p>What stayed with you after reading?</p>}</div>}
    <div className="thread-list">
      <AnimatePresence initial={false}>
        {posts.map((post, index) => <motion.div key={post.id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay: Math.min(index, 8) * 0.05 } }} exit={{ opacity: 0, x: -40, transition: { duration: 0.25 } }}>
          <ThreadCard post={post} club={club} isMember={isMember} onUpdated={replace} onDeleted={removed} />
        </motion.div>)}
      </AnimatePresence>
    </div>
    {nextPage && <div className="load-more"><button type="button" className="button button-ghost" onClick={loadMore} disabled={status.more}>{status.more ? 'Loading…' : 'Show older discussions'}</button></div>}
  </section>
}

function ThreadCard({ post, club, isMember, onUpdated, onDeleted }) {
  const { user } = useAuth()
  const isAuthor = user && post.author.id === user.id
  const [editing, setEditing] = useState(false)
  const url = `/clubs/${club.id}/discussions/${post.id}`

  async function remove() {
    if (!window.confirm('Delete this discussion and its replies? This cannot be undone.')) return
    await api.delete(`/discussions/${post.id}/`).then(() => onDeleted(post.id)).catch(error => window.alert(error.message))
  }

  return <article className={`thread-card paper-card${isAuthor ? ' is-own' : ''}`}>
    <header className="thread-head">
      <Avatar name={post.author.username} size={38} />
      <p className="thread-byline"><Link className="reader-link" to={`/readers/${post.author.username}`}>{post.author.username}</Link>
        <span className="meta"> · {timeAgo(post.created_at)}{wasEdited(post) && ' · edited'}</span></p>
      {isAuthor && !editing && <MoreMenu label="Discussion actions" items={[{ label: 'Edit', onSelect: () => setEditing(true) }, { label: 'Delete', onSelect: remove, danger: true }]} />}
    </header>
    {post.title && <h3 className="thread-title"><Link to={url}>{post.title}</Link></h3>}
    {editing ? <EditableText label="Edit your discussion" value={post.content} maxLength={2000} onCancel={() => setEditing(false)}
      onSave={async content => { onUpdated(await api.patch(`/discussions/${post.id}/`, { content })); setEditing(false) }} />
      : <p className="thread-excerpt">{post.content}</p>}
    <footer className="thread-foot">
      <Likes kind="discussions" item={post} canLike={isMember} onChange={onUpdated} label="this discussion" />
      <Link className="thread-replies" to={url}>{post.comment_count} {post.comment_count === 1 ? 'reply' : 'replies'}{isMember ? ' · Reply' : ''}</Link>
      {post.comment_count > 0 && post.last_activity && <span className="meta">last reply {timeAgo(post.last_activity)}</span>}
    </footer>
  </article>
}
