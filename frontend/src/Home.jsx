import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import BookCover from './BookCover'
import Collection from './Collection'
import { EASE, Reveal, RevealTitle, Stagger, StaggerItem, useFinePointer } from './motion'
import { colorFor, InkRule, Stamp, useApi } from './ui'

const INTRO_KEY = 'bc-intro-played'

/** The opening scene plays in full once per visit; afterwards it is quicker. */
function useFirstVisit() {
  const [first] = useState(() => {
    try {
      const played = sessionStorage.getItem(INTRO_KEY)
      sessionStorage.setItem(INTRO_KEY, '1')
      return !played
    } catch { return false }
  })
  return first
}

function HeroShelf({ books, first }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const fine = useFinePointer()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const drift = reduce || !fine ? 0 : 1
  const ySlow = useSpring(useTransform(scrollYProgress, [0, 1], [0, 60 * drift]), { stiffness: 90, damping: 20 })
  const yFast = useSpring(useTransform(scrollYProgress, [0, 1], [0, -90 * drift]), { stiffness: 90, damping: 20 })
  const tilt = [-6, 3, -2, 5, -4, 2, -3]
  const base = first ? 0.9 : 0.15

  return <div className="hero-shelf" ref={ref} aria-label="Highly rated books">
    <div className="hero-shelf-books">
      {books.map((book, index) => <motion.div key={book.id} className="hero-book" style={{ y: index % 2 ? yFast : ySlow, zIndex: 10 - Math.abs(2 - index) }}>
        <motion.div initial={reduce ? { opacity: 0 } : { opacity: 0, x: 220, y: -40, rotate: 18 }}
          animate={{ opacity: 1, x: 0, y: 0, rotate: tilt[index % tilt.length] }}
          transition={{ delay: base + index * 0.11, type: 'spring', stiffness: 120, damping: 16, mass: 0.9 }}>
          <Link to={`/books/${book.id}`} aria-label={`Open ${book.title}`}><BookCover book={book} size="hero" /></Link>
        </motion.div>
      </motion.div>)}
    </div>
    <motion.span className="hero-shelf-plank" aria-hidden="true" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: base - 0.3, duration: 1, ease: EASE }} />
  </div>
}

function Hero() {
  const first = useFirstVisit()
  const shelf = useApi('/books/?ordering=rating&page_size=7', { auth: false })
  const books = (shelf.data?.results || []).filter(book => book.cover_url).slice(0, 5)
  const d = first ? 0.35 : 0.05
  return <section className="hero">
    <div className="hero-copy">
      <motion.p className="eyebrow typewriter" initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: first ? 1.1 : 0.4, ease: 'linear' }}>
        Books Club in a Box · Issue No. 01
      </motion.p>
      <RevealTitle delay={d} lines={[{ text: 'Find a book worth' }, { text: 'talking about.', em: true }]} />
      <Reveal delay={d + 0.55} y={16}><p className="lede">A considered home for readers, memorable books, and the conversations that continue after the final page.</p></Reveal>
      <Reveal delay={d + 0.7} y={16} className="hero-actions">
        <a className="button button-primary" href="#collection">Explore the collection</a>
        <a className="text-link" href="#how-it-works">How it works <span aria-hidden="true">→</span></a>
      </Reveal>
    </div>
    {books.length > 0 && <HeroShelf books={books} first={first} />}
  </section>
}

const STEPS = [
  ['I', 'Discover', 'Browse a hand-picked collection, or find almost any book through Google Books.'],
  ['II', 'Read', 'Read 49 public-domain classics free, right here, and keep a shelf of everything else you want to read.'],
  ['III', 'Discuss', 'Join a reading circle, start a thread, and reply to readers who care about the same pages.'],
]

function HowItWorks() {
  return <section className="how" id="how-it-works" aria-labelledby="how-heading">
    <Reveal><p className="eyebrow">A shared reading life</p><h2 id="how-heading">Discover. Read.<br /><em>Start a conversation.</em></h2><InkRule /></Reveal>
    <Stagger className="how-steps">
      {STEPS.map(([numeral, title, text]) => <StaggerItem key={title} className="paper-card how-step">
        <span className="how-numeral" aria-hidden="true">{numeral}</span><h3>{title}</h3><p>{text}</p>
      </StaggerItem>)}
    </Stagger>
  </section>
}

function FreeLibraryTeaser() {
  const free = useApi('/books/?free=true&page_size=8&ordering=rating', { auth: false })
  const books = (free.data?.results || []).filter(book => book.cover_url).slice(0, 6)
  if (!books.length) return null
  return <section className="free-teaser" aria-labelledby="free-teaser-heading">
    <div className="free-teaser-copy">
      <Reveal><p className="eyebrow">The free library</p><h2 id="free-teaser-heading">{free.data.count} classics,<br /><em>every page free.</em></h2>
        <p className="lede">Pride and Prejudice, Dracula, The Great Gatsby and more, in full, with a reader that remembers your place.</p>
        <Link className="button button-primary" to="/free">Open the free library</Link></Reveal>
    </div>
    <Stagger className="free-teaser-books" gap={0.08}>
      {books.map(book => <StaggerItem key={book.id}><Link to={`/books/${book.id}/read`} aria-label={`Read ${book.title}`}><BookCover book={book} size="small" /></Link></StaggerItem>)}
    </Stagger>
  </section>
}

function CirclesTeaser() {
  const clubs = useApi('/clubs/?page_size=3', { auth: false })
  const list = clubs.data?.results || []
  if (!list.length) return null
  return <section className="teaser" aria-labelledby="teaser-heading">
    <Reveal className="section-head"><div><p className="eyebrow">Around the table tonight</p><h2 id="teaser-heading">Circles worth joining.</h2></div>
      <Link className="text-link" to="/clubs">See every circle <span aria-hidden="true">→</span></Link></Reveal>
    <Stagger className="teaser-grid">
      {list.map(club => <StaggerItem key={club.id}>
        <Link className="paper-card teaser-card" to={`/clubs/${club.id}`} style={{ '--tint': colorFor(club.name) }}>
          <Stamp>{club.current_book_detail?.genre || 'Open reading'}</Stamp>
          <h3>{club.name}</h3>
          <p>{club.current_book_detail ? <>Now reading <em>{club.current_book_detail.title}</em></> : 'Choosing its first book'}</p>
          <span className="meta">{club.member_count} {club.member_count === 1 ? 'member' : 'members'}</span>
        </Link>
      </StaggerItem>)}
    </Stagger>
  </section>
}

export default function Home() {
  return <main className="home">
    <Hero />
    <Collection />
    <HowItWorks />
    <FreeLibraryTeaser />
    <CirclesTeaser />
  </main>
}
