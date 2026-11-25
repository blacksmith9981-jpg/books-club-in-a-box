import { useEffect, useState } from 'react'
import { api, authApi } from './api'
import { useAuth } from './AuthContext'

const FALLBACK_INTERESTS = ['Classics', 'Literary Fiction', 'Fantasy', 'Science Fiction', 'Mystery & Thriller', 'Romance', 'Poetry', 'Biography & Memoir']
const toDraft = user => ({ username: user.username, bio: user.bio || '', interests: user.interests || [] })

export default function Profile() {
  const { user, setUser } = useAuth()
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
      setUser(saved)
      setDraft(toDraft(saved))
      setErrors({})
      setNotice({ kind: 'success', text: 'Your profile is saved.' })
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

  return <main className="clubs-page">
    <header className="clubs-intro"><p className="eyebrow">Your reader portrait</p><h1>Every reader<br /><em>has a story.</em></h1>
      <p className="demo-note">Signed in as {user.email}. Other readers see your username, bio and interests, never your email.</p></header>
    <div className="profile-layout">
      <aside className="reader-card"><div className="reader-monogram" aria-hidden="true">{user.username.slice(0, 1).toUpperCase()}</div><p className="eyebrow">Books Club in a Box</p><h2>{user.username}</h2><p className="discussion-body">{user.bio || 'A reading life, waiting to be written.'}</p><div className="interest-tags">{(user.interests || []).map(item => <span key={item}>{item}</span>)}</div></aside>
      <form className="discussion-form profile-form" onSubmit={submit}>
        {notice.text && <p className={notice.kind === 'error' ? 'form-alert' : 'form-success'} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
        <label htmlFor="profile-name">Username</label>
        <input id="profile-name" autoComplete="username" required minLength={2} maxLength={40} aria-invalid={errors.username ? 'true' : undefined} value={draft.username} onChange={event => setDraft({ ...draft, username: event.target.value })} />
        {errors.username && <p className="field-error">{errors.username}</p>}
        <label htmlFor="profile-bio">A few words about you <span className="demo-note">(optional)</span></label>
        <textarea id="profile-bio" rows={5} maxLength={500} value={draft.bio} onChange={event => setDraft({ ...draft, bio: event.target.value })} placeholder="The books you return to, the stories you seek…" />
        {errors.bio && <p className="field-error">{errors.bio}</p>}
        <fieldset className="profile-interests"><legend>Reading interests <span className="demo-note">(up to 10)</span></legend>
          {choices.map(item => <label key={item}><input type="checkbox" checked={draft.interests.includes(item)} disabled={!draft.interests.includes(item) && draft.interests.length >= 10} onChange={() => toggleInterest(item)} />{item}</label>)}
        </fieldset>
        {errors.interests && <p className="field-error">{errors.interests}</p>}
        <div className="profile-actions">
          <button className="button button-primary" disabled={busy || !draft.username.trim() || !changed}>{busy ? 'Saving…' : 'Save profile'}</button>
          <button type="button" className="text-link" disabled={busy || !changed} onClick={() => { setDraft(toDraft(user)); setErrors({}); setNotice({ kind: 'status', text: 'Unsaved changes discarded.' }) }}>Cancel changes</button>
        </div>
      </form>
    </div>
  </main>
}
