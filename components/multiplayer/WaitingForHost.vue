<template>
  <div class="card-poster p-7 sm:p-10 text-center overflow-hidden" data-aos="zoom-in" data-aos-duration="600">
    <div class="relative mx-auto mb-6 w-24 h-24">
      <span class="waiting-ring" />
      <span class="waiting-ring waiting-ring-2" />
      <div class="relative w-24 h-24 rounded-full grid place-items-center bg-white/5 border border-white/10">
        <Icon icon="mdi:timer-sand" class="w-10 h-10 text-volt waiting-sand" />
      </div>
    </div>
    <p class="text-xl sm:text-2xl font-display font-extrabold mb-2">{{ message }}</p>
    <p class="text-sm sm:text-base text-paper/55 mb-7">
      Host · <span class="font-bold text-gradient">{{ hostName }}</span>
    </p>

    <button
      @click="handleRingHost"
      :disabled="isRinging || canRingIn > 0"
      class="btn btn-primary max-w-xs mx-auto"
    >
      <Icon icon="mdi:bell-ring" class="w-5 h-5" :class="{ 'ring-shake': isRinging }" />
      <span>{{ isRinging ? 'Ringing…' : canRingIn > 0 ? `Ring again in ${canRingIn}s` : 'Ring the host' }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { Icon } from '@iconify/vue'
import { punchScale } from '~/composables/useGameAnimations'

interface Props {
  hostName: string
  multiplayer: any
  message?: string
}

const props = withDefaults(defineProps<Props>(), {
  message: 'Waiting for host to start…',
})

const isRinging = ref(false)
const lastRingTime = ref(0)
const canRingIn = ref(0)
let ringCooldownTimer: any = null

const handleRingHost = (evt: MouseEvent) => {
  if (isRinging.value || canRingIn.value > 0) return

  punchScale(evt.currentTarget as HTMLElement)

  isRinging.value = true
  lastRingTime.value = Date.now()
  canRingIn.value = 10

  props.multiplayer.ringHost()

  setTimeout(() => {
    isRinging.value = false
  }, 1000)

  // Start cooldown timer
  ringCooldownTimer = setInterval(() => {
    canRingIn.value--
    if (canRingIn.value <= 0) {
      clearInterval(ringCooldownTimer)
      ringCooldownTimer = null
    }
  }, 1000)
}

onBeforeUnmount(() => {
  if (ringCooldownTimer) {
    clearInterval(ringCooldownTimer)
  }
})
</script>

<style scoped>
.waiting-ring {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  border: 2px solid rgba(255, 45, 111, 0.5);
  animation: waiting-pulse 2.4s cubic-bezier(0.16, 1, 0.3, 1) infinite;
}
.waiting-ring-2 {
  border-color: rgba(255, 181, 71, 0.45);
  animation-delay: 1.2s;
}
@keyframes waiting-pulse {
  from {
    transform: scale(1);
    opacity: 1;
  }
  to {
    transform: scale(1.8);
    opacity: 0;
  }
}
.waiting-sand {
  animation: sand-flip 3s ease-in-out infinite;
}
@keyframes sand-flip {
  0%, 40% {
    transform: rotate(0);
  }
  50%, 90% {
    transform: rotate(180deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
.ring-shake {
  animation: ring-shake 0.5s ease-in-out 2;
}
@keyframes ring-shake {
  0%, 100% { transform: rotate(0); }
  25% { transform: rotate(-18deg); }
  75% { transform: rotate(18deg); }
}
</style>
