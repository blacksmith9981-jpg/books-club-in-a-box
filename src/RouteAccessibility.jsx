import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function RouteAccessibility() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const main = document.querySelector('main')
    if (!main) return
    main.id = 'main-content'
    main.tabIndex = -1
    document.title = (main.querySelector('h1')?.innerText.replace(/\s+/g, ' ').trim() || 'Discover') + ' · Books Club in a Box'
    let anchor = hash.slice(1)
    try { anchor = decodeURIComponent(anchor) } catch { /* Malformed fragments must not crash navigation. */ }
    const target = anchor ? document.getElementById(anchor) : null
    if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
    main.focus({ preventScroll: true })
  }, [pathname, hash])
  return null
}
