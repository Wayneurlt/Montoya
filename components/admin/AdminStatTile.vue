<template>
  <component
    :is="to ? NuxtLink : 'div'"
    :to="to"
    class="card-poster p-4 sm:p-5 overflow-hidden min-w-0 block"
    :class="to ? 'hover:border-white/25 transition-colors' : ''"
  >
    <div class="absolute top-0 right-0 w-20 h-20 rounded-full -mr-10 -mt-10 blur-xl" :class="toneBg" />
    <div class="relative z-10">
      <div class="flex items-center justify-between gap-2 mb-2">
        <div class="eyebrow !text-[10px] before:!hidden truncate">{{ label }}</div>
        <span v-if="live" class="live-dot flex-shrink-0" title="Live" />
        <Icon v-else-if="icon" :name="icon" class="w-4 h-4 flex-shrink-0 opacity-70" :class="toneText" />
      </div>
      <div class="font-display font-extrabold leading-tight truncate" :class="[toneText, sizeClass]">
        <span v-if="value === undefined || value === null" class="inline-block w-12 h-7 rounded-lg bg-white/10 animate-pulse align-middle" />
        <template v-else>{{ typeof value === 'number' ? value.toLocaleString() : value }}</template>
      </div>
      <div v-if="hint" class="text-paper/50 text-xs mt-1 truncate">{{ hint }}</div>
    </div>
  </component>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'

const props = defineProps<{
  label: string
  value?: number | string | null
  hint?: string
  tone?: 'aqua' | 'iris' | 'hot' | 'volt' | 'paper'
  icon?: string
  live?: boolean
  to?: string
}>()

const toneText = computed(() => ({
  aqua: 'text-aqua', iris: 'text-iris', hot: 'text-hot', volt: 'text-volt', paper: 'text-paper'
}[props.tone ?? 'paper']))
const toneBg = computed(() => ({
  aqua: 'bg-aqua/10', iris: 'bg-iris/15', hot: 'bg-hot/15', volt: 'bg-volt/15', paper: 'bg-white/5'
}[props.tone ?? 'paper']))
// Long strings (e.g. "KES 12,500") need a smaller size so they fit two-up on phones.
const sizeClass = computed(() =>
  typeof props.value === 'string' && props.value.length > 7
    ? 'text-xl sm:text-2xl md:text-3xl'
    : 'text-2xl sm:text-3xl md:text-4xl'
)
</script>
