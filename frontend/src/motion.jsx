import { Fragment, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'

/**
 * Shared motion vocabulary for the whole site, so every page moves the same way.
 * Everything here respects the reader's "reduce motion" setting: movement is replaced
 * by a short fade (or nothing) when it is on.
 */

export const EASE = [0.22, 1, 0.36, 1]          // soft "ease out", like paper settling
export const SPRING = { type: 'spring', stiffness: 380, damping: 30, mass: 0.8 }

/** True on devices with a mouse (tilt and hover effects make no sense on touch screens). */
export function useFinePointer() {
  const query = '(hover: hover) and (pointer: fine)'
  const [fine, setFine] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches)
  useEffect(() => {
    const list = window.matchMedia?.(query)
    if (!list) return
    const update = () => setFine(list.matches)
    list.addEventListener?.('change', update)
    return () => list.removeEventListener?.('change', update)
  }, [])
  return Boolean(fine)
}

/** Page wrapper: pages turn like a leaf of paper (hinged on the left) when the route changes. */
export function PageTurn({ children }) {
  const reduce = useReducedMotion()
  const variants = reduce
    ? { initial: { opacity: 0 }, enter: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.15 } } }
    : {
      initial: { opacity: 0, rotateY: 7, x: 36, filter: 'blur(2px)' },
      enter: { opacity: 1, rotateY: 0, x: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: EASE } },
      exit: { opacity: 0, rotateY: -9, x: -28, transition: { duration: 0.32, ease: [0.4, 0, 1, 1] } },
    }
  return <motion.div className="page-turn" variants={variants} initial="initial" animate="enter" exit="exit">
    {children}
  </motion.div>
}

/** Fades and lifts its children into view the first time they scroll on screen. */
export function Reveal({ children, delay = 0, y = 28, as = 'div', className, ...rest }) {
  const reduce = useReducedMotion()
  const Tag = motion[as]
  return <Tag className={className} initial={{ opacity: 0, y: reduce ? 0 : y }} whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '0px 0px -8% 0px' }} transition={{ duration: 0.7, delay, ease: EASE }} {...rest}>
    {children}
  </Tag>
}

/** A list whose items cascade in one after another (use with <StaggerItem>). */
export function Stagger({ children, as = 'div', className, gap = 0.07, ...rest }) {
  const Tag = motion[as]
  return <Tag className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: '0px 0px -5% 0px' }}
    variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }} {...rest}>
    {children}
  </Tag>
}

export function StaggerItem({ children, as = 'div', className, ...rest }) {
  const reduce = useReducedMotion()
  const Tag = motion[as]
  return <Tag className={className} variants={{
    hidden: { opacity: 0, y: reduce ? 0 : 26, scale: reduce ? 1 : 0.985 },
    show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE } },
  }} {...rest}>{children}</Tag>
}

/** Moves its content at a different speed from the page while scrolling (depth). */
export function Parallax({ children, speed = 0.18, className }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const fine = useFinePointer()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const range = reduce || !fine ? 0 : speed * 260
  const y = useSpring(useTransform(scrollYProgress, [0, 1], [range, -range]), { stiffness: 120, damping: 24, mass: 0.4 })
  return <motion.div ref={ref} className={className} style={{ y }}>{children}</motion.div>
}

/** Headline whose words rise out of a mask one by one (used for page titles). */
export function RevealTitle({ lines, as = 'h1', delay = 0.05, className }) {
  const reduce = useReducedMotion()
  const Tag = motion[as]
  let index = 0
  return <Tag className={className} initial="hidden" animate="show" aria-label={lines.map(line => line.text).join(' ')}
    variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: delay } } }}>
    {lines.map((line, lineIndex) => <span key={lineIndex} className="title-line" aria-hidden="true">
      {line.text.split(' ').map(word => {
        index += 1
        const content = line.em ? <em>{word}</em> : word
        return <Fragment key={index}><span className="word-mask">
          <motion.span className="word" variants={{
            hidden: { y: reduce ? 0 : '110%', opacity: reduce ? 0 : 1 },
            show: { y: '0%', opacity: 1, transition: { duration: 0.8, ease: EASE } },
          }}>{content}</motion.span>
        </span>{' '}</Fragment>
      })}
      {lineIndex < lines.length - 1 && <br />}
    </span>)}
  </Tag>
}

/** Grey page shapes shown while content loads, instead of "Loading…" text. */
export function Skeleton({ className = '', style }) {
  return <span className={`skeleton ${className}`} style={style} aria-hidden="true" />
}

export function SkeletonCards({ count = 6, label = 'Loading…' }) {
  return <div className="book-grid" role="status" aria-label={label}>
    {Array.from({ length: count }, (_, index) => <div className="book-card" key={index}>
      <Skeleton className="skeleton-cover" />
      <Skeleton className="skeleton-line short" /><Skeleton className="skeleton-line" /><Skeleton className="skeleton-line mid" />
    </div>)}
    <span className="sr-only">{label}</span>
  </div>
}

export function SkeletonRows({ count = 3, label = 'Loading…' }) {
  return <div className="skeleton-rows" role="status" aria-label={label}>
    {Array.from({ length: count }, (_, index) => <div className="paper-card skeleton-row" key={index}>
      <Skeleton className="skeleton-avatar" />
      <div><Skeleton className="skeleton-line short" /><Skeleton className="skeleton-line" /><Skeleton className="skeleton-line mid" /></div>
    </div>)}
    <span className="sr-only">{label}</span>
  </div>
}
