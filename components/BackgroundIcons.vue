<template>
  <!-- Ambient "aurora" backdrop shared by every screen: slow-drifting colour
       fields, a masked dot grid, a few floating card suits and film grain.
       Fixed to the viewport so it never scrolls away, and purely decorative. -->
  <div ref="rootRef" class="aurora" aria-hidden="true">
    <div ref="fieldRef" class="aurora-field">
      <div
        v-for="blob in blobs"
        :key="blob.id"
        :ref="(el) => setBlobRef(el, blob.id)"
        class="aurora-blob"
        :style="blob.style"
      />
    </div>
    <div class="aurora-grid" />
    <div ref="spotRef" class="aurora-spot" />
    <ClientOnly>
      <span
        v-for="g in glyphs"
        :key="g.id"
        :ref="(el) => setGlyphRef(el, g.id)"
        class="aurora-glyph"
        :style="g.style"
      >{{ g.char }}</span>
    </ClientOnly>
    <div class="aurora-grain" />
    <div class="aurora-vignette" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import gsap from 'gsap'

const rootRef = ref<HTMLElement | null>(null)
const fieldRef = ref<HTMLElement | null>(null)
const spotRef = ref<HTMLElement | null>(null)

const blobs = [
  { id: 0, style: { top: '-18%', left: '-12%', width: '62vmax', height: '62vmax', background: 'radial-gradient(circle at center, rgba(255,45,111,0.30), rgba(255,45,111,0) 62%)' } },
  { id: 1, style: { top: '35%', left: '55%', width: '58vmax', height: '58vmax', background: 'radial-gradient(circle at center, rgba(139,92,246,0.28), rgba(139,92,246,0) 62%)' } },
  { id: 2, style: { top: '70%', left: '-10%', width: '50vmax', height: '50vmax', background: 'radial-gradient(circle at center, rgba(255,181,71,0.16), rgba(255,181,71,0) 62%)' } },
  { id: 3, style: { top: '-10%', left: '70%', width: '40vmax', height: '40vmax', background: 'radial-gradient(circle at center, rgba(255,45,111,0.18), rgba(255,45,111,0) 62%)' } },
]

// Deterministic pseudo-random so the layout is stable between renders.
const rand = (seed: number) => {
  const x = Math.sin(seed * 999) * 10000
  return x - Math.floor(x)
}
const suits = ['♠', '♥', '♦', '♣', '✦', '♥', '♠', '✦', '♦', '♣']
const glyphs = suits.map((char, i) => ({
  id: i,
  char,
  style: {
    left: `${5 + rand(i + 1) * 90}%`,
    top: `${8 + rand(i + 11) * 84}%`,
    fontSize: `${14 + rand(i + 21) * 26}px`,
    color: i % 3 === 0 ? 'rgba(255,181,71,0.16)' : i % 3 === 1 ? 'rgba(255,45,111,0.16)' : 'rgba(196,181,253,0.14)',
  },
}))

const blobEls = new Map<number, Element>()
const glyphEls = new Map<number, Element>()
const setBlobRef = (el: any, id: number) => (el ? blobEls.set(id, el) : blobEls.delete(id))
const setGlyphRef = (el: any, id: number) => (el ? glyphEls.set(id, el) : glyphEls.delete(id))

let ctx: gsap.Context | null = null
let onPointer: ((e: PointerEvent) => void) | null = null

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  ctx = gsap.context(() => {
    // Each colour field wanders on its own long, eased loop.
    blobEls.forEach((el, id) => {
      gsap.to(el, {
        xPercent: gsap.utils.random(-18, 18),
        yPercent: gsap.utils.random(-14, 14),
        scale: gsap.utils.random(0.85, 1.2),
        duration: gsap.utils.random(14, 22),
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: id * -3,
      })
    })
    // Suits float and spin very slowly.
    glyphEls.forEach((el, id) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 2, delay: 0.3 + id * 0.12, ease: 'power2.out' }
      )
      gsap.to(el, {
        y: gsap.utils.random(-60, -25),
        x: gsap.utils.random(-20, 20),
        rotation: gsap.utils.random(-40, 40),
        duration: gsap.utils.random(9, 16),
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })
    })
  }, rootRef.value!)

  // Subtle pointer parallax on desktop.
  if (window.matchMedia('(pointer: fine)').matches && fieldRef.value) {
    const xTo = gsap.quickTo(fieldRef.value, 'x', { duration: 1.6, ease: 'power3.out' })
    const yTo = gsap.quickTo(fieldRef.value, 'y', { duration: 1.6, ease: 'power3.out' })
    // A soft spotlight that trails the cursor, lighting the backdrop behind the glass.
    const spot = spotRef.value
    const sx = spot ? gsap.quickTo(spot, 'x', { duration: 0.8, ease: 'power3.out' }) : null
    const sy = spot ? gsap.quickTo(spot, 'y', { duration: 0.8, ease: 'power3.out' }) : null
    if (spot) gsap.to(spot, { opacity: 1, duration: 1.2, delay: 0.4 })
    onPointer = (e: PointerEvent) => {
      xTo((e.clientX / window.innerWidth - 0.5) * -40)
      yTo((e.clientY / window.innerHeight - 0.5) * -40)
      sx?.(e.clientX)
      sy?.(e.clientY)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
  }
})

onBeforeUnmount(() => {
  ctx?.revert()
  if (onPointer) window.removeEventListener('pointermove', onPointer)
})
</script>

<style scoped>
.aurora {
  position: fixed;
  inset: 0;
  /* -1 inside the page root's isolated stacking context (.bg-nightlife sets
     isolation), so it always sits behind content, positioned or not. */
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
  background: #07060c;
}
.aurora-field {
  position: absolute;
  inset: -10%;
}
.aurora-blob {
  position: absolute;
  border-radius: 999px;
  will-change: transform;
}
.aurora-grid {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.09) 1px, transparent 1px);
  background-size: 28px 28px;
  -webkit-mask-image: radial-gradient(ellipse 70% 55% at 50% 30%, #000 10%, transparent 75%);
  mask-image: radial-gradient(ellipse 70% 55% at 50% 30%, #000 10%, transparent 75%);
  opacity: 0.55;
}
.aurora-spot {
  position: absolute;
  top: -260px;
  left: -260px;
  width: 520px;
  height: 520px;
  border-radius: 999px;
  background: radial-gradient(circle, rgba(255, 90, 140, 0.16), rgba(139, 92, 246, 0.06) 40%, transparent 65%);
  opacity: 0;
  will-change: transform;
}
.aurora-glyph {
  position: absolute;
  font-family: Georgia, serif;
  line-height: 1;
  will-change: transform;
  user-select: none;
}
.aurora-grain {
  position: absolute;
  inset: 0;
  opacity: 0.07;
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.aurora-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 120% 90% at 50% 40%, transparent 50%, rgba(0, 0, 0, 0.55) 100%);
}
</style>
