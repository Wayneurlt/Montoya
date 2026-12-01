<template>
  <!--
    A real 3D die (six CSS-3D faces) that is *thrown*: it arcs in from the
    side, spins on two axes while bouncing, and settles on a predetermined
    face. Layers, outermost first:
      stage  — perspective + floor shadow
      body   — GSAP throw motion (x / y / rotationZ): the arc and bounces
      tilt   — static resting tilt so you see three faces, like a real die
      cube   — the spin (rotateX / rotateY), written by us, never by CSS
  -->
  <div
    class="die-stage"
    :class="[`is-${tone}`, `from-${from}`, { 'is-highlight': highlight && !rolling }]"
    :style="{ '--s': size }"
    role="img"
    :aria-label="`${label}: ${faceText[frontIndex] || 'not rolled'}`"
  >
    <div ref="shadowRef" class="die-shadow" aria-hidden="true" />
    <div ref="bodyRef" class="die-body" aria-hidden="true" @click="$emit('tap', $event)">
      <div class="die-tilt">
        <div ref="cubeRef" class="die-cube">
          <!-- Inner cross-section planes: fill the gaps the rounded face
               corners would otherwise leave, so the die reads as solid. -->
          <span class="die-core die-core-x" />
          <span class="die-core die-core-y" />
          <span class="die-core die-core-z" />
          <div
            v-for="(face, i) in FACES"
            :key="face.name"
            class="die-face"
            :class="`face-${face.name}`"
            :style="{ transform: face.transform }"
          >
            <span class="die-face-label">{{ label }}</span>
            <span class="die-face-text" :class="sizeClass(faceText[i])">{{ faceText[i] }}</span>
            <span class="die-face-gem" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import gsap from 'gsap'

const props = withDefaults(
  defineProps<{
    /** Every word this die can show. */
    faces: readonly string[]
    /** The value currently showing (used for the initial/static face). */
    value?: string
    /** Small engraved label on each face, e.g. "Body part". */
    label?: string
    tone?: 'hot' | 'volt'
    /** CSS length for the cube edge. */
    size?: string
    /** Which side the die is thrown in from. */
    from?: 'left' | 'right'
    /** Adds a glow ring (e.g. for "Your Choice"). */
    highlight?: boolean
    /** Play the synthesized landing "clack". */
    sound?: boolean
  }>(),
  {
    value: '',
    label: '',
    tone: 'hot',
    size: 'clamp(92px, 27vw, 132px)',
    from: 'left',
    highlight: false,
    sound: true,
  }
)
defineEmits<{ (e: 'tap', ev: MouseEvent): void }>()

/* -------------------------------------------------------------- geometry */
// Face transforms place each face on the cube; `land` is the cube rotation
// [rotateX, rotateY] that brings that face to the front. The cube transform
// is always written as `rotateX(rx) rotateY(ry)` and we only ever land with
// one of them non-zero (mod 360), so every face lands upright.
const FACES = [
  { name: 'front', transform: 'rotateY(0deg) translateZ(var(--h))', land: [0, 0] },
  { name: 'back', transform: 'rotateY(180deg) translateZ(var(--h))', land: [0, 180] },
  { name: 'right', transform: 'rotateY(90deg) translateZ(var(--h))', land: [0, -90] },
  { name: 'left', transform: 'rotateY(-90deg) translateZ(var(--h))', land: [0, 90] },
  { name: 'top', transform: 'rotateX(90deg) translateZ(var(--h))', land: [-90, 0] },
  { name: 'bottom', transform: 'rotateX(-90deg) translateZ(var(--h))', land: [90, 0] },
] as const

const shadowRef = ref<HTMLElement | null>(null)
const bodyRef = ref<HTMLElement | null>(null)
const cubeRef = ref<HTMLElement | null>(null)

const faceText = ref<string[]>(Array(6).fill(''))
const frontIndex = ref(0)
const rolling = ref(false)

// Cube rotation state (degrees). Tweened by GSAP, written by applyRotation().
const rot = { x: 0, y: 0 }

function applyRotation() {
  if (cubeRef.value) cubeRef.value.style.transform = `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`
}

