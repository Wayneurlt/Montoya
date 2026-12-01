<template>
  <UApp>
    <NuxtLoadingIndicator color="linear-gradient(90deg, #ff2d6f, #ff6a5c, #ffb547)" :height="3" />
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage :transition="pageTransition" />
    </NuxtLayout>
    <PageCurtain />
    <Notivue v-slot="item">
      <Notification :item="item" :theme="notifyTheme" />
    </Notivue>
    <PwaInstallPrompt />
  </UApp>
</template>

<script setup lang="ts">
import { useAnalytics } from '~/composables/useAnalytics'
import { useMultiplayer } from '~/composables/useMultiplayer'
import { pageTransition } from '~/composables/usePageCurtain'
import { darkTheme, type NotivueTheme } from 'notivue'

// Notivue's dark theme, tinted to the Afterhours palette.
const notifyTheme: NotivueTheme = {
  ...darkTheme,
  '--nv-global-bg': '#16131f',
  '--nv-global-fg': '#f7f3ff',
  '--nv-global-border': 'rgba(255, 255, 255, 0.1)',
  '--nv-success-accent': '#2ee6d6',
  '--nv-error-accent': '#ff5c6c',
  '--nv-warning-accent': '#ffb547',
  '--nv-info-accent': '#ff2d6f',
  '--nv-promise-accent': '#8b5cf6',
  '--nv-radius': '18px',
}

const { trackPageView } = useAnalytics()

function shouldBlurActiveInput(target: EventTarget | null): boolean {
  if (typeof document === 'undefined' || !target || !(target instanceof Node)) return false
  const active = document.activeElement
  if (!active) return false
  const isInputLike =
    active.tagName === 'INPUT' ||
    active.tagName === 'TEXTAREA' ||
    active.getAttribute('contenteditable') === 'true'
  if (!isInputLike) return false
  // Blur when tap/click is outside the active input
  return !active.contains(target)
}

function handleDismissKeyboard(e: Event) {
  if (shouldBlurActiveInput(e.target as Node)) {
    ;(document.activeElement as HTMLElement)?.blur()
  }
}

onMounted(() => {
  // Connect socket early so analytics:page-view is sent from every page (Popular Games Live)
  useMultiplayer().connect()
  trackPageView('app')

  // Dismiss mobile keyboard when tapping outside an input
  document.addEventListener('touchend', handleDismissKeyboard, { passive: true })
  document.addEventListener('click', handleDismissKeyboard)
})

onUnmounted(() => {
  document.removeEventListener('touchend', handleDismissKeyboard)
  document.removeEventListener('click', handleDismissKeyboard)
})
</script>
