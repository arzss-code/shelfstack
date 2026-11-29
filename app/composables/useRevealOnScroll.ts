import { onBeforeUnmount, onMounted, type Ref } from 'vue'

/**
 * Progressive scroll reveal on client mount for elements strictly below the initial fold.
 * SSR, reduced-motion, and above-the-fold elements remain untouched at opacity 1.
 */
export function useRevealOnScroll(
  containerRef: Ref<HTMLElement | null>,
  itemSelector = '[data-reveal]',
) {
  let observer: IntersectionObserver | null = null
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null
  let scrollHandler: (() => void) | null = null

  const revealElement = (el: HTMLElement) => {
    if (el.getAttribute('data-reveal-state') === 'visible') return
    el.setAttribute('data-reveal-state', 'visible')
    observer?.unobserve(el)
  }

  const cleanup = () => {
    if (observer) {
      observer.disconnect()
      observer = null
    }
    if (fallbackTimer) {
      clearTimeout(fallbackTimer)
      fallbackTimer = null
    }
    if (scrollHandler && typeof window !== 'undefined') {
      window.removeEventListener('scroll', scrollHandler)
      scrollHandler = null
    }
  }

  onMounted(() => {
    if (typeof window === 'undefined' || !containerRef.value) return

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') return

    const targets = Array.from(containerRef.value.querySelectorAll<HTMLElement>(itemSelector))
    if (targets.length === 0 && containerRef.value.matches(itemSelector)) {
      targets.push(containerRef.value)
    }
    if (targets.length === 0) return

    const pendingTargets: HTMLElement[] = []
    const foldThreshold = window.innerHeight * 0.92

    targets.forEach((el, idx) => {
      el.style.setProperty('--reveal-idx', String(idx))
      if (el.getBoundingClientRect().top > foldThreshold) {
        el.setAttribute('data-reveal-state', 'pending')
        pendingTargets.push(el)
      }
    })

    if (pendingTargets.length === 0) return

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          revealElement(entry.target as HTMLElement)
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -24px 0px' },
    )

    pendingTargets.forEach((el) => observer?.observe(el))

    scrollHandler = () => {
      const triggerY = window.innerHeight * 0.96
      for (const el of pendingTargets) {
        if (el.getAttribute('data-reveal-state') !== 'pending') continue
        if (el.getBoundingClientRect().top <= triggerY) {
          revealElement(el)
        }
      }
    }
    window.addEventListener('scroll', scrollHandler, { passive: true })

    fallbackTimer = setTimeout(() => {
      pendingTargets.forEach(revealElement)
      cleanup()
    }, 1200)
  })

  onBeforeUnmount(cleanup)
}
