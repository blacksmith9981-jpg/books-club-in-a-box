import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { api } from './api'
import { useAuth } from './AuthContext'
import { readingTime } from './FreeLibrary'
import { EASE, SkeletonRows } from './motion'
import { LoadError, useApi } from './ui'

const SIZES = ['small', 'medium', 'large', 'larger']
const THEMES = [['paper', 'Paper'], ['sepia', 'Sepia'], ['night', 'Night']]

function usePreference(key, fallback, allowed) {
  const [value, setValue] = useState(() => {
    try { const saved = localStorage.getItem(key); return allowed.includes(saved) ? saved : fallback } catch { return fallback }
  })
  const update = useCallback(next => { setValue(next); try { localStorage.setItem(key, next) } catch { /* private mode */ } }, [key])
  return [value, update]
}

/** Visitors' place is kept in this browser; signed-in readers' place is saved on the server. */
const localKey = bookId => `bc-reading-${bookId}`
function readLocal(bookId) {
  try { return JSON.parse(localStorage.getItem(localKey(bookId))) } catch { return null }
}

export default function Reader() {
  const { bookId, chapter: chapterParam } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const reduce = useReducedMotion()
  const toc = useApi(`/books/${bookId}/chapters/`)
  const number = Number(chapterParam) || null
  const chapter = useApi(number ? `/books/${bookId}/chapters/${number}/` : null, { auth: false })
  const [size, setSize] = usePreference('bc-reader-size', 'medium', SIZES)
  const [theme, setTheme] = usePreference('bc-reader-theme', 'paper', THEMES.map(([value]) => value))
  const [scrolled, setScrolled] = useState(0)
  const restore = useRef(null)      // scroll position to restore once the chapter has loaded
  const direction = useRef(1)       // 1 = forward (next chapter), -1 = back
  const saveTimer = useRef(null)

  // No chapter in the address yet: continue where the reader stopped, or start at chapter 1.
  useEffect(() => {
    if (number || !toc.data) return
    const saved = toc.data.progress || readLocal(bookId)
    const valid = saved && toc.data.chapters.some(item => item.number === saved.chapter)
    if (valid) restore.current = saved.position
    navigate(`/books/${bookId}/read/${valid ? saved.chapter : 1}`, { replace: true })
  }, [number, toc.data, bookId, navigate])

  const save = useCallback((chapterNumber, position) => {
    const place = { chapter: chapterNumber, position: Math.round(position * 1000) / 1000 }
    if (user) api.put(`/reading-progress/${bookId}/`, place).catch(() => { /* reading continues; next save retries */ })
    else { try { localStorage.setItem(localKey(bookId), JSON.stringify(place)) } catch { /* private mode */ } }
  }, [user, bookId])

  // After a chapter loads: remember where to scroll (saved spot when continuing, else the top) and save the place.
  // The scroll itself happens in placeScroll(), once the chapter text is on the page.
  // (restore.current is only cleared once the scroll happened, so running this twice is harmless.)
  const pendingScroll = useRef(null)
  useLayoutEffect(() => {
    if (!chapter.data) return
    pendingScroll.current = restore.current || 0
    save(chapter.data.number, pendingScroll.current)
  }, [chapter.data, save])

  const placeScroll = useCallback(() => {
    const target = pendingScroll.current
    if (target === null) return
    pendingScroll.current = null
    restore.current = null
    const article = document.querySelector('.reader-text')
    if (!article || !target) { window.scrollTo({ top: 0, behavior: 'instant' }); return }
    const top = article.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.4
    const span = article.offsetHeight - window.innerHeight * 0.6
    window.scrollTo({ top: Math.max(0, top + span * target), behavior: 'instant' })
  }, [])

  // Once the chapter text is on the page, scroll to the saved spot (or the top).
  const shown = chapter.data && chapter.data.number === number ? chapter.data.number : null
  useEffect(() => {
    if (shown) placeScroll()  // effects run after the text is laid out, so measuring is safe
  }, [shown, placeScroll])

  // Track how far down the chapter the reader is (progress bar + saving every couple of seconds).
  useEffect(() => {
    if (!chapter.data) return
    const onScroll = () => {
      const article = document.querySelector('.reader-text')
      if (!article) return
      const box = article.getBoundingClientRect()
      const fraction = Math.min(1, Math.max(0, (window.innerHeight * 0.4 - box.top) / Math.max(1, box.height - window.innerHeight * 0.6)))
      setScrolled(fraction)
      clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => save(chapter.data.number, fraction), 1500)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(saveTimer.current) }
  }, [chapter.data, save])

  const go = useCallback(target => {
    if (!target) return
    direction.current = target > (number || 0) ? 1 : -1
    navigate(`/books/${bookId}/read/${target}`)
  }, [bookId, navigate, number])

  // Keyboard: ← previous chapter, → next chapter (not while typing in a field).
  useEffect(() => {
    const onKey = event => {
      if (event.target.closest?.('input, textarea, select') || event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === 'ArrowRight') go(chapter.data?.next)
      if (event.key === 'ArrowLeft') go(chapter.data?.previous)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [chapter.data, go])

  if (toc.error) {
    return toc.error.status === 404
      ? <main className="page page-narrow not-found"><h1>This book isn’t in the free library.</h1><Link className="text-link" to={`/books/${bookId}`}>Back to the book</Link></main>
      : <main className="page page-narrow"><LoadError error={toc.error} onRetry={toc.reload} /></main>
  }
  if (!toc.data) return <main className="page page-narrow"><SkeletonRows count={3} label="Opening the book…" /></main>

  const { book, chapters } = toc.data
  const total = chapters.length
  const overall = number ? ((number - 1) + scrolled) / total : 0
  const sizeIndex = SIZES.indexOf(size)
  const current = chapter.data
  const nextTitle = current?.next && chapters[current.next - 1]?.title
  const previousTitle = current?.previous && chapters[current.previous - 1]?.title

  return <main className={`reader reader-${theme} reader-size-${size}`}>
    <div className="reader-progress" aria-hidden="true"><motion.span style={{ scaleX: overall }} /></div>
    <div className="reader-bar-top">
      <Link className="back-link" to={`/books/${book.id}`}>← <span>{book.title}</span></Link>
      <label className="reader-chapter-select"><span className="sr-only">Chapter</span>
        <select value={number || ''} onChange={event => go(Number(event.target.value))}>
          {chapters.map(item => <option key={item.number} value={item.number}>{item.number}. {item.title}</option>)}
        </select>
      </label>
      <div className="reader-tools" role="group" aria-label="Reading settings">
        <button type="button" className="icon-button" onClick={() => setSize(SIZES[Math.max(0, sizeIndex - 1)])} disabled={sizeIndex === 0} aria-label="Smaller text">A−</button>
        <button type="button" className="icon-button" onClick={() => setSize(SIZES[Math.min(SIZES.length - 1, sizeIndex + 1)])} disabled={sizeIndex === SIZES.length - 1} aria-label="Larger text">A+</button>
        {THEMES.map(([value, label]) => <button type="button" key={value} className={`theme-dot theme-${value}`} aria-pressed={theme === value} aria-label={`${label} theme`} onClick={() => setTheme(value)} />)}
      </div>
    </div>

    <div className="reader-page">
      <header className="reader-head">
        <p className="mono-label">{book.author} · {readingTime(toc.data.reading_minutes)} · Chapter {number || 1} of {total}</p>
        <h1>{book.title}</h1>
      </header>
      {chapter.error && <LoadError error={chapter.error} onRetry={chapter.reload} />}
      {current && current.number === number
        // A new key for every chapter replays the page-turn entrance (no exit step that could stall).
        ? <motion.article key={current.number} className="reader-text"
          initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40 * direction.current, rotateY: 6 * direction.current }}
          animate={{ opacity: 1, x: 0, rotateY: 0, transition: { duration: 0.5, ease: EASE } }}
          dangerouslySetInnerHTML={{ __html: current.content }} />
        : !chapter.error && <SkeletonRows count={3} label="Turning the page…" />}

      {current && <nav className="reader-nav" aria-label="Chapters">
        {current.previous ? <button type="button" className="reader-nav-button" onClick={() => go(current.previous)} aria-label={`Previous chapter: ${previousTitle}`}>
          <span className="meta">← Previous</span><span>{previousTitle}</span></button> : <span />}
        {current.next ? <button type="button" className="reader-nav-button next" onClick={() => go(current.next)} aria-label={`Next chapter: ${nextTitle}`}>
          <span className="meta">Next →</span><span>{nextTitle}</span></button>
          : <div className="reader-finished"><p className="eyebrow">The end</p><p>You finished {book.title}. What stayed with you?</p>
            <div className="form-actions"><Link className="button button-primary" to={`/books/${book.id}#review-heading`}>Write a review</Link><Link className="text-link" to="/clubs">Find a circle to discuss it →</Link></div></div>}
      </nav>}
      <p className="hint reader-credit">{toc.data.license} <a className="text-link" href={toc.data.source_url} target="_blank" rel="noreferrer">About this edition ↗</a>{!user && ' · Your place is saved in this browser. Sign in to keep it on every device.'}</p>
    </div>
  </main>
}
