<template>
  <Teleport to="body">
    <Transition name="sheet-fade">
      <div v-if="modelValue" class="bottom-sheet-scrim" @click.self="handleDismiss">
        <Transition name="sheet-slide" appear>
          <div v-if="modelValue" class="bottom-sheet-panel card-poster" role="dialog" aria-modal="true">
            <div class="bottom-sheet-glow" aria-hidden="true" />
            <div class="bottom-sheet-handle" aria-hidden="true" />
            <button
              v-if="dismissible !== false"
              type="button"
              class="bottom-sheet-close"
              aria-label="Close"
              @click="handleDismiss"
            >
              <Icon icon="mdi:close" class="w-5 h-5" />
            </button>
            <div class="bottom-sheet-content">
              <slot />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { Icon } from '@iconify/vue'

// Shared bottom sheet (paywall, iOS install instructions, game rules).
// Bottom-anchored with top-only rounded corners on mobile; a centered
// floating card on larger screens.
const props = defineProps<{
  modelValue: boolean
  dismissible?: boolean
}>()
const emit = defineEmits<{ (e: 'update:modelValue', value: boolean): void }>()

function handleDismiss() {
  if (props.dismissible === false) return
  emit('update:modelValue', false)
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') handleDismiss()
}
onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.bottom-sheet-scrim {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(4, 3, 8, 0.72);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}
.bottom-sheet-panel {
  position: relative;
  width: 100%;
  max-width: 480px;
  max-height: 88vh;
  overflow-y: auto;
  overflow-x: hidden;
  background: linear-gradient(170deg, #1d1929 0%, #110f19 100%);
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  border-top-left-radius: 28px;
  border-top-right-radius: 28px;
  padding: 1.75rem 1.4rem calc(1.75rem + env(safe-area-inset-bottom, 0px));
}
@media (min-width: 640px) {
  .bottom-sheet-scrim {
    align-items: center;
    padding: 1.5rem;
  }
  .bottom-sheet-panel {
    border-radius: 28px;
  }
}
.bottom-sheet-glow {
  position: absolute;
  top: -120px;
  left: 50%;
  width: 320px;
  height: 220px;
  transform: translateX(-50%);
  background: radial-gradient(ellipse at center, rgba(255, 45, 111, 0.35), transparent 70%);
  pointer-events: none;
}
.bottom-sheet-handle {
  position: absolute;
  top: 0.65rem;
  left: 50%;
  transform: translateX(-50%);
  width: 40px;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.22);
}
.bottom-sheet-close {
  position: absolute;
  top: 0.9rem;
  right: 0.9rem;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  color: rgba(247, 243, 255, 0.7);
  background: rgba(255, 255, 255, 0.06);
  transition: background-color 0.2s ease, transform 0.3s var(--ease-spring);
}
.bottom-sheet-close:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: rotate(90deg);
}
.bottom-sheet-content {
  position: relative;
  margin-top: 0.75rem;
}

.sheet-fade-enter-active,
.sheet-fade-leave-active {
  transition: opacity 0.25s ease;
}
.sheet-fade-enter-from,
.sheet-fade-leave-to {
  opacity: 0;
}

.sheet-slide-enter-active {
  transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease;
}
.sheet-slide-leave-active {
  transition: transform 0.22s ease-in, opacity 0.2s ease-in;
}
.sheet-slide-enter-from,
.sheet-slide-leave-to {
  transform: translateY(100%);
}
@media (min-width: 640px) {
  .sheet-slide-enter-from,
  .sheet-slide-leave-to {
    transform: translateY(40px) scale(0.96);
    opacity: 0;
  }
}
</style>
