<template>
  <!--
    The card in flight between a <CardDeck> and the table. It is teleported
    to <body> and positioned in viewport coordinates, so no ancestor can clip
    it. Its back mirrors the deck; its front is a live clone of the page's
    real card-face element, so what flies is pixel-identical to what lands.
  -->
  <Teleport to="body">
    <div ref="rootRef" class="fly" aria-hidden="true">
      <div ref="innerRef" class="fly-inner">
        <div class="fly-face fly-back playing-card" :class="`is-${back.tone}`">
          <span class="playing-card-pattern" />
          <span class="card-index card-index-tl"><Icon :icon="back.icon" class="w-3.5 h-3.5" />{{ back.index }}</span>
          <span class="card-index card-index-br"><Icon :icon="back.icon" class="w-3.5 h-3.5" />{{ back.index }}</span>
          <span class="playing-card-medallion"><span><Icon :icon="back.icon" class="w-1/2 h-1/2" /></span></span>
        </div>
        <div ref="frontRef" class="fly-face fly-front" />
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick, onBeforeUnmount } from 'vue'
import { Icon } from '@iconify/vue'
import gsap from 'gsap'

interface DeckApi {
  topRect: () => DOMRect | null
  tuckTarget: () => { left: number; top: number; width: number; height: number; rotation: number } | null
  tuckIn: () => Promise<void>
  drawPulse: () => void
  back: () => { tone: 'hot' | 'volt'; icon: string; label: string; index: string }
}

const rootRef = ref<HTMLElement | null>(null)
const innerRef = ref<HTMLElement | null>(null)
const frontRef = ref<HTMLElement | null>(null)
const back = reactive({ tone: 'hot' as 'hot' | 'volt', icon: 'mdi:cards-playing', label: '', index: '' })

let tl: gsap.core.Timeline | null = null
let pending: (() => void) | null = null

function reduced() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Finish any flight in progress (jump to its end) and settle its promise. */
function finishCurrent() {
  if (tl) {
    tl.progress(1)
    tl.kill()
    tl = null
  }
  const done = pending
  pending = null
  done?.()
}

function hide() {
  if (rootRef.value) gsap.set(rootRef.value, { autoAlpha: 0 })
  if (frontRef.value) frontRef.value.replaceChildren()
}

/** Put a static copy of the page's card face on the flyer's front. */
function mountFace(faceEl: HTMLElement) {
  const front = frontRef.value
  if (!front) return null
  const src = (faceEl.firstElementChild as HTMLElement | null) ?? faceEl
  const clone = src.cloneNode(true) as HTMLElement
  clone.removeAttribute('id')
  clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'))
  clone.style.cssText += ';width:100%;height:100%;min-height:0;margin:0;visibility:visible;opacity:1;transform:none;'
  front.replaceChildren(clone)
  return clone
}

function rectOf(el: Element | null | undefined) {
  const r = el?.getBoundingClientRect()
  return r && r.width > 0 && r.height > 0 ? r : null
}

