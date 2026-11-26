import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'

function Field({ id, label, error, hint, ...input }) {
  return <>
    <label htmlFor={id}>{label}</label>
    <input id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? id + '-error' : hint ? id + '-hint' : undefined} {...input} />
    {error ? <p className="field-error" id={id + '-error'}>{error}</p> : hint && <p className="demo-note" id={id + '-hint'}>{hint}</p>}
  </>
}

export default function Auth({ register = false }) {
  const { user, login, register: createAccount } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const destination = location.state?.from || '/'
  const [form, setForm] = useState({ username: '', email: location.state?.email || '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [alert, setAlert] = useState('')
  const [suggestRegister, setSuggestRegister] = useState(false)
  const [busy, setBusy] = useState(false)

  if (user) {
    return <main className="clubs-page auth-page"><header className="clubs-intro"><p className="eyebrow">The reading society</p><h1>You are<br /><em>signed in.</em></h1><p className="lede">Welcome, {user.username}.</p></header><p><Link className="button button-primary" to="/">Explore books →</Link></p><Link className="text-link" to="/profile">Go to your profile →</Link></main>
  }

  const update = name => event => {
    setForm({ ...form, [name]: event.target.value })
    if (errors[name]) setErrors({ ...errors, [name]: '' })
  }

  async function submit(event) {
    event.preventDefault()
    setAlert('')
    setSuggestRegister(false)
    const problems = {}
    if (register && form.password !== form.confirm) problems.confirm = 'The two passwords do not match.'
    if (Object.keys(problems).length) { setErrors(problems); return }
    setBusy(true)
    try {
      if (register) await createAccount({ username: form.username.trim(), email: form.email.trim(), password: form.password })
      else await login({ email: form.email.trim(), password: form.password })
      navigate(destination, { replace: true })
    } catch (error) {
      setErrors(error.fields || {})
      const hasFieldErrors = Object.keys(error.fields || {}).some(key => ['username', 'email', 'password'].includes(key))
      setAlert(hasFieldErrors ? 'Please correct the highlighted fields.' : error.message)
      // Failed sign-in: the account may simply not exist yet, so offer registration (same message either way).
      setSuggestRegister(!register && error.status === 401)
      setBusy(false)
    }
  }

  return <main className="clubs-page auth-page">
    <header className="clubs-intro"><p className="eyebrow">The reading society</p><h1>{register ? 'A seat at' : 'Welcome'}<br /><em>{register ? 'the table.' : 'back, reader.'}</em></h1>
      <p className="lede">{register ? 'Create an account to join clubs, write reviews and keep your reading list.' : 'Sign in with the email address you registered with.'}</p>
      {location.state?.from && <p className="demo-note">Please sign in to continue.</p>}
    </header>
    <form className="discussion-form profile-form" onSubmit={submit} noValidate={false}>
      {alert && <div className="form-alert" role="alert"><p>{alert}</p>
        {suggestRegister && <p>Don’t have an account yet? <Link className="text-link" to="/register" state={{ ...location.state, email: form.email.trim() }}>Create an account with this email →</Link></p>}
      </div>}
      {register && <Field id="auth-name" label="Username" required minLength={2} maxLength={40} autoComplete="username" value={form.username} onChange={update('username')} error={errors.username} hint="2–40 characters. Shown to other readers." />}
      <Field id="auth-email" label="Email" type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} />
      <Field id="auth-password" label="Password" type="password" required minLength={register ? 8 : 1} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'} value={form.password} onChange={update('password')} error={errors.password} hint={register ? 'At least 8 characters. Avoid common words or only numbers.' : ''} />
      {register && <Field id="auth-confirm" label="Confirm password" type="password" required autoComplete="new-password" value={form.confirm} onChange={update('confirm')} error={errors.confirm} />}
      <button className="button button-primary" disabled={busy}>{busy ? (register ? 'Creating account…' : 'Signing in…') : (register ? 'Create account' : 'Sign in')}</button>
    </form>
    <p><Link className="text-link" to={register ? '/login' : '/register'} state={location.state}>{register ? 'Already have an account? Sign in' : 'New here? Create an account'}</Link></p>
  </main>
}
