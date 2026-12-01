<template>
  <!--
    A physical deck on the table: a stack of card backs with visible
    thickness. Tap to draw. The page's <FlyingCard> lifts the top card off
    (topRect) and later returns it to the bottom of the deck (tuckRect →
    tuckIn), so cards really cycle through the pile.
  -->
  <button
    type="button"
    class="deck"
    :class="[`is-${tone}`, { 'is-disabled': disabled, 'is-dim': dim }]"
    :disabled="disabled"
    :aria-label="`Draw a ${label} card`"
    @click="$emit('draw', $event)"
  >
    <span ref="stackRef" class="deck-stack">
      <!-- Tucked card: slides in under the pile when a card is returned. -->
      <span ref="tuckRef" class="deck-card deck-tuck playing-card" :class="`is-${tone}`" aria-hidden="true">
        <span class="playing-card-pattern" />
      </span>
      <!-- Card edges = deck thickness. -->
      <span
        v-for="n in DEPTH"
        :key="n"
        class="deck-card deck-edge playing-card"
        :class="`is-${tone}`"
        :style="edgeStyle(n)"
        aria-hidden="true"
      />
      <span ref="topRef" class="deck-card deck-top playing-card" :class="`is-${tone}`">
        <span class="playing-card-pattern" />
        <span class="card-index card-index-tl"><Icon :icon="icon" class="w-3.5 h-3.5" />{{ index }}</span>
        <span class="card-index card-index-br"><Icon :icon="icon" class="w-3.5 h-3.5" />{{ index }}</span>
        <span class="playing-card-medallion"><span><Icon :icon="icon" class="w-1/2 h-1/2" /></span></span>
        <span class="deck-label font-display">{{ label }}</span>
      </span>
    </span>
  </button>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { Icon } from '@iconify/vue'
import gsap from 'gsap'

const props = withDefaults(
  defineProps<{
    tone?: 'hot' | 'volt'
    label: string
    /** Corner index mark, e.g. "T". */
    index?: string
    icon?: string
    /** Blocks drawing (no visual change on its own). */
    disabled?: boolean
    /** Visually recede, e.g. while a card from the table is in play. */
    dim?: boolean
  }>(),
  { tone: 'hot', index: '', icon: 'mdi:cards-playing', disabled: false, dim: false }
)
defineEmits<{ (e: 'draw', ev: MouseEvent): void }>()

const DEPTH = 4
// Each lower card peeks out a little further down/right.
const EDGE = { x: 1.6, y: 2.6 }
// Where a returning card arrives, just outside the bottom-right of the pile,
// before it's slid underneath.
const TUCK = { x: 26, y: 34, rotation: 8 }

const stackRef = ref<HTMLElement | null>(null)
const topRef = ref<HTMLElement | null>(null)
const tuckRef = ref<HTMLElement | null>(null)

function edgeStyle(n: number) {
  return {
    // `translate` (not `transform`) so GSAP's y-lift composes with the offset.
    translate: `${n * EDGE.x}px ${n * EDGE.y}px`,
    zIndex: 10 - n,
    filter: `brightness(${1 - n * 0.09})`,
  }
}

function reduced() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Viewport rect of the top card (where a drawn card starts). */
function topRect(): DOMRect | null {
  const r = topRef.value?.getBoundingClientRect()
  return r && r.width > 0 ? r : null
}

/** Where a returning card should land: peeking out from under the pile. */
function tuckTarget() {
  const r = topRect()
  if (!r) return null
  return { left: r.left + TUCK.x, top: r.top + TUCK.y, width: r.width, height: r.height, rotation: TUCK.rotation }
}

let tl: gsap.core.Timeline | null = null

/** A quick "card leaves the top" settle when a card is drawn. */
function drawPulse() {
  if (!stackRef.value || reduced()) return
  gsap.fromTo(stackRef.value, { scale: 0.97 }, { scale: 1, duration: 0.45, ease: 'back.out(3)', clearProps: 'scale' })
}

