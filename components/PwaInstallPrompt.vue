<template>
  <Transition name="fade-slide">
    <div
      v-if="pwa?.showInstallPrompt"
      class="fixed inset-x-4 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-96 z-50 card-poster glass p-4 flex items-center gap-3.5"
      :class="onAdmin ? 'bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-5' : 'bottom-4'"
      role="dialog"
      aria-label="Install Montoya app"
    >
      <div class="relative flex-shrink-0">
        <div class="absolute inset-0 rounded-2xl bg-hot blur-lg opacity-50" />
        <img src="/pwa-64x64.png" alt="" class="relative w-12 h-12 rounded-2xl" />
      </div>
      <div class="flex-1 min-w-0">
        <p class="text-sm font-bold font-display text-paper">Install Montoya</p>
        <p class="text-xs text-paper/60 leading-snug">Full-screen, faster, one tap from your home screen.</p>
      </div>
      <div class="flex flex-col gap-1 flex-shrink-0">
        <button
          type="button"
          class="text-xs font-bold font-display px-4 py-2 rounded-full bg-volt text-ink"
          @click="handleInstall"
        >
          Install
        </button>
        <button
          type="button"
          class="text-[11px] text-paper/50 hover:text-paper/90 transition py-1"
          @click="pwa?.cancelInstall()"
        >
          Not now
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
// The admin area has a fixed bottom nav on mobile; sit above it.
const route = useRoute()
const onAdmin = computed(() => route.path.startsWith('/admin') && route.path !== '/admin/login')
const pwa = import.meta.client ? usePWA() : undefined

async function handleInstall() {
  await pwa?.install()
}
</script>

<style scoped>
.fade-slide-enter-active {
  transition: opacity 0.4s ease, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}
.fade-slide-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(1.25rem) scale(0.97);
}
</style>
