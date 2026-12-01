<template>
  <div class="text-paper/55 text-sm text-center py-8 px-4">
    <Icon :name="icon" class="w-10 h-10 mx-auto mb-2 opacity-50" />
    <p>{{ text }}</p>
    <div v-if="$slots.default" class="mt-3"><slot /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ icon: string; text: string }>()
</script>