/**
 * Slide the returned card under the pile: it starts where FlyingCard left it
 * (tuckTarget) and slips beneath the edges to the bottom slot, while the
 * pile lifts slightly to let it in. Always resolves.
 */
function tuckIn(): Promise<void> {
  return new Promise((resolve) => {
    const tuck = tuckRef.value
    const stack = stackRef.value
    if (!tuck || !stack || reduced()) return resolve()
    tl?.progress(1).kill()
    const layers = stack.querySelectorAll('.deck-edge, .deck-top')
    tl = gsap
      .timeline({
        onComplete: () => {
          gsap.set(tuck, { autoAlpha: 0 })
          gsap.set(layers, { clearProps: 'y' })
          tl = null
          resolve()
        },
        onInterrupt: () => resolve(),
      })
      .set(tuck, { autoAlpha: 1, x: TUCK.x, y: TUCK.y, rotation: TUCK.rotation })
      .to(layers, { y: -5, duration: 0.18, ease: 'power2.out', stagger: { each: 0.02, from: 'end' } }, 0)
      .to(tuck, { x: (DEPTH + 1) * EDGE.x, y: (DEPTH + 1) * EDGE.y, rotation: 0, duration: 0.42, ease: 'power3.inOut' }, 0.02)
      .to(layers, { y: 0, duration: 0.35, ease: 'back.out(2.5)', stagger: { each: 0.02, from: 'start' } }, 0.3)
  })
}

defineExpose({
  topRect,
  tuckTarget,
  tuckIn,
  drawPulse,
  back: () => ({ tone: props.tone, icon: props.icon, label: props.label, index: props.index }),
})

onBeforeUnmount(() => {
  tl?.kill()
  tl = null
})
</script>

<style scoped>
.deck {
  position: relative;
  display: block;
  width: 100%;
  padding: 0 calc(1.6px * 4 + 2px) calc(2.6px * 4 + 2px) 0; /* room for the edges */
  background: none;
  border: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.deck {
  transition: opacity 0.35s ease, filter 0.35s ease;
}
.deck.is-disabled {
  cursor: default;
}
.deck.is-dim {
  opacity: 0.55;
  filter: saturate(0.7);
}
.deck-stack {
  position: relative;
  display: block;
  aspect-ratio: 3 / 4;
  container-type: inline-size;
}
/* Small decks (e.g. shrunk while a card is in play on a phone): drop the
   bottom corner mark so it can't collide with the label. */
@container (max-width: 125px) {
  .deck-top .card-index-br {
    display: none;
  }
  .deck-label {
    font-size: 0.85rem;
    bottom: 12%;
  }
}
.deck-card {
  position: absolute !important;
  inset: 0;
  width: 100%;
  height: 100%;
  aspect-ratio: auto;
  border-radius: 18px;
  /* GSAP drives transforms here; keep CSS transitions off them. */
  transition: filter 0.2s ease, box-shadow 0.3s ease;
}
/* Neutralise the shared .playing-card hover lift on the layers; only the
   top card reacts (below). */
.deck .deck-card:hover {
  translate: none;
  rotate: none;
}
.deck-edge {
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.35);
}
.deck-top {
  z-index: 20;
  transition: translate 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease, filter 0.2s ease;
}
.deck:not(.is-disabled):hover .deck-top {
  translate: 0 -6px;
  rotate: -1.5deg;
}
.deck:not(.is-disabled):active .deck-top {
  translate: 0 -2px;
}
.deck-tuck {
  z-index: 0;
  visibility: hidden;
  opacity: 0;
}
.deck-label {
  position: absolute;
  bottom: 14%;
  inset-inline: 0;
  text-align: center;
  font-weight: 800;
  font-size: clamp(0.9rem, 3.6vw, 1.1rem);
  z-index: 1;
}
</style>
