import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { AuthProvider, RequireAuth, useAuth } from './AuthContext'
import Home from './Home'
import Clubs, { ClubDetail } from './Clubs'
import Thread from './Thread'
import FreeLibrary from './FreeLibrary'
import Reader from './Reader'
import Shelf, { ShelfProvider } from './Shelf'
import BookDetail from './BookDetail'
import Recommendations from './Recommendations'
import Profile, { ReaderPage } from './Profile'
import CreateClub from './CreateClub'
import Auth from './Auth'
import RouteAccessibility, { PageArrival } from './RouteAccessibility'
import { PageTurn } from './motion'
import { Avatar } from './ui'

const navItems = [
  ['Discover', '/'],
  ['Free library', '/free'],
  ['Clubs', '/clubs'],
  ['My shelf', '/shelf'],
  ['Reader picks', '/recommendations'],
]

function NotFound() {
  return <main className="page page-narrow not-found">
    <p className="eyebrow">A missing chapter</p>
    <h1>Page not found.</h1>
    <p className="lede">This address does not lead to a page in our collection. Perhaps it was borrowed and never returned.</p>
    <Link className="button button-primary" to="/">Return to Discover</Link>
  </main>
}

function NavLinks({ onNavigate }) {
  return navItems.map(([label, to]) => <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate}>
    {({ isActive }) => <>
      <span>{label}</span>
      {isActive && <motion.span className="nav-ink" layoutId={onNavigate ? 'nav-ink-mobile' : 'nav-ink'} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
    </>}
  </NavLink>)
}

function AccountNav() {
  const { user, checking, logout } = useAuth()
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState(false)
  if (checking) return <span className="account-nav" aria-hidden="true" />
  if (!user) return <div className="account-nav"><NavLink className="button button-ghost button-small" to="/login">Sign in</NavLink></div>
  async function signOut() {
    setLeaving(true)
    navigate('/')  // leave protected pages first, so the login redirect doesn't trigger
    await logout()
    setLeaving(false)
  }
  return <div className="account-nav">
    <NavLink className="account-chip" to="/profile" aria-label={`Your profile, signed in as ${user.username}`}>
      <Avatar name={user.username} size={30} /><span className="account-name">{user.username}</span>
    </NavLink>
    <button type="button" className="button button-ghost button-small" onClick={signOut} disabled={leaving}>{leaving ? 'Signing out…' : 'Sign out'}</button>
  </div>
}

function SiteHeader() {
  const { scrollY } = useScroll()
  const [compact, setCompact] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  useMotionValueEvent(scrollY, 'change', value => setCompact(value > 40))
  useEffect(() => { setMenuOpen(false) }, [pathname])

  return <header className={`site-header${compact ? ' is-compact' : ''}`}>
    <div className="header-inner">
      <NavLink to="/" className="brand" aria-label="Books Club in a Box home"><span className="brand-mark">BC</span><span className="brand-words">Books Club<i>in a box</i></span></NavLink>
      <nav className="primary-nav" aria-label="Primary navigation"><NavLinks /></nav>
      <AccountNav />
      <button type="button" className="icon-button menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}>
        <span className={`burger${menuOpen ? ' open' : ''}`} aria-hidden="true"><i /><i /><i /></span>
      </button>
    </div>
    <AnimatePresence>
      {menuOpen && <motion.nav className="mobile-nav" aria-label="Mobile navigation" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
        <div className="mobile-nav-inner"><NavLinks onNavigate={() => setMenuOpen(false)} /></div>
      </motion.nav>}
    </AnimatePresence>
  </header>
}

function SiteFooter() {
  const { user } = useAuth()
  return <footer className="site-footer">
    <div className="footer-brand">
      <span className="brand-mark">BC</span>
      <p>A private reading society, in a box. Discover a book, keep a shelf, and talk it through with readers who care.</p>
      <span className="stamp stamp-brass">Est. 2026</span>
    </div>
    <nav className="footer-links" aria-label="Footer">
      <div><p className="eyebrow">Read</p><Link to="/">Discover</Link><Link to="/free">Free library</Link><Link to="/#collection">The collection</Link>{user && <Link to="/shelf">My shelf</Link>}</div>
      <div><p className="eyebrow">Gather</p><Link to="/clubs">Reading circles</Link><Link to="/clubs/new">Start a circle</Link>{user && <Link to="/recommendations">Reader picks</Link>}</div>
      <div><p className="eyebrow">Account</p>{user ? <Link to="/profile">Your profile</Link> : <><Link to="/login">Account access</Link><Link to="/register">Create an account</Link></>}</div>
    </nav>
    <p className="footer-base"><span>© 2026 Books Club in a Box</span><span>Made for the attentive reader.</span></p>
  </footer>
}

function AnimatedRoutes() {
  const location = useLocation()
  return <AnimatePresence mode="wait" initial={false}>
    <PageTurn key={location.pathname.replace(/\/read\/\d+$/, '/read')}>
      <PageArrival />
      <Routes location={location}>
        <Route path="/" element={<Home />} />
        <Route path="/clubs" element={<Clubs />} />
        <Route path="/clubs/new" element={<RequireAuth><CreateClub /></RequireAuth>} />
        <Route path="/clubs/:clubId" element={<ClubDetail />} />
        <Route path="/clubs/:clubId/discussions/:discussionId" element={<Thread />} />
        <Route path="/shelf" element={<RequireAuth><Shelf /></RequireAuth>} />
        <Route path="/books/:bookId" element={<BookDetail />} />
        <Route path="/books/:bookId/read" element={<Reader />} />
        <Route path="/books/:bookId/read/:chapter" element={<Reader />} />
        <Route path="/free" element={<FreeLibrary />} />
        <Route path="/readers/:username" element={<ReaderPage />} />
        <Route path="/recommendations" element={<RequireAuth><Recommendations /></RequireAuth>} />
        <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="/login" element={<Auth key="login" />} />
        <Route path="/register" element={<Auth key="register" register />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </PageTurn>
  </AnimatePresence>
}

export default function App() {
  return (
    <AuthProvider><ShelfProvider>
      <RouteAccessibility />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader />
      <div className="site-stage"><AnimatedRoutes /></div>
      <SiteFooter />
    </ShelfProvider></AuthProvider>
  )
}
