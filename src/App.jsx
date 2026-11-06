import { NavLink, Route, Routes } from 'react-router-dom'
import Collection from './Collection'

const navItems = [
  ['Discover', '/'],
  ['Clubs', '/clubs'],
  ['My shelf', '/shelf'],
]

function Placeholder({ title }) {
  return <main className="page-placeholder"><p className="eyebrow">Coming next</p><h1>{title}</h1><p>This section will be built with realistic mock data in the next frontend task.</p></main>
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
        <p className="section-note">Explore a book that catches your eye. Our reading society is taking shape: clubs, conversations, and your personal shelf are coming soon.</p>
      </section>
    </main>
  )
}

export default function App() {
  return (
    <div className="site-frame">
      <header className="site-header">
        <NavLink to="/" className="brand" aria-label="Books Club in a Box home"><span>BC</span><i>in a box</i></NavLink>
        <nav aria-label="Primary navigation">{navItems.map(([label, to]) => <NavLink key={to} to={to}>{label}</NavLink>)}</nav>
        <button className="sign-in">Sign in</button>
      </header>
      <Routes>
        <Route path="/" element={<Discover />} />
        <Route path="/clubs" element={<Placeholder title="Reading together." />} />
        <Route path="/shelf" element={<Placeholder title="Your personal library." />} />
      </Routes>
      <footer><span>© 2026 Books Club in a Box</span><span>Made for the attentive reader.</span></footer>
    </div>
  )
}
