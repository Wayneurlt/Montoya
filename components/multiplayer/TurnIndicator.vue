<template>
  <div
    v-if="currentPlayer"
    ref="rootRef"
    class="card-poster turn-card p-4 sm:p-5 mb-4 sm:mb-6 overflow-hidden"
  >
    <div class="turn-sweep" aria-hidden="true" />
    <div class="relative flex items-center justify-center gap-4">
      <div ref="avatarRef" class="avatar w-12 h-12 sm:w-14 sm:h-14 text-xl sm:text-2xl">
        {{ currentPlayer.nickname?.charAt(0)?.toUpperCase() }}
      </div>
      <div class="text-left min-w-0">
        <div class="eyebrow !text-[10px]">Now playing</div>
        <div ref="nameRef" class="text-2xl sm:text-3xl md:text-4xl font-display font-extrabold text-paper truncate leading-tight">
          {{ currentPlayer.nickname }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, nextTick } from 'vue'
import gsap from 'gsap'

interface Props {
  currentPlayer: {
    nickname: string
    socketId?: string
  } | null
}

const props = defineProps<Props>()

const rootRef = ref<HTMLElement | null>(null)
const nameRef = ref<HTMLElement | null>(null)
const avatarRef = ref<HTMLElement | null>(null)

function playHandOff() {
  if (!nameRef.value || !avatarRef.value) return
  gsap.timeline()
    .fromTo(avatarRef.value, { scale: 0.4, rotation: -30, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.6, ease: 'back.out(2.2)' })
    .fromTo(nameRef.value, { y: 18, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.5, ease: 'power3.out' }, 0.08)
  if (rootRef.value) {
    rootRef.value.classList.remove('is-sweeping')
    void rootRef.value.offsetWidth
    rootRef.value.classList.add('is-sweeping')
  }
}

onMounted(() => nextTick(playHandOff))

// Replay the hand-off whenever the turn moves to a different player, so the
// change reads as a distinct beat instead of a silent text swap.
watch(
  () => props.currentPlayer?.socketId ?? props.currentPlayer?.nickname,
  async () => {
    await nextTick()
    playHandOff()
  }
)
</script>

<style scoped>
.turn-sweep {
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent 20%, rgba(255, 45, 111, 0.22) 50%, transparent 80%);
  transform: translateX(-100%);
  pointer-events: none;
}
.is-sweeping .turn-sweep {
  animation: turn-sweep 1.1s cubic-bezier(0.16, 1, 0.3, 1);
}
@keyframes turn-sweep {
  to {
    transform: translateX(100%);
  }
}
</style>
