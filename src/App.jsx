import { NavLink, Route, Routes } from 'react-router-dom'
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
        <p className="section-note">Explore a book that catches your eye, save it to your shelf, or start a reading circle. Try the demo conversations and make space for your next great read.</p>
      </section>
    </main>
  )
}

export default function App() {
  return (
    <ShelfProvider><div className="site-frame">
      <RouteAccessibility />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <NavLink to="/" className="brand" aria-label="Books Club in a Box home"><span>BC</span><i>in a box</i></NavLink>
        <nav aria-label="Primary navigation">{navItems.map(([label, to]) => <NavLink key={to} to={to}>{label}</NavLink>)}</nav>
        <NavLink className="sign-in" to="/profile">My profile</NavLink>
      </header>
      <Routes>
        <Route path="/" element={<Discover />} />
        <Route path="/clubs" element={<Clubs />} />
        <Route path="/clubs/new" element={<CreateClub />} />
        <Route path="/clubs/:clubId" element={<ClubDetail />} />
        <Route path="/shelf" element={<Shelf />} />
        <Route path="/books/:bookId" element={<BookDetail />} />
        <Route path="/recommendations" element={<Recommendations />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/login" element={<Auth key="login" />} />
        <Route path="/register" element={<Auth key="register" register />} />
        <Route path="*" element={<Placeholder title="Page not found." />} />
      </Routes>
      <footer><span>© 2026 Books Club in a Box</span><NavLink to="/login">Account access</NavLink><span>Made for the attentive reader.</span></footer>
    </div></ShelfProvider>
  )
}