/* --------------------------------------------------------------- helpers */
function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** `count` filler words, avoiding `exclude`, repeating only if the pool is tiny. */
function fillers(count: number, exclude: string[]) {
  const pool = props.faces.filter((f) => !exclude.includes(f))
  const source = pool.length ? pool : [...props.faces]
  const out: string[] = []
  while (out.length < count && source.length) out.push(...shuffle(source))
  return out.slice(0, count)
}

function sizeClass(text = '') {
  if (text.length > 14) return 'is-xlong'
  if (text.length > 8) return 'is-long'
  return ''
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Normalise to the equivalent angle in [0, 360) — invisible, keeps numbers small. */
function norm(deg: number) {
  return ((deg % 360) + 360) % 360
}

/** Smallest angle ≥ `min` that is ≡ `target` (mod 360). */
function nextAngle(target: number, min: number) {
  let a = target + 360 * Math.ceil((min - target) / 360)
  if (a < min) a += 360
  return a
}

/* ----------------------------------------------------------------- sound */
let audioCtx: AudioContext | null = null
function clack(intensity = 1) {
  if (!props.sound || typeof window === 'undefined') return
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext
    if (!Ctx) return
    audioCtx ??= new Ctx()
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
    const ctx = audioCtx
    const len = Math.floor(ctx.sampleRate * 0.05)
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6)
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1800 + Math.random() * 900
    filter.Q.value = 2.5
    const gain = ctx.createGain()
    gain.gain.value = 0.32 * intensity
    src.connect(filter).connect(gain).connect(ctx.destination)
    src.start()
  } catch {
    /* audio is a nice-to-have */
  }
}
function buzz(ms: number) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* unsupported */
  }
}

/* ------------------------------------------------------------------ roll */
let tl: gsap.core.Timeline | null = null
let settle: (() => void) | null = null

function finishPending() {
  const done = settle
  settle = null
  done?.()
}

function updateShadow() {
  if (!bodyRef.value || !shadowRef.value) return
  const y = Number(gsap.getProperty(bodyRef.value, 'y')) || 0 // ≤ 0 when airborne
  const lift = Math.min(1, Math.max(0, -y / 140))
  gsap.set(shadowRef.value, { scale: 1 - lift * 0.55, opacity: 0.6 - lift * 0.45 })
}

/**
 * Throw the die so it lands showing `value`. Resolves when it has settled
 * (or immediately-ish if interrupted / unmounted / reduced motion).
 */
