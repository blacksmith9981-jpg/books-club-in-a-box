import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { api } from './api'

/**
 * Loads `path` from the API (null path = don't load).
 * Returns { data, error, loading, reload, setData }.
 */
export function useApi(path, options) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) })
  const [version, setVersion] = useState(0)
  const optionsRef = useRef(options)
  optionsRef.current = options

  useEffect(() => {
    if (!path) { setState({ data: null, error: null, loading: false }); return }
    let active = true
    setState(current => ({ ...current, loading: true, error: null }))
    api.get(path, optionsRef.current)
      .then(data => { if (active) setState({ data, error: null, loading: false }) })
      .catch(error => { if (active) setState({ data: null, error, loading: false }) })
    return () => { active = false }
  }, [path, version])

  const reload = useCallback(() => setVersion(value => value + 1), [])
  const setData = useCallback(update => setState(current => ({
    ...current, data: typeof update === 'function' ? update(current.data) : update,
  })), [])
  return { ...state, reload, setData }
}

/** Returns `value` only after it stopped changing for `delay` ms (for search boxes). */
export function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export function Loading({ label = 'Loading…' }) {
  return <p className="load-state" role="status" aria-live="polite">{label}</p>
}

export function LoadError({ error, onRetry }) {
  return <div className="form-alert" role="alert"><p>{error?.message || 'Something went wrong.'}</p>
    {onRetry && <p><button type="button" className="text-link" onClick={onRetry}>Try again</button></p>}
  </div>
}

export function Stars({ value, label }) {
  const rounded = Math.round(value || 0)
  return <span className="review-stars" aria-label={label || `${rounded} out of 5 stars`}>
    <span aria-hidden="true">{'★'.repeat(rounded)}{'☆'.repeat(5 - rounded)}</span>
  </span>
}

export function RatingSummary({ book }) {
  if (!book.review_count) return <span className="rating-summary">No ratings yet</span>
  // Whole stars rounded down so a 4.5 average never looks like a perfect 5; the exact number is shown beside it.
  return <span className="rating-summary"><Stars value={Math.floor(book.avg_rating)} label={`Average rating ${book.avg_rating.toFixed(1)} out of 5`} /> {book.avg_rating.toFixed(1)} · {book.review_count} {book.review_count === 1 ? 'review' : 'reviews'}</span>
}

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
export function formatDate(value) {
  return value ? dateFormat.format(new Date(value)) : ''
}

export function wasEdited(item) {
  return item.updated_at && item.created_at && new Date(item.updated_at) - new Date(item.created_at) > 2000
}

const PALETTE = ['#71343b', '#355b60', '#454c39', '#856032', '#96523d', '#3c6250']
/** Stable colour for a book or club (used by fallback covers and club art). */
export function colorFor(text = '') {
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return PALETTE[hash % PALETTE.length]
}

export function formatYear(year) {
  if (year === null || year === undefined) return ''
  return year < 0 ? `${-year} BC` : String(year)
}

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
/** "5 minutes ago", "yesterday", or a date for anything older than a month. */
export function timeAgo(value) {
  if (!value) return ''
  const seconds = (new Date(value) - Date.now()) / 1000
  const steps = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [2592000, 'day']]
  if (Math.abs(seconds) < 45) return 'just now'
  for (let index = 1; index < steps.length; index += 1) {
    if (Math.abs(seconds) < steps[index][0]) return relative.format(Math.round(seconds / steps[index - 1][0]), steps[index - 1][1])
  }
  return Math.abs(seconds) < 2592000 ? relative.format(Math.round(seconds / 86400), 'day') : formatDate(value)
}

/** Round monogram for a reader (colour is stable per username). */
export function Avatar({ name = '?', size = 36, className = '' }) {
  return <span className={`avatar ${className}`} aria-hidden="true"
    style={{ width: size, height: size, fontSize: size * 0.42, backgroundColor: colorFor(name) }}>
    {name.slice(0, 1).toUpperCase()}
  </span>
}

export function AvatarStack({ names, total, max = 4, size = 30 }) {
  const shown = names.slice(0, max)
  const extra = (total ?? names.length) - shown.length
  return <span className="avatar-stack" aria-label={`${total ?? names.length} members`}>
    {shown.map(name => <Avatar key={name} name={name} size={size} />)}
    {extra > 0 && <span className="avatar avatar-more" style={{ width: size, height: size }} aria-hidden="true">+{extra}</span>}
  </span>
}

/** Library stamp label (genre, role, status). */
export function Stamp({ children, tone = 'oxblood', className = '' }) {
  return <span className={`stamp stamp-${tone} ${className}`}>{children}</span>
}

/** ♥ button with a pop and a rolling counter. */
export function LikeButton({ liked, count, onToggle, disabled, label }) {
  const reduce = useReducedMotion()
  return <button type="button" className={`like-button${liked ? ' is-liked' : ''}`} aria-pressed={liked} disabled={disabled}
    aria-label={`${liked ? 'Unlike' : 'Like'} ${label} (${count} ${count === 1 ? 'like' : 'likes'})`} onClick={onToggle}>
    <motion.span className="like-heart" aria-hidden="true" key={liked ? 'on' : 'off'}
      initial={reduce ? false : { scale: liked ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 12 }}>
      {liked ? '♥' : '♡'}
    </motion.span>
    <span className="like-count" aria-hidden="true">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={count} initial={reduce ? false : { y: liked ? 12 : -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: liked ? -12 : 12, opacity: 0 }} transition={{ duration: 0.22 }}>{count}</motion.span>
      </AnimatePresence>
    </span>
  </button>
}

/** Small "⋯" menu for actions like Edit / Delete. items: [{ label, onSelect, danger }] */
export function MoreMenu({ items, label = 'More actions' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = event => { if (!ref.current?.contains(event.target)) setOpen(false) }
    const escape = event => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape) }
  }, [open])
  return <div className="more-menu" ref={ref}>
    <button type="button" className="icon-button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>⋯</button>
    <AnimatePresence>
      {open && <motion.div className="more-menu-list" role="menu" initial={{ opacity: 0, scale: 0.92, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -4 }} transition={{ duration: 0.16 }}>
        {items.map(item => <button type="button" role="menuitem" key={item.label} className={item.danger ? 'danger' : undefined}
          onClick={() => { setOpen(false); item.onSelect() }}>{item.label}</button>)}
      </motion.div>}
    </AnimatePresence>
  </div>
}

/**
 * Pill-style switch between options with a sliding highlight.
 * options: [[value, label]]; uses aria-pressed buttons (filters) by default, or role="tab" with `tabs`.
 */
export function Segmented({ options, value, onChange, label, id, tabs = false }) {
  return <div className="segmented" role={tabs ? 'tablist' : 'group'} aria-label={label}>
    {options.map(([optionValue, optionLabel]) => {
      const active = optionValue === value
      const a11y = tabs ? { role: 'tab', 'aria-selected': active } : { 'aria-pressed': active }
      return <button type="button" key={optionValue} {...a11y} className={active ? 'active' : undefined} onClick={() => onChange(optionValue)}>
        {active && <motion.span className="segmented-pill" layoutId={`seg-${id}`} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
        <span className="segmented-label">{optionLabel}</span>
      </button>
    })}
  </div>
}

/** Ink line that draws across under a section heading as it scrolls into view. */
export function InkRule() {
  return <motion.span className="ink-rule" aria-hidden="true" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
}
