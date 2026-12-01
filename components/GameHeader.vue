<template>
  <!--
    Shared header for every pass-and-play game.
    Phones: one compact bar — back, title + meta line, home — so the game
    itself gets the screen. sm and up: the full editorial title block.
  -->
  <header class="game-header">
    <div class="gh-bar">
      <NuxtLink :to="backTo" class="gh-icon" aria-label="Back">
        <Icon icon="mdi:arrow-left" class="w-5 h-5" />
      </NuxtLink>

      <div class="gh-center">
        <p class="gh-title font-display">
          {{ before }}<span class="text-gradient">{{ accent }}</span>{{ after }}
        </p>
        <div v-if="$slots.meta" class="gh-meta">
          <slot name="meta" />
        </div>
      </div>

      <NuxtLink to="/" class="gh-icon" aria-label="Home">
        <Icon icon="mdi:home-outline" class="w-5 h-5" />
      </NuxtLink>
    </div>

    <div class="gh-hero">
      <p v-if="eyebrow" class="eyebrow justify-center mb-3">{{ eyebrow }}</p>
      <h1 class="font-display text-5xl lg:text-6xl font-extrabold leading-[1] text-paper">
        {{ before }}<span class="text-gradient">{{ accent }}</span>{{ after }}
      </h1>
      <p v-if="subtitle" class="mt-3 text-paper/55 text-base max-w-lg mx-auto">{{ subtitle }}</p>
    </div>
  </header>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'

withDefaults(
  defineProps<{
    /** Title text before the gradient accent word. */
    before?: string
    /** The accent (gradient) part of the title. */
    accent?: string
    /** Title text after the accent. */
    after?: string
    eyebrow?: string
    subtitle?: string
    backTo?: string
  }>(),
  { before: '', accent: '', after: '', eyebrow: '', subtitle: '', backTo: '/setup?step=game-selection' }
)
</script>

<style scoped>
.game-header {
  margin-bottom: 1rem;
}

/* ---- phone bar ---- */
.gh-bar {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 56px;
}
.gh-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border-radius: 999px;
  color: rgba(247, 243, 255, 0.85);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}
.gh-icon:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 45, 111, 0.45);
}
.gh-center {
  flex: 1;
  min-width: 0;
  text-align: center;
}
.gh-title {
  font-size: 1.3rem;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--color-paper);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gh-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.3rem;
  margin-top: 0.3rem;
}
/* Badges passed in the meta slot are shrunk to fit the bar. */
.gh-meta :deep(.badge-stamp) {
  font-size: 9px;
  padding: 0.18rem 0.5rem;
  gap: 0.25rem;
  letter-spacing: 0.1em;
}
.gh-meta :deep(.badge-stamp svg) {
  width: 11px;
  height: 11px;
}

/* ---- sm+: full title block ---- */
.gh-hero {
  display: none;
}
@media (min-width: 640px) {
  .game-header {
    margin-bottom: 1.75rem;
  }
  .gh-title {
    display: none;
  }
  .gh-center {
    text-align: right;
  }
  .gh-meta {
    justify-content: flex-end;
    margin-top: 0;
  }
  .gh-meta :deep(.badge-stamp) {
    font-size: 10px;
    padding: 0.35rem 0.75rem;
  }
  .gh-hero {
    display: block;
    margin-top: 1.25rem;
    text-align: center;
  }
}
</style>