/** Smoothly scroll so `el` sits within the viewport above the sticky action bar. */
async function ensureInView(el: HTMLElement, bottomPad = 170, topPad = 72) {
  const r = el.getBoundingClientRect()
  const vh = window.innerHeight
  let delta = 0
  if (r.bottom > vh - bottomPad) delta = r.bottom - (vh - bottomPad)
  if (r.top - delta < topPad) delta = r.top - topPad
  if (Math.abs(delta) < 6) return
  window.scrollBy({ top: delta, behavior: reduced() ? 'auto' : 'smooth' })
  // Wait until scrolling settles (or give up after 700ms).
  await new Promise<void>((resolve) => {
    let last = window.scrollY
    let still = 0
    const t0 = performance.now()
    const tick = () => {
      const y = window.scrollY
      still = Math.abs(y - last) < 0.5 ? still + 1 : 0
      last = y
      if (still >= 4 || performance.now() - t0 > 700) resolve()
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}

/**
 * Draw: lift the top card off `deck`, fly it to `faceEl` (the page's real,
 * still-hidden card face) while flipping face-up. Resolves on landing.
 */
async function reveal(opts: {
  deck: DeckApi | null | undefined
  faceEl: HTMLElement | null | undefined
  /** Show the real card. Runs before the flyer hides, so there's no blank frame. */
  onLand?: () => void
}): Promise<void> {
  finishCurrent()
  const { deck, faceEl, onLand } = opts
  if (!deck || !faceEl || !rootRef.value || !innerRef.value || reduced()) {
    onLand?.()
    return
  }

  await ensureInView(faceEl)
  const from = deck.topRect()
  const to = rectOf(faceEl)
  if (!from || !to) {
    onLand?.()
    return
  }

  Object.assign(back, deck.back())
  const clone = mountFace(faceEl)
  const root = rootRef.value
  const inner = innerRef.value
  deck.drawPulse()

  // Live endpoints: re-measured every frame, so a scroll or layout shift
  // mid-flight can't make the card land in the wrong place.
  const motion = travel(root, () => deck.topRect() ?? from, () => rectOf(faceEl) ?? to)

  return new Promise<void>((resolve) => {
    pending = () => {
      onLand?.()
      // Hide only after Vue has painted the real card underneath.
      nextTick(() => requestAnimationFrame(() => { if (!tl) hide() }))
      resolve()
    }
    tl = gsap
      .timeline({
        onUpdate: motion.apply,
        onComplete: () => {
          tl = null
          finishCurrent()
        },
        onInterrupt: () => finishCurrent(),
      })
      .set(root, { autoAlpha: 1 })
      .set(inner, { rotationY: 0 })
      .set(clone, { opacity: 0 })
      // Lift off the deck with a little tilt, like a thumb sliding it off…
      .to(motion.s, { lift: 22, rotation: -5, scale: 1.06, duration: 0.2, ease: 'power2.out' }, 0)
      // …travel + grow into the table slot while turning over.
      .to(motion.s, { t: 1, duration: 0.66, ease: 'power3.inOut' }, 0.14)
      .to(motion.s, { lift: 0, rotation: 0, scale: 1, duration: 0.5, ease: 'power2.inOut' }, 0.3)
      .to(inner, { rotationY: 180, duration: 0.62, ease: 'power2.inOut' }, 0.16)
      .to(clone, { opacity: 1, duration: 0.18, ease: 'power1.out' }, 0.62)
  })
}

/**
 * Return: pick the card up from `faceEl`, turn it face-down, carry it back
 * to `deck` and slide it under the pile. `onLift` runs once the flyer has
 * covered the real card, so the page can hide it (keep it in the layout
 * until this resolves, so nothing shifts while the card is in the air).
 */
async function returnTo(opts: {
  deck: DeckApi | null | undefined
  faceEl: HTMLElement | null | undefined
  onLift?: () => void
}): Promise<void> {
  finishCurrent()
  const { deck, faceEl, onLift } = opts
  const from = rectOf(faceEl)
  const to = deck?.tuckTarget()
  if (!deck || !faceEl || !from || !to || !rootRef.value || !innerRef.value || reduced()) {
    onLift?.()
    return
  }

  Object.assign(back, deck.back())
  const clone = mountFace(faceEl)
  const root = rootRef.value
  const inner = innerRef.value
  const motion = travel(root, () => rectOf(faceEl) ?? from, () => deck.tuckTarget() ?? to)

  await new Promise<void>((resolve) => {
    let lifted = false
    const lift = () => {
      if (lifted) return
      lifted = true
      onLift?.()
    }
    pending = () => {
      lift()
      hide()
      resolve()
    }
    tl = gsap
      .timeline({
        onUpdate: motion.apply,
        onComplete: () => {
          tl = null
          finishCurrent()
        },
        onInterrupt: () => finishCurrent(),
      })
      .set(root, { autoAlpha: 1 })
      .set(inner, { rotationY: 180 })
      .set(clone, { opacity: 1 })
      .call(lift)
      // Pick it up…
      .to(motion.s, { lift: 14, scale: 1.03, duration: 0.16, ease: 'power2.out' }, 0)
      // …turn it face-down…
      .to(clone, { opacity: 0, duration: 0.14 }, 0.16)
      .to(inner, { rotationY: 360, duration: 0.5, ease: 'power2.inOut' }, 0.1)
      // …and carry it back to just under the deck, angled like a tossed card.
      .to(motion.s, { t: 1, duration: 0.6, ease: 'power3.inOut' }, 0.14)
      .to(motion.s, { lift: 0, scale: 1, rotation: to.rotation, duration: 0.5, ease: 'power2.inOut' }, 0.24)
  })

  // Hand-off: the deck's own tuck card continues from the exact same spot.
  await deck.tuckIn()
}

/**
 * Motion model for a flight: GSAP tweens `s` (progress t, lift, rotation,
 * scale); apply() maps it onto live start/end rects every frame.
 */
function travel(
  root: HTMLElement,
  getFrom: () => { left: number; top: number; width: number; height: number },
  getTo: () => { left: number; top: number; width: number; height: number }
) {
  const s = { t: 0, lift: 0, rotation: 0, scale: 1 }
  const lerp = (a: number, b: number) => a + (b - a) * s.t
  const apply = () => {
    const a = getFrom()
    const b = getTo()
    gsap.set(root, {
      x: lerp(a.left, b.left),
      y: lerp(a.top, b.top) - s.lift,
      width: lerp(a.width, b.width),
      height: lerp(a.height, b.height),
      rotation: s.rotation,
      scale: s.scale,
    })
  }
  apply()
  return { s, apply }
}
defineExpose({ reveal, returnTo, finish: finishCurrent })

onBeforeUnmount(() => {
  finishCurrent()
})
</script>

<style scoped>
.fly {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 60; /* above page content & sticky bars, below sheets/toasts */
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  perspective: 1400px;
  will-change: transform, width, height;
}
.fly-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
}
.fly-face {
  position: absolute !important;
  inset: 0;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  border-radius: 18px;
  overflow: hidden;
}
.fly-back {
  aspect-ratio: auto;
  transition: none;
  box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.7);
}
.fly-front {
  transform: rotateY(180deg);
  border-radius: 26px;
  box-shadow: 0 30px 70px -24px rgba(0, 0, 0, 0.75);
}
</style>