function roll(value: string, opts: { delay?: number } = {}): Promise<void> {
  // Interrupt any roll in flight cleanly: jump it to its end and resolve it.
  if (tl) {
    tl.progress(1)
    tl.kill()
    tl = null
  }
  finishPending()

  const result = value || '?'
  const current = frontIndex.value
  // Land on any face except the one showing now, so its text never swaps in view.
  const landing = shuffle([0, 1, 2, 3, 4, 5].filter((i) => i !== current))[0]

  const texts = [...faceText.value]
  const extra = fillers(4, [result, texts[current]])
  let k = 0
  for (let i = 0; i < 6; i++) {
    if (i === current) continue
    texts[i] = i === landing ? result : extra[k++] ?? result
  }
  faceText.value = texts

  const [lx, ly] = FACES[landing].land
  const body = bodyRef.value
  const cube = cubeRef.value

  return new Promise<void>((resolve) => {
    settle = () => {
      rolling.value = false
      resolve()
    }

    if (!body || !cube || prefersReducedMotion()) {
      rot.x = lx
      rot.y = ly
      applyRotation()
      frontIndex.value = landing
      if (cube) gsap.fromTo(cube, { opacity: 0.4 }, { opacity: 1, duration: 0.25, clearProps: 'opacity' })
      finishPending()
      return
    }

    rolling.value = true
    const dir = props.from === 'left' ? -1 : 1
    // At least ~1.5–2.5 extra turns on each axis; rx and ry spin opposite ways
    // at different rates, which is what makes it read as a tumble, not a spin.
    const targetX = nextAngle(lx, rot.x + 540 + Math.random() * 360)
    const targetY = -nextAngle(-ly, -rot.y + 450 + Math.random() * 360)

    tl = gsap.timeline({
      delay: opts.delay ?? 0,
      onUpdate: updateShadow,
      onComplete: () => {
        rot.x = norm(rot.x)
        rot.y = norm(rot.y)
        applyRotation()
        frontIndex.value = landing
        gsap.set(body, { clearProps: 'transform' })
        updateShadow()
        tl = null
        finishPending()
      },
      onInterrupt: finishPending,
    })

    // 1) The throw: from the side, in the air, rising slightly first.
    tl.set(body, { x: dir * 90, y: -70, rotation: dir * -25, scale: 0.92 })
      .to(body, { y: -125, duration: 0.18, ease: 'power2.out' }, 0)
      // 2) Travel to rest, decelerating like it is skidding on felt.
      .to(body, { x: 0, duration: 1.35, ease: 'power3.out' }, 0)
      .to(body, { scale: 1, duration: 0.5, ease: 'power2.out' }, 0)
      // 3) Bounces with decaying height.
      .to(body, { y: 0, duration: 0.3, ease: 'power2.in' }, 0.18)
      .call(() => { clack(1); buzz(14) }, undefined, 0.48)
      .to(body, { y: -42, duration: 0.17, ease: 'power2.out' }, 0.48)
      .to(body, { y: 0, duration: 0.17, ease: 'power2.in' }, 0.65)
      .call(() => clack(0.55), undefined, 0.82)
      .to(body, { y: -13, duration: 0.1, ease: 'power2.out' }, 0.82)
      .to(body, { y: 0, duration: 0.1, ease: 'power2.in' }, 0.92)
      .call(() => { clack(0.3); buzz(8) }, undefined, 1.02)
      // 4) Spin: fast in the air, scrubbing to a stop on the landing face.
      .to(rot, { x: targetX, y: targetY, duration: 1.3, ease: 'power3.out', onUpdate: applyRotation }, 0)
      // 5) Yaw straightens out with a little wobble as it settles.
      // Ends with the spin (~1.3s) so the reveal follows the landing at once.
      .to(body, { rotation: 0, duration: 0.8, ease: 'elastic.out(1, 0.55)' }, 0.5)
  })
}

defineExpose({ roll, isRolling: () => rolling.value })

/* ----------------------------------------------------------- static value */
function showStatic(value: string) {
  const texts = [...faceText.value]
  texts[frontIndex.value] = value || '?'
  faceText.value = texts
}

// External value changes when not rolling (e.g. state restored, reset to '').
watch(
  () => props.value,
  (v) => {
    if (!rolling.value) showStatic(v)
  }
)

onMounted(() => {
  const front = props.value || '?'
  faceText.value = [front, ...fillers(5, [front])]
  frontIndex.value = 0
  rot.x = 0
  rot.y = 0
  applyRotation()
  updateShadow()
})

onBeforeUnmount(() => {
  tl?.kill()
  tl = null
  finishPending()
  audioCtx?.close().catch(() => {})
  audioCtx = null
})
</script>

<style scoped>
.die-stage {
  --h: calc(var(--s) / 2);
  position: relative;
  width: var(--s);
  height: calc(var(--s) * 1.18);
  perspective: calc(var(--s) * 7);
  perspective-origin: 50% 20%;
  flex-shrink: 0;
  -webkit-tap-highlight-color: transparent;
}

/* ----- palette ----- */
.is-hot {
  --die-hi: #ff9cbf;
  --die-mid: #ff2d6f;
  --die-lo: #a3104a;
  --die-core: #c4155a;
  --die-ink: #fff;
  --die-engrave-light: rgba(255, 255, 255, 0.28);
  --die-engrave-dark: rgba(70, 0, 25, 0.55);
  --die-glow: rgba(255, 45, 111, 0.55);
}
.is-volt {
  --die-hi: #fff6dc;
  --die-mid: #ffc258;
  --die-lo: #c9741f;
  --die-core: #e39a3a;
  --die-ink: #2a1606;
  --die-engrave-light: rgba(255, 255, 255, 0.55);
  --die-engrave-dark: rgba(90, 45, 5, 0.35);
  --die-glow: rgba(255, 181, 71, 0.5);
}

