import { useEffect, useState } from 'react'
import { api } from './api'
import { useAuth } from './AuthContext'
import { formatDate, LoadError, Loading, useApi, wasEdited } from './ui'

/** Anyone can read; only members can post and reply; authors can edit or delete their own (decision D4). */
export default function ClubDiscussion({ club }) {
  const { user } = useAuth()
  const isMember = Boolean(user && club.is_member)
  const [posts, setPosts] = useState([])
  const [count, setCount] = useState(0)
  const [nextPage, setNextPage] = useState(null)
  const [status, setStatus] = useState({ loading: true, error: null, more: false })
  const [version, setVersion] = useState(0)
  const [body, setBody] = useState('')
  const [notice, setNotice] = useState({ kind: '', text: '' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    setStatus({ loading: true, error: null, more: false })
    api.get(`/clubs/${club.id}/discussions/?page=1`, { auth: false })
      .then(data => { if (!active) return; setPosts(data.results); setCount(data.count); setNextPage(data.next ? 2 : null); setStatus({ loading: false, error: null, more: false }) })
      .catch(error => { if (active) setStatus({ loading: false, error, more: false }) })
    return () => { active = false }
  }, [club.id, version])

  async function loadMore() {
    setStatus(current => ({ ...current, more: true }))
    try {
      const data = await api.get(`/clubs/${club.id}/discussions/?page=${nextPage}`, { auth: false })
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
      const created = await api.post(`/clubs/${club.id}/discussions/`, { content: body.trim() })
      setPosts(current => [created, ...current]); setCount(value => value + 1); setBody('')
      setNotice({ kind: 'success', text: 'Your discussion was published.' })
    } catch (error) { setNotice({ kind: 'error', text: error.message }) } finally { setBusy(false) }
  }

  const replace = updated => setPosts(current => current.map(post => post.id === updated.id ? { ...post, ...updated } : post))
  const removed = id => { setPosts(current => current.filter(post => post.id !== id)); setCount(value => value - 1) }

  return <section className="discussions" aria-labelledby="discussion-heading">
    <p className="eyebrow">Around the table</p><h2 id="discussion-heading">The conversation continues.</h2>
    <p className="demo-note">{count} {count === 1 ? 'discussion' : 'discussions'}{!isMember && ' · Join the circle to post or reply.'}</p>
    {notice.text && <p className={notice.kind === 'error' ? 'form-alert' : 'form-success'} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
    {isMember && <form className="discussion-form" onSubmit={publish}><label htmlFor="discussion-body">Start a discussion</label>
      <textarea id="discussion-body" required maxLength={2000} rows={4} value={body} onChange={event => setBody(event.target.value)} placeholder="What stayed with you after reading?" />
      <button className="button button-primary" disabled={busy || !body.trim()}>{busy ? 'Publishing…' : 'Publish discussion'}</button></form>}
    {status.loading && !posts.length && <Loading label="Loading the conversation…" />}
    {status.error && <LoadError error={status.error} onRetry={() => setVersion(value => value + 1)} />}
    {!status.loading && !status.error && !posts.length && <p className="discussion-empty">A quiet table, ready for the first thought. {isMember ? 'What stayed with you after reading?' : ''}</p>}
    {posts.map(post => <Discussion key={post.id} post={post} isMember={isMember} onUpdated={replace} onDeleted={removed} />)}
    {nextPage && <div className="load-more"><button type="button" className="text-link" onClick={loadMore} disabled={status.more}>{status.more ? 'Loading…' : 'Show older discussions'}</button></div>}
  </section>
}

function EditableText({ value, maxLength, onSave, onCancel, label }) {
  const [text, setText] = useState(value)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  async function submit(event) {
    event.preventDefault()
    if (!text.trim()) return
    setBusy(true); setError(null)
    try { await onSave(text.trim()) } catch (err) { setError(err); setBusy(false) }
  }
  return <form className="discussion-form" onSubmit={submit}>
    {error && <LoadError error={error} />}
    <label>{label}<textarea required maxLength={maxLength} rows={3} value={text} onChange={event => setText(event.target.value)} /></label>
    <div className="entry-actions"><button className="button button-primary" disabled={busy || !text.trim()}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="text-link" onClick={onCancel}>Cancel</button></div>
  </form>
}

function Discussion({ post, isMember, onUpdated, onDeleted }) {
  const { user } = useAuth()
  const isAuthor = user && post.author.id === user.id
  const [editing, setEditing] = useState(false)
  const [open, setOpen] = useState(false)

  async function remove() {
    if (!window.confirm('Delete this discussion and its replies? This cannot be undone.')) return
    await api.delete(`/discussions/${post.id}/`).then(() => onDeleted(post.id)).catch(error => window.alert(error.message))
  }

  return <article className="discussion-entry">
    <p className="eyebrow">{post.author.username} · {formatDate(post.created_at)}{wasEdited(post) && ' · edited'}</p>
    {post.title && <h3>{post.title}</h3>}
    {editing ? <EditableText label="Edit your discussion" value={post.content} maxLength={2000} onCancel={() => setEditing(false)}
      onSave={async content => { onUpdated(await api.patch(`/discussions/${post.id}/`, { content })); setEditing(false) }} />
      : <p className="discussion-body">{post.content}</p>}
    {isAuthor && !editing && <div className="entry-actions"><button type="button" className="text-link" onClick={() => setEditing(true)}>Edit</button><button type="button" className="text-link" onClick={remove}>Delete</button></div>}
    <button type="button" className="text-link replies-toggle" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      {open ? 'Hide replies' : `${post.comment_count} ${post.comment_count === 1 ? 'reply' : 'replies'}${isMember ? ' · Reply' : ''}`}
    </button>
    {open && <Comments post={post} isMember={isMember} onCountChange={delta => onUpdated({ id: post.id, comment_count: post.comment_count + delta })} />}
  </article>
}

function Comments({ post, isMember, onCountChange }) {
  const { user } = useAuth()
  const comments = useApi(`/discussions/${post.id}/comments/`, { auth: false })
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [editingId, setEditingId] = useState(null)

  async function submit(event) {
    event.preventDefault()
    if (!reply.trim()) return
    setBusy(true); setError(null)
    try {
      const created = await api.post(`/discussions/${post.id}/comments/`, { content: reply.trim() })
      comments.setData(current => [...(current || []), created]); setReply(''); onCountChange(1)
    } catch (err) { setError(err) } finally { setBusy(false) }
  }

  async function remove(comment) {
    if (!window.confirm('Delete your reply?')) return
    try {
      await api.delete(`/comments/${comment.id}/`)
      comments.setData(current => current.filter(item => item.id !== comment.id)); onCountChange(-1)
    } catch (err) { setError(err) }
  }

  return <div className="comment-thread">
    {comments.loading && <Loading label="Loading replies…" />}
    {comments.error && <LoadError error={comments.error} onRetry={comments.reload} />}
    {(comments.data || []).map(comment => <blockquote key={comment.id}>
      <span className="demo-note">{comment.author.username} · {formatDate(comment.created_at)}{wasEdited(comment) && ' · edited'}</span>
      {editingId === comment.id
        ? <EditableText label="Edit your reply" value={comment.content} maxLength={1000} onCancel={() => setEditingId(null)}
          onSave={async content => { const saved = await api.patch(`/comments/${comment.id}/`, { content }); comments.setData(current => current.map(item => item.id === saved.id ? saved : item)); setEditingId(null) }} />
        : <p className="discussion-body">{comment.content}</p>}
      {user && comment.author.id === user.id && editingId !== comment.id && <div className="entry-actions"><button type="button" className="text-link" onClick={() => setEditingId(comment.id)}>Edit</button><button type="button" className="text-link" onClick={() => remove(comment)}>Delete</button></div>}
    </blockquote>)}
    {comments.data && !comments.data.length && <p className="demo-note">No replies yet.</p>}
    {error && <LoadError error={error} />}
    {isMember && <form className="discussion-form" onSubmit={submit}><label>Add a reply<textarea required maxLength={1000} rows={2} value={reply} onChange={event => setReply(event.target.value)} /></label>
      <button className="text-link" disabled={busy || !reply.trim()}>{busy ? 'Posting…' : 'Post reply →'}</button></form>}
  </div>
}
