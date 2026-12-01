<template>
  <!-- Full-screen wipe used between routes (driven by usePageCurtain from
       app.vue's <NuxtPage :transition>). Two stacked panels sweep up, the
       wordmark flashes, then both peel away to reveal the next page. -->
  <div ref="rootRef" class="curtain" aria-hidden="true">
    <div ref="panelARef" class="curtain-panel curtain-panel-a" />
    <div ref="panelBRef" class="curtain-panel curtain-panel-b">
      <div ref="markRef" class="curtain-mark">
        <span class="curtain-suit">♠</span>
        <span class="font-brand curtain-word">Mont<span class="text-gradient">o</span>ya</span>
        <span class="curtain-suit">♥</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import gsap from 'gsap'
import { registerCurtain } from '~/composables/usePageCurtain'

const rootRef = ref<HTMLElement | null>(null)
const panelARef = ref<HTMLElement | null>(null)
const panelBRef = ref<HTMLElement | null>(null)
const markRef = ref<HTMLElement | null>(null)

onMounted(() => {
  const root = rootRef.value!
  const a = panelARef.value!
  const b = panelBRef.value!
  const mark = markRef.value!
  gsap.set([a, b], { yPercent: 100 })

  registerCurtain({
    cover: () =>
      new Promise<void>((resolve) => {
        gsap.killTweensOf([a, b, mark])
        gsap.set(root, { visibility: 'visible' })
        gsap
          .timeline({ onComplete: resolve })
          .set([a, b], { yPercent: 100, borderRadius: '50% 50% 0 0 / 12% 12% 0 0' })
          .set(mark, { opacity: 0, y: 20, scale: 0.94 })
          .to(a, { yPercent: 0, borderRadius: '0% 0% 0 0 / 0% 0% 0 0', duration: 0.42, ease: 'power4.inOut' })
          .to(b, { yPercent: 0, borderRadius: '0% 0% 0 0 / 0% 0% 0 0', duration: 0.42, ease: 'power4.inOut' }, 0.07)
          .to(mark, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: 'power3.out' }, 0.28)
      }),
    reveal: () =>
      new Promise<void>((resolve) => {
        gsap
          .timeline({
            onComplete: () => {
              gsap.set(root, { visibility: 'hidden' })
              resolve()
            },
          })
          .to(mark, { opacity: 0, y: -16, duration: 0.2, ease: 'power2.in' }, 0.05)
          .to(b, { yPercent: -100, borderRadius: '0 0 50% 50% / 0 0 12% 12%', duration: 0.5, ease: 'power4.inOut' }, 0.1)
          .to(a, { yPercent: -100, borderRadius: '0 0 50% 50% / 0 0 12% 12%', duration: 0.5, ease: 'power4.inOut' }, 0.17)
      }),
  })
})
</script>

<style scoped>
.curtain {
  position: fixed;
  inset: 0;
  z-index: 9000;
  pointer-events: none;
  visibility: hidden;
  overflow: hidden;
}
.curtain-panel {
  position: absolute;
  inset: -2px 0;
  will-change: transform;
}
.curtain-panel-a {
  background: linear-gradient(115deg, #ff2d6f 0%, #ff6a5c 50%, #ffb547 100%);
}
.curtain-panel-b {
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(ellipse 60% 45% at 50% 50%, rgba(255, 45, 111, 0.22), transparent 70%),
    #07060c;
}
.curtain-mark {
  display: flex;
  align-items: center;
  gap: 1rem;
  opacity: 0;
}
.curtain-word {
  font-size: clamp(2.25rem, 8vw, 4.5rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: #f7f3ff;
}
.curtain-suit {
  font-family: Georgia, serif;
  font-size: clamp(1.25rem, 4vw, 2rem);
  color: rgba(255, 181, 71, 0.7);
}
</style>
