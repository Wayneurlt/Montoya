import gsap from 'gsap'
import type { TransitionProps } from 'vue'

/**
 * Route transition plumbing. <PageCurtain> registers its cover/reveal
 * animations here on mount; app.vue passes `pageTransition` to <NuxtPage>.
 * Leaving page: curtain sweeps up and covers. Entering page: content is
 * staged slightly lower, the curtain peels away, and the page settles in.
 * Falls back to a plain quick fade for reduced-motion users or if the
 * curtain hasn't mounted yet.
 */
interface CurtainApi {
  cover: () => Promise<void>
  reveal: () => Promise<void>
}

let curtain: CurtainApi | null = null

export function registerCurtain(api: CurtainApi) {
  curtain = api
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const pageTransition: TransitionProps = {
  name: 'curtain',
  mode: 'out-in',
  css: false,
  onLeave(el, done) {
    if (!curtain || prefersReducedMotion()) {
      gsap.to(el, { opacity: 0, duration: 0.15, onComplete: done })
      return
    }
    curtain.cover().then(done)
  },
  onEnter(el, done) {
    const target = el as HTMLElement
    if (!curtain || prefersReducedMotion()) {
      gsap.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.2, onComplete: () => { gsap.set(target, { clearProps: 'opacity' }); done() } })
      return
    }
    window.scrollTo(0, 0)
    gsap.set(target, { y: 40, opacity: 0.4 })
    curtain.reveal()
    gsap.to(target, {
      y: 0,
      opacity: 1,
      duration: 0.7,
      delay: 0.18,
      ease: 'power3.out',
      // Never leave a transform on the page root: it would turn it into the
      // containing block for every position:fixed child (backdrop, sheets).
      onComplete: () => {
        gsap.set(target, { clearProps: 'transform,opacity' })
        done()
      },
    })
  },
}
