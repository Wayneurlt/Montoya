// plugins/motion-directives.ts
// Universal (SSR-safe) motion directives:
//   v-tilt      — 3D tilt toward the pointer + a moving light sheen (--mx/--my vars)
//   v-magnetic  — element is gently pulled toward the pointer while hovered
// Both are no-ops on touch devices and for users who prefer reduced motion,
// so they can be sprinkled freely without hurting mobile.
import { defineNuxtPlugin } from '#app'
import type { Directive } from 'vue'

type Cleanup = () => void
const cleanups = new WeakMap<HTMLElement, Cleanup>()

function canAnimate() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

const tilt: Directive<HTMLElement, number | undefined> = {
  getSSRProps: () => ({}),
  async mounted(el, binding) {
    if (!canAnimate()) return
    const { default: gsap } = await import('gsap')
    const max = binding.value ?? 10
    el.style.transformStyle = 'preserve-3d'
    el.style.willChange = 'transform'
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3.out' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3.out' })
    gsap.set(el, { transformPerspective: 900 })

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width
      const py = (e.clientY - r.top) / r.height
      ry((px - 0.5) * max * 2)
      rx((0.5 - py) * max * 2)
      el.style.setProperty('--mx', `${px * 100}%`)
      el.style.setProperty('--my', `${py * 100}%`)
    }
    const onLeave = () => {
      rx(0)
      ry(0)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    cleanups.set(el, () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(el)
    })
  },
  unmounted(el) {
    cleanups.get(el)?.()
    cleanups.delete(el)
  },
}

const magnetic: Directive<HTMLElement, number | undefined> = {
  getSSRProps: () => ({}),
  async mounted(el, binding) {
    if (!canAnimate()) return
    const { default: gsap } = await import('gsap')
    const strength = binding.value ?? 0.25
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' })
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      xTo((e.clientX - (r.left + r.width / 2)) * strength)
      yTo((e.clientY - (r.top + r.height / 2)) * strength)
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    cleanups.set(el, () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      gsap.killTweensOf(el)
    })
  },
  unmounted(el) {
    cleanups.get(el)?.()
    cleanups.delete(el)
  },
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('tilt', tilt)
  nuxtApp.vueApp.directive('magnetic', magnetic)
})
