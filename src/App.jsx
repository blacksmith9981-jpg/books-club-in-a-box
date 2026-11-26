import { useState } from 'react'
import { NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { AuthProvider, RequireAuth, useAuth } from './AuthContext'
import Collection from './Collection'
import Clubs, { ClubDetail } from './Clubs'
import Shelf, { ShelfProvider } from './Shelf'
import BookDetail from './BookDetail'
import Recommendations from './Recommendations'
import Profile from './Profile'
import CreateClub from './CreateClub'
import Auth from './Auth'
import RouteAccessibility from './RouteAccessibility'

const navItems = [
  ['Discover', '/'],
  ['Clubs', '/clubs'],
  ['My shelf', '/shelf'],
  ['Reader picks', '/recommendations'],
]

function Placeholder({ title }) {
  return <main className="page-placeholder"><p className="eyebrow">A missing chapter</p><h1>{title}</h1><p>This address does not lead to a page in our collection.</p><NavLink className="text-link" to="/">Return to Discover →</NavLink></main>
}

function Discover() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Books Club in a Box · Issue No. 01</p>
        <h1>Find a book worth<br /><em>talking about.</em></h1>
        <p className="lede">A considered home for readers, memorable books, and the conversations that continue after the final page.</p>
        <div className="hero-actions">
          <a className="button button-primary" href="#collection">Explore the collection</a>
          <a className="text-link" href="#how-it-works">How it works <span aria-hidden="true">→</span></a>
        </div>
      </section>
      <Collection />
      <section className="featured" id="how-it-works" aria-labelledby="featured-heading">
        <div><p className="eyebrow">A shared reading life</p><h2 id="featured-heading">Discover. Read.<br />Start a conversation.</h2></div>
        <p className="section-note">Explore a book that catches your eye, save it to your shelf, or start a reading circle. Join the conversations in our clubs and make space for your next great read.</p>
      </section>
    </main>
  )
}

function AccountNav() {
  const { user, checking, logout } = useAuth()
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState(false)
  if (checking) return <span className="account-nav" aria-hidden="true" />
  if (!user) return <NavLink className="sign-in" to="/login">Sign in</NavLink>
  async function signOut() {
    setLeaving(true)
    navigate('/')  // leave protected pages first, so the login redirect doesn't trigger
    await logout()
    setLeaving(false)
  }
  return <div className="account-nav">
    <NavLink className="account-name" to="/profile" aria-label={`Your profile, signed in as ${user.username}`}>{user.username}</NavLink>
    <button type="button" className="sign-in" onClick={signOut} disabled={leaving}>{leaving ? 'Signing out…' : 'Sign out'}</button>
  </div>
}

function FooterAccountLink() {
  const { user } = useAuth()
  return user ? <NavLink to="/profile">Your profile</NavLink> : <NavLink to="/login">Account access</NavLink>
}

export default function App() {
  return (
    <AuthProvider><ShelfProvider><div className="site-frame">
      <RouteAccessibility />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <NavLink to="/" className="brand" aria-label="Books Club in a Box home"><span>BC</span><i>in a box</i></NavLink>
        <nav aria-label="Primary navigation">{navItems.map(([label, to]) => <NavLink key={to} to={to}>{label}</NavLink>)}</nav>
        <AccountNav />
      </header>
      <Routes>
        <Route path="/" element={<Discover />} />
        <Route path="/clubs" element={<Clubs />} />
        <Route path="/clubs/new" element={<RequireAuth><CreateClub /></RequireAuth>} />
        <Route path="/clubs/:clubId" element={<ClubDetail />} />
        <Route path="/shelf" element={<RequireAuth><Shelf /></RequireAuth>} />
        <Route path="/books/:bookId" element={<BookDetail />} />
        <Route path="/recommendations" element={<RequireAuth><Recommendations /></RequireAuth>} />
        <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="/login" element={<Auth key="login" />} />
        <Route path="/register" element={<Auth key="register" register />} />
        <Route path="*" element={<Placeholder title="Page not found." />} />
      </Routes>
      <footer><span>© 2026 Books Club in a Box</span><FooterAccountLink /><span>Made for the attentive reader.</span></footer>
    </div></ShelfProvider></AuthProvider>
  )
}
