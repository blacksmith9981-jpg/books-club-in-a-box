import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useFinePointer } from './motion'
import { colorFor } from './ui'

/**
 * Real edition artwork from the API's cover_url; a typographic cover only if the image is missing or fails.
 * "Living cover": on devices with a mouse the book tilts toward the pointer in 3D, catches a soft
 * light, and shows the depth of its spine. Touch devices and reduced-motion readers get a still cover.
 */
export default function BookCover({ book, size = 'card' }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const fine = useFinePointer()
  const reduce = useReducedMotion()
  const live = fine && !reduce

  const px = useMotionValue(0.5)
  const py = useMotionValue(0.5)
  const spring = { stiffness: 220, damping: 18, mass: 0.5 }
  const rotateY = useSpring(useTransform(px, [0, 1], [-14, 14]), spring)
  const rotateX = useSpring(useTransform(py, [0, 1], [10, -10]), spring)
  const lift = useSpring(0, spring)
  const z = useTransform(lift, [0, 1], [0, 30])
  const glareX = useTransform(px, [0, 1], ['20%', '80%'])
  const glareY = useTransform(py, [0, 1], ['10%', '90%'])
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,250,236,.38), rgba(255,250,236,0) 55%)`

  if (!book) return <div className={`cover-stage cover-${size}`}><div className="cover-object" /></div>
  const showImage = book.cover_url && !failed

  function move(event) {
    const box = event.currentTarget.getBoundingClientRect()
    px.set((event.clientX - box.left) / box.width)
    py.set((event.clientY - box.top) / box.height)
  }
  function leave() { px.set(0.5); py.set(0.5); lift.set(0) }

  return <div className={`cover-stage cover-${size}`} onPointerMove={live ? move : undefined} onPointerEnter={live ? () => lift.set(1) : undefined} onPointerLeave={live ? leave : undefined}>
    <motion.div className="cover-object" style={live ? { rotateX, rotateY, z } : undefined}>
      {showImage && loaded && <span className="cover-spine" aria-hidden="true" />}
      {showImage ? <img className={`edition-cover${loaded ? ' is-loaded' : ''}`} onLoad={() => setLoaded(true)}
        ref={element => { if (element?.complete && element.naturalWidth && !loaded) setLoaded(true) }} src={book.cover_url} alt={`Front cover of ${book.title} by ${book.author}`} loading={size === 'hero' || size === 'large' ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />
        : <div className="cover-fallback" style={{ backgroundColor: colorFor(book.title) }}>
          <span className="cover-number">BOOKS CLUB · READING ROOM</span>
          <span className="cover-ornament" aria-hidden="true">❧</span>
          <span className="cover-title">{book.title}</span>
          <span className="cover-author">{book.author}</span>
          <span className="cover-note">Cover unavailable</span>
        </div>}
      {live && <motion.span className="cover-glare" aria-hidden="true" style={{ backgroundImage: glare, opacity: lift }} />}
    </motion.div>
  </div>
}

/** Cover + genre, title and author used by every book grid (collection, shelf). */
export function BookCard({ book, children }) {
  return <>
    <Link to={`/books/${book.id}`} tabIndex={-1} aria-hidden="true" className="cover-link"><BookCover book={book} /></Link>
    <div className="book-card-body">
      <p className="book-genre">{book.genre}</p>
      <h3><Link to={`/books/${book.id}`}>{book.title}</Link></h3>
      <p className="book-author">by {book.author}</p>
      {children}
    </div>
  </>
}
