import { useState } from 'react'

const interests = ['Classics', 'Literary fiction', 'Gothic', 'Essays', 'Fantasy', 'Mystery', 'Poetry', 'Nonfiction']
const initialProfile = { username: 'Guest Reader', bio: '', interests: [] }
function readProfile() {
  try {
    const data = JSON.parse(localStorage.getItem('books-club-profile'))
    if (data && typeof data.username === 'string' && data.username.trim() && typeof data.bio === 'string' && Array.isArray(data.interests)) return { username: data.username.slice(0, 40), bio: data.bio.slice(0, 500), interests: interests.filter(item => data.interests.includes(item)) }
  } catch { /* Start a fresh demo if storage is unavailable. */ }
  return initialProfile
}

export default function Profile() {
  const [saved, setSaved] = useState(readProfile)
  const [draft, setDraft] = useState(saved)
  const [notice, setNotice] = useState('')
  function submit(event) {
    event.preventDefault()
    if (!draft.username.trim()) return
    const next = { ...draft, username: draft.username.trim(), bio: draft.bio.trim() }
    setSaved(next)
    setDraft(next)
    try {
      localStorage.setItem('books-club-profile', JSON.stringify(next))
      setNotice('Your demo profile is saved.')
    } catch { setNotice('Profile updated for this visit. Browser storage is unavailable, so it will not survive a reload.') }
  }
  return <main className="clubs-page"><header className="clubs-intro"><p className="eyebrow">Your reader portrait</p><h1>Every reader<br /><em>has a story.</em></h1><p className="demo-note">Demo profile · Stored in this browser only. This is not a signed-in account.</p></header><div className="profile-layout"><aside className="reader-card"><div className="reader-monogram" aria-hidden="true">{saved.username.trim().slice(0, 1).toUpperCase()}</div><p className="eyebrow">Books Club in a Box</p><h2>{saved.username}</h2><p className="discussion-body">{saved.bio || 'A reading life, waiting to be written.'}</p><div className="interest-tags">{saved.interests.map(item => <span key={item}>{item}</span>)}</div></aside><form className="discussion-form profile-form" onSubmit={submit}><label htmlFor="profile-name">Username</label><input id="profile-name" autoComplete="nickname" required maxLength={40} value={draft.username} onChange={event => setDraft({ ...draft, username: event.target.value })} /><label htmlFor="profile-bio">A few words about you <span className="demo-note">(optional)</span></label><textarea id="profile-bio" rows={5} maxLength={500} value={draft.bio} onChange={event => setDraft({ ...draft, bio: event.target.value })} placeholder="The books you return to, the stories you seek…" /><fieldset className="profile-interests"><legend>Reading interests</legend>{interests.map(item => <label key={item}><input type="checkbox" checked={draft.interests.includes(item)} onChange={() => setDraft({ ...draft, interests: draft.interests.includes(item) ? draft.interests.filter(value => value !== item) : [...draft.interests, item] })} />{item}</label>)}</fieldset><div className="profile-actions"><button className="button button-primary" disabled={!draft.username.trim()}>Save profile</button><button type="button" className="text-link" onClick={() => { setDraft(saved); setNotice('Unsaved changes discarded.') }}>Cancel changes</button></div><p className="demo-note" role="status">{notice}</p></form></div></main>
}