/* ----- floor shadow ----- */
.die-shadow {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 0;
  height: calc(var(--s) * 0.2);
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0) 70%);
  filter: blur(4px);
  opacity: 0.6;
  will-change: transform, opacity;
}

/* ----- layers ----- */
.die-body {
  position: absolute;
  left: 0;
  bottom: calc(var(--s) * 0.1);
  width: var(--s);
  height: var(--s);
  transform-style: preserve-3d;
  cursor: pointer;
  will-change: transform;
}
.die-tilt {
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  /* Resting view from slightly above and to the side: front + top + a side
     are all visible, which is what sells "this is a cube". */
  transform: rotateX(-16deg) rotateY(20deg);
  transition: translate 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
/* The die thrown from the right is mirrored, so a pair angles toward each
   other instead of both leaning the same way. */
.from-right .die-tilt {
  transform: rotateX(-16deg) rotateY(-20deg);
}
.die-body:hover .die-tilt {
  translate: 0 -4px;
}
.die-cube {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  will-change: transform;
}

/* ----- faces ----- */
.die-face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(var(--s) * 0.035);
  padding: calc(var(--s) * 0.1);
  border-radius: calc(var(--s) * 0.2);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  color: var(--die-ink);
  text-align: center;
  background:
    radial-gradient(130% 110% at 28% 20%, var(--die-hi) 0%, var(--die-mid) 48%, var(--die-lo) 100%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.22),
    inset 0 calc(var(--s) * 0.03) calc(var(--s) * 0.05) rgba(255, 255, 255, 0.35),
    inset 0 calc(var(--s) * -0.05) calc(var(--s) * 0.1) rgba(0, 0, 0, 0.28),
    inset 0 0 calc(var(--s) * 0.12) rgba(0, 0, 0, 0.18);
}
/* Fixed per-face lighting: light comes from above-left. */
.die-face::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
.face-top::after {
  background: rgba(255, 255, 255, 0.16);
}
.face-right::after,
.face-back::after {
  background: rgba(0, 0, 0, 0.18);
}
.face-bottom::after {
  background: rgba(0, 0, 0, 0.32);
}
.face-left::after {
  background: rgba(0, 0, 0, 0.08);
}

/* Engraved text: light lip below, dark shadow above = cut into the resin. */
.die-face-label {
  font-family: var(--font-display);
  font-size: calc(var(--s) * 0.07);
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.6;
  text-shadow: 0 1px 0 var(--die-engrave-light), 0 -1px 0 var(--die-engrave-dark);
}
.die-face-text {
  font-family: var(--font-display);
  font-size: calc(var(--s) * 0.165);
  font-weight: 800;
  line-height: 1.02;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
  text-shadow: 0 1px 0 var(--die-engrave-light), 0 -1px 0 var(--die-engrave-dark);
}
.die-face-text.is-long {
  font-size: calc(var(--s) * 0.13);
}
.die-face-text.is-xlong {
  font-size: calc(var(--s) * 0.112);
}
.die-face-gem {
  width: calc(var(--s) * 0.065);
  height: calc(var(--s) * 0.065);
  border-radius: 999px;
  background: currentColor;
  opacity: 0.35;
  box-shadow: inset 0 1px 1px rgba(0, 0, 0, 0.4), 0 1px 0 var(--die-engrave-light);
}

/* ----- solid core ----- */
.die-core {
  position: absolute;
  inset: calc(var(--s) * 0.02);
  background: var(--die-core);
  backface-visibility: visible;
}
.die-core-x {
  transform: rotateX(90deg);
}
.die-core-y {
  transform: rotateY(90deg);
}

/* ----- highlight ("Your Choice") ----- */
.die-stage.is-highlight .die-shadow {
  background: radial-gradient(ellipse at center, var(--die-glow), rgba(0, 0, 0, 0) 70%);
  filter: blur(6px);
}
.die-stage.is-highlight .die-face {
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, 0.7),
    inset 0 calc(var(--s) * 0.03) calc(var(--s) * 0.05) rgba(255, 255, 255, 0.35),
    inset 0 calc(var(--s) * -0.05) calc(var(--s) * 0.1) rgba(0, 0, 0, 0.28);
}
</style>
