import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'

// Animations finish instantly in tests, so assertions don't wait for page turns or reveals.
MotionGlobalConfig.skipAnimations = true

// jsdom lacks a few browser APIs that the animation library and media queries use.
if (!window.matchMedia) {
  window.matchMedia = query => ({ matches: false, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })
}
class NoopObserver {
  constructor(callback) { this.callback = callback }
  observe(target) { this.callback?.([{ isIntersecting: true, intersectionRatio: 1, target }], this) }
  unobserve() {}
  disconnect() {}
  takeRecords() { return [] }
}
window.IntersectionObserver ??= NoopObserver
window.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
})
