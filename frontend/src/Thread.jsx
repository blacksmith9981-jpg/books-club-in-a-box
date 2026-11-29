import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { api } from './api'
import { useAuth } from './AuthContext'
import { Composer, EditableText, Likes } from './ClubDiscussion'
import { EASE, SkeletonRows } from './motion'
import { Avatar, formatDate, LoadError, MoreMenu, timeAgo, useApi, wasEdited } from './ui'

/** One discussion with all its replies (route /clubs/:clubId/discussions/:discussionId). */
export default function Thread() {
  const { clubId, discussionId } = useParams()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const club = useApi(`/clubs/${clubId}/`)
  const post = useApi(`/discussions/${discussionId}/`)
  const comments = useApi(`/discussions/${discussionId}/comments/`)
  const [editing, setEditing] = useState(false)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  if ((post.loading && !post.data) || (club.loading && !club.data)) return <main className="page page-narrow"><SkeletonRows count={3} label="Opening the discussion…" /></main>
  if (post.error || club.error || String(post.data.club) !== String(clubId)) {
    return (post.error || club.error)?.status === 404 || post.data
      ? <main className="page page-narrow not-found"><h1>Discussion not found.</h1><Link className="text-link" to={`/clubs/${clubId}`}>Back to the circle</Link></main>
      : <main className="page page-narrow"><LoadError error={post.error || club.error} onRetry={() => { post.reload(); club.reload() }} /></main>
  }

  const data = post.data
  const isMember = Boolean(user && club.data.is_member)
  const isAuthor = user && data.author.id === user.id
  const updatePost = changes => post.setData(current => ({ ...current, ...changes }))
  const updateComment = changes => comments.setData(current => current.map(item => item.id === changes.id ? { ...item, ...changes } : item))

  async function removePost() {
    if (!window.confirm('Delete this discussion and its replies? This cannot be undone.')) return
    try { await api.delete(`/discussions/${data.id}/`); navigate(`/clubs/${clubId}`) } catch (err) { setError(err) }
  }

  async function submit(event) {
    event.preventDefault()
    if (!reply.trim()) return
    setBusy(true); setError(null)
    try {
      const created = await api.post(`/discussions/${data.id}/comments/`, { content: reply.trim() })
      comments.setData(current => [...(current || []), created]); setReply('')
      updatePost({ comment_count: data.comment_count + 1 })
    } catch (err) { setError(err) } finally { setBusy(false) }
  }

  async function removeComment(comment) {
    if (!window.confirm('Delete your reply?')) return
    try {
      await api.delete(`/comments/${comment.id}/`)
      comments.setData(current => current.filter(item => item.id !== comment.id))
      updatePost({ comment_count: data.comment_count - 1 })
    } catch (err) { setError(err) }
  }

  return <main className="page page-narrow thread-page">
    <Link className="back-link" to={`/clubs/${clubId}`}>← {club.data.name}</Link>
    <article className="thread-main paper-card">
      <header className="thread-head">
        <Avatar name={data.author.username} size={46} />
        <p className="thread-byline"><Link className="reader-link" to={`/readers/${data.author.username}`}>{data.author.username}</Link>
          <span className="meta"> · {formatDate(data.created_at)}{wasEdited(data) && ' · edited'}</span></p>
        {isAuthor && !editing && <MoreMenu label="Discussion actions" items={[{ label: 'Edit', onSelect: () => setEditing(true) }, { label: 'Delete', onSelect: removePost, danger: true }]} />}
      </header>
      <h1 className="thread-heading">{data.title || `A discussion in ${club.data.name}`}</h1>
      {editing ? <EditableText label="Edit your discussion" value={data.content} maxLength={2000} onCancel={() => setEditing(false)}
        onSave={async content => { updatePost(await api.patch(`/discussions/${data.id}/`, { content })); setEditing(false) }} />
        : <p className="thread-body">{data.content}</p>}
      <footer className="thread-foot">
        <Likes kind="discussions" item={data} canLike={isMember} onChange={updatePost} label="this discussion" />
        <span className="meta">{data.comment_count} {data.comment_count === 1 ? 'reply' : 'replies'}</span>
      </footer>
    </article>

    <section className="replies" aria-labelledby="replies-heading">
      <h2 id="replies-heading" className="eyebrow">Replies in the margin</h2>
      {comments.loading && !comments.data && <SkeletonRows count={2} label="Loading replies…" />}
      {comments.error && <LoadError error={comments.error} onRetry={comments.reload} />}
      {comments.data && !comments.data.length && <p className="hint">No replies yet. {isMember ? 'Be the first to answer.' : ''}</p>}
      <ol className="reply-list">
        <AnimatePresence initial={false}>
          {(comments.data || []).map((comment, index) => <motion.li key={comment.id} layout initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE, delay: Math.min(index, 10) * 0.04 } }} exit={{ opacity: 0, height: 0 }}>
            <Reply comment={comment} canLike={isMember} isOwn={user && comment.author.id === user.id} onChange={updateComment} onDelete={() => removeComment(comment)} />
          </motion.li>)}
        </AnimatePresence>
      </ol>
      {error && <LoadError error={error} />}
      {isMember
        ? <Composer id="reply-body" label="Add a reply" value={reply} onChange={setReply} maxLength={1000} rows={3} user={user}
          placeholder="Write your reply…" onSubmit={submit} busy={busy} submitLabel="Post reply" busyLabel="Posting…" />
        : <p className="hint">{user ? <>Join <Link className="text-link" to={`/clubs/${clubId}`}>{club.data.name}</Link> to reply.</> : <><Link className="text-link" to="/login" state={{ from: location.pathname }}>Sign in</Link> and join the circle to reply.</>}</p>}
    </section>
  </main>
}

function Reply({ comment, canLike, isOwn, onChange, onDelete }) {
  const [editing, setEditing] = useState(false)
  return <article className="reply">
    <Avatar name={comment.author.username} size={32} />
    <div className="reply-body">
      <p className="thread-byline"><Link className="reader-link" to={`/readers/${comment.author.username}`}>{comment.author.username}</Link>
        <span className="meta"> · {timeAgo(comment.created_at)}{wasEdited(comment) && ' · edited'}</span></p>
      {editing
        ? <EditableText label="Edit your reply" value={comment.content} maxLength={1000} onCancel={() => setEditing(false)}
          onSave={async content => { onChange(await api.patch(`/comments/${comment.id}/`, { content })); setEditing(false) }} />
        : <p className="reply-text">{comment.content}</p>}
      <div className="reply-foot"><Likes kind="comments" item={comment} canLike={canLike} onChange={onChange} label={`${comment.author.username}’s reply`} /></div>
    </div>
    {isOwn && !editing && <MoreMenu label="Reply actions" items={[{ label: 'Edit', onSelect: () => setEditing(true) }, { label: 'Delete', onSelect: onDelete, danger: true }]} />}
  </article>
}
