import { useState } from 'react'

function readClub(id) {
  try {
    const saved = JSON.parse(localStorage.getItem('books-club-demo:' + id))
    if (saved && typeof saved.joined === 'boolean' && Array.isArray(saved.posts) && saved.posts.every(post => typeof post.id === 'string' && typeof post.body === 'string' && Array.isArray(post.comments) && post.comments.every(comment => typeof comment === 'string'))) return saved
  } catch { /* Unavailable or invalid storage starts a fresh demo. */ }
  return { joined: false, posts: [] }
}

export default function ClubDiscussion({ club }) {
  const [data, setData] = useState(() => readClub(club.id))
  const [body, setBody] = useState('')
  const [notice, setNotice] = useState('')
  function save(next, message) {
    setData(next)
    try {
      localStorage.setItem('books-club-demo:' + club.id, JSON.stringify(next))
      setNotice(message)
    } catch { setNotice(message + ' Browser storage is unavailable; changes will last only until this page closes.') }
  }
  function post(event) {
    event.preventDefault()
    if (!data.joined || !body.trim()) return
    save({ ...data, posts: [{ id: crypto.randomUUID(), body: body.trim(), comments: [] }, ...data.posts] }, 'Your discussion was added.')
    setBody('')
  }
  return <section className="discussions" aria-labelledby="discussion-heading">
    <p className="eyebrow">Around the table</p><h2 id="discussion-heading">The conversation continues.</h2>
    <p className="demo-note">Demo as Guest Reader · Saved in this browser only, not shared with other readers.</p>
    <button className="button button-primary" onClick={() => save({ ...data, joined: !data.joined }, data.joined ? 'You left the demo circle. Your posts are kept.' : 'Welcome to the circle. You can now post and comment.')}>{data.joined ? 'Leave demo circle' : 'Join demo circle'}</button>
    <p role="status" className="demo-note">{notice}</p>
    {data.joined ? <>
      <form className="discussion-form" onSubmit={post}><label htmlFor="discussion-body">Start a discussion</label><textarea id="discussion-body" required maxLength={2000} rows={4} value={body} onChange={event => setBody(event.target.value)} placeholder={club.prompt} /><button className="button button-primary" disabled={!body.trim()}>Publish discussion</button></form>
      {data.posts.length === 0 && <p className="discussion-empty">A quiet table, ready for your first thought. What stayed with you after reading?</p>}
      {data.posts.map(item => <article className="discussion-entry" key={item.id}><p className="eyebrow">Guest Reader · Demo discussion</p><p className="discussion-body">{item.body}</p><h3>{item.comments.length} {item.comments.length === 1 ? 'reply' : 'replies'}</h3>{item.comments.map((comment, index) => <blockquote key={index}><span className="demo-note">Guest Reader</span><p className="discussion-body">{comment}</p></blockquote>)}<ReplyForm onReply={comment => { if (data.joined) save({ ...data, posts: data.posts.map(post => post.id === item.id ? { ...post, comments: [...post.comments, comment] } : post) }, 'Your reply was added.') }} /></article>)}
    </> : <p className="discussion-empty">Join this demo circle to read discussions and share your thoughts.</p>}
  </section>
}

function ReplyForm({ onReply }) {
  const [reply, setReply] = useState('')
  return <form className="discussion-form" onSubmit={event => { event.preventDefault(); if (reply.trim()) { onReply(reply.trim()); setReply('') } }}><label>Add a reply<textarea required maxLength={1000} rows={2} value={reply} onChange={event => setReply(event.target.value)} /></label><button className="text-link" disabled={!reply.trim()}>Post reply →</button></form>
}
