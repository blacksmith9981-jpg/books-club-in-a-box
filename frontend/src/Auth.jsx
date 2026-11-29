import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { useAuth } from './AuthContext'
import { EASE, Reveal, RevealTitle } from './motion'

function Field({ id, label, error, hint, ...input }) {
  return <>
    <label htmlFor={id}>{label}</label>
    <input id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? id + '-error' : hint ? id + '-hint' : undefined} {...input} />
    {error ? <p className="field-error" id={id + '-error'}>{error}</p> : hint && <p className="hint" id={id + '-hint'}>{hint}</p>}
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
    return <main className="page page-narrow"><header className="page-intro"><p className="eyebrow">The reading society</p><RevealTitle lines={[{ text: 'You are' }, { text: 'signed in.', em: true }]} /><p className="lede">Welcome, {user.username}.</p></header><div className="form-actions"><Link className="button button-primary" to="/">Explore books</Link><Link className="text-link" to="/profile">Go to your profile →</Link></div></main>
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

  return <main className="page auth-page">
    <aside className="auth-aside" aria-hidden="true">
      <motion.div className="auth-books" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } } }}>
        {['#71343b', '#355b60', '#856032', '#454c39', '#96523d'].map((color, index) => <motion.span key={color} style={{ backgroundColor: color, height: `${70 + (index % 3) * 10}%` }}
          variants={{ hidden: { y: 120, opacity: 0 }, show: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 140, damping: 16 } } }} />)}
      </motion.div>
      <blockquote><p>“I declare after all there is no enjoyment like reading!”</p><cite>Jane Austen, <em>Pride and Prejudice</em> (1813)</cite></blockquote>
    </aside>
    <div className="auth-main">
    <header className="page-intro"><p className="eyebrow">The reading society</p>
      <RevealTitle lines={register ? [{ text: 'A seat at' }, { text: 'the table.', em: true }] : [{ text: 'Welcome' }, { text: 'back, reader.', em: true }]} />
      <p className="lede">{register ? 'Create an account to join clubs, write reviews and keep your reading list.' : 'Sign in with the email address you registered with.'}</p>
      {location.state?.from && <p className="hint">Please sign in to continue.</p>}
    </header>
    <motion.form className="paper-card form-stack" onSubmit={submit} noValidate={false} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25, ease: EASE }}>
      {alert && <div className="form-alert" role="alert"><p>{alert}</p>
        {suggestRegister && <p>Don’t have an account yet? <Link className="text-link" to="/register" state={{ ...location.state, email: form.email.trim() }}>Create an account with this email →</Link></p>}
      </div>}
      {register && <Field id="auth-name" label="Username" required minLength={2} maxLength={40} autoComplete="username" value={form.username} onChange={update('username')} error={errors.username} hint="2–40 characters. Shown to other readers." />}
      <Field id="auth-email" label="Email" type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} />
      <Field id="auth-password" label="Password" type="password" required minLength={register ? 8 : 1} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'} value={form.password} onChange={update('password')} error={errors.password} hint={register ? 'At least 8 characters. Avoid common words or only numbers.' : ''} />
      {register && <Field id="auth-confirm" label="Confirm password" type="password" required autoComplete="new-password" value={form.confirm} onChange={update('confirm')} error={errors.confirm} />}
      <button className="button button-primary" disabled={busy}>{busy ? (register ? 'Creating account…' : 'Signing in…') : (register ? 'Create account' : 'Sign in')}</button>
    </motion.form>
    <Reveal delay={0.4} y={8}><p className="auth-switch"><Link className="text-link" to={register ? '/login' : '/register'} state={location.state}>{register ? 'Already have an account? Sign in' : 'New here? Create an account'}</Link></p></Reveal>
    </div>
  </main>
}
