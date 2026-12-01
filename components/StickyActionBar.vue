<template>
  <div class="sticky-action-bar">
    <div class="sticky-action-bar-inner">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
// Keeps a screen's primary action(s) reachable without scrolling, regardless
// of how much secondary content (player lists, game logs, settings) precedes
// it. `position: sticky` (not `fixed`) so it works inside any scroll
// container — including setup.vue's custom fixed-viewport inner scroller —
// as long as it's placed as the last element inside that scroll container.
// Button sizing/layout is left to the caller (most already use w-full).
</script>

<style scoped>
.sticky-action-bar {
  position: sticky;
  bottom: 0;
  z-index: 20;
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  /* Short fade, then solid: the hint text and buttons must always sit on an
     opaque surface, never over the content scrolling underneath. */
  background: linear-gradient(to bottom, rgba(7, 6, 12, 0), rgba(7, 6, 12, 0.97) 1.5rem, #07060c);
  pointer-events: none;
}
.sticky-action-bar-inner {
  display: flex;
  gap: 0.75rem;
  padding-bottom: max(0.9rem, env(safe-area-inset-bottom, 0px));
  pointer-events: auto;
}
</style>
