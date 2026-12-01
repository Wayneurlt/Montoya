<template>
  <div class="flex justify-between items-center mb-6 gap-2" data-aos="fade-down" data-aos-duration="600">
    <button @click="emit('back-to-lobby')" class="nav-chip" aria-label="Back to lobby">
      <Icon icon="mdi:arrow-left" class="w-4 h-4" />
      <span class="hidden sm:inline">Lobby</span>
    </button>

    <button
      @click="handleCopy"
      class="room-pill group"
      :title="copied ? 'Copied!' : 'Tap to copy room code'"
    >
      <span class="live-dot" />
      <span class="text-[10px] uppercase tracking-[0.2em] text-paper/45 font-semibold hidden sm:inline">Room</span>
      <span class="font-display font-extrabold text-lg sm:text-xl tracking-[0.18em] text-gradient">{{ roomCode }}</span>
      <Icon :icon="copied ? 'mdi:check' : 'mdi:content-copy'" class="w-4 h-4 transition-colors" :class="copied ? 'text-aqua' : 'text-paper/40 group-hover:text-paper/80'" />
      <transition name="pop">
        <span v-if="copied" class="copied-toast">Copied!</span>
      </transition>
    </button>

    <button v-if="isHost" @click="emit('change-game')" class="nav-chip" aria-label="Change game">
      <Icon icon="mdi:cards-playing-outline" class="w-4 h-4 text-volt" />
      <span class="hidden sm:inline">Switch game</span>
    </button>
    <span v-else class="w-[42px] sm:w-[120px]" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
// Presentational header shared by every multiplayer game screen: back-to-lobby
// button, room code display with copy-to-clipboard, and a host-only "Change
// Game" button. Navigation/endGame logic stays in each parent's own handlers —
// this component only emits intent, it never navigates or touches the socket.
import { ref } from 'vue'
import { Icon } from '@iconify/vue'
import { punchScale } from '~/composables/useGameAnimations'

interface Props {
  roomCode?: string | null
  isHost: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'back-to-lobby'): void
  (e: 'change-game'): void
}>()

const copied = ref(false)

const copyRoomCode = async () => {
  if (!props.roomCode) return
  try {
    await navigator.clipboard.writeText(props.roomCode)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (err) {
    console.error('Failed to copy:', err)
  }
}

const handleCopy = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  copyRoomCode()
}
</script>

<style scoped>
.room-pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 44px;
  padding: 0.45rem 1rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.room-pill:hover {
  border-color: rgba(255, 45, 111, 0.45);
  background: rgba(255, 255, 255, 0.08);
}
.copied-toast {
  position: absolute;
  top: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  background-image: var(--grad-volt);
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 0.7rem;
  font-weight: 800;
  white-space: nowrap;
  z-index: 5;
}
.pop-enter-active {
  transition: opacity 0.2s ease, transform 0.4s var(--ease-spring);
}
.pop-leave-active {
  transition: opacity 0.2s ease;
}
.pop-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(-6px) scale(0.8);
}
.pop-leave-to {
  opacity: 0;
}
</style>
