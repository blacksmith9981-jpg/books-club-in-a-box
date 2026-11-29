import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE = 'Books Club in a Box'

function headingText(main) {
  const heading = main?.querySelector('h1')
  if (!heading) return ''
  // Animated titles carry their full text in aria-label; otherwise read the text
  // (innerText keeps spaces around <br>; textContent is the fallback in tests).
  const text = heading.getAttribute('aria-label') || heading.innerText || heading.textContent || ''
  return text.replace(/\s+/g, ' ').trim()
}

/**
 * Rendered inside each page (after the page-turn animation mounts it):
 * focuses the main landmark and scrolls to the #anchor or the top of the page.
 */
export function PageArrival() {
  const { pathname, hash } = useLocation()
  // Inside the book reader, changing chapter is not a new page: the reader scrolls by itself.
  const page = pathname.replace(/\/read\/\d+$/, '/read')
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const main = document.querySelector('main')
      if (!main) return
      main.id = 'main-content'
      main.tabIndex = -1
      let anchor = hash.slice(1)
      try { anchor = decodeURIComponent(anchor) } catch { /* Malformed fragments must not crash navigation. */ }
      const target = anchor ? document.getElementById(anchor) : null
      if (target) target.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
      else window.scrollTo?.({ top: 0, behavior: 'instant' })
      main.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [page, hash])
  return null
}

/** Keeps the tab title in sync with the page heading, including headings that appear after data loads. */
export default function RouteAccessibility() {
  const { pathname } = useLocation()
  useEffect(() => {
    const update = () => {
      const main = document.querySelector('main')
      if (main && !main.id) { main.id = 'main-content'; main.tabIndex = -1 }
      const text = headingText(main)
      const next = text ? `${text} · ${SITE}` : SITE
      if (document.title !== next) document.title = next
    }
    update()
    if (typeof MutationObserver === 'undefined') return
    const observer = new MutationObserver(update)
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    return () => observer.disconnect()
  }, [pathname])
  return null
}
