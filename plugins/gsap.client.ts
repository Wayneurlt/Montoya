// plugins/gsap.client.ts
// Registers GSAP plugins and boots AOS (scroll-reveal) for the whole app.
import { defineNuxtPlugin } from '#app'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'
import AOS from 'aos'

export default defineNuxtPlugin((nuxtApp) => {
  gsap.registerPlugin(ScrollTrigger)
  gsap.defaults({ ease: 'power3.out' })

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Init only after hydration: AOS adds classes (aos-init/aos-animate) to
  // the DOM, and doing that to server-rendered markup before Vue hydrates
  // causes hydration class mismatches.
  let aosReady = false
  nuxtApp.hook('app:mounted', () => {
    aosReady = true
    AOS.init({
      duration: 750,
      easing: 'ease-out-cubic',
      once: true,
      offset: 24,
      anchorPlacement: 'top-bottom',
      disable: reduceMotion,
    })
  })

  // New page = new DOM; let AOS and ScrollTrigger re-measure once it settles.
  nuxtApp.hook('page:finish', () => {
    requestAnimationFrame(() => {
      if (aosReady) AOS.refreshHard()
      ScrollTrigger.refresh()
    })
  })
})
