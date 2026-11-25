import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

export default function RouteAccessibility() {
  const { pathname, hash } = useLocation()
  // Re-run once the saved session is confirmed, so protected pages get their real title.
  const { checking } = useAuth()
  useEffect(() => {
    const main = document.querySelector('main')
    if (!main) return
    main.id = 'main-content'
    main.tabIndex = -1
    const heading = main.querySelector('h1')
    // innerText keeps the spaces around <br>; textContent is a fallback for environments without layout (tests).
    const headingText = heading ? (heading.innerText ?? heading.textContent ?? '') : ''
    document.title = (headingText.replace(/\s+/g, ' ').trim() || 'Discover') + ' · Books Club in a Box'
    let anchor = hash.slice(1)
    try { anchor = decodeURIComponent(anchor) } catch { /* Malformed fragments must not crash navigation. */ }
    const target = anchor ? document.getElementById(anchor) : null
    if (target) target.scrollIntoView?.({ block: 'start', behavior: 'instant' })
    else window.scrollTo?.({ top: 0, behavior: 'instant' })
    main.focus({ preventScroll: true })
  }, [pathname, hash, checking])
  return null
}
