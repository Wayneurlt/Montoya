<template>
  <div ref="rootRef" class="gender-picker" role="radiogroup" :aria-label="ariaLabel">
    <span ref="thumbRef" class="gender-picker-thumb" :class="`is-${modelValue}`" aria-hidden="true" />
    <button
      v-for="opt in options"
      :key="opt.value"
      :ref="(el) => setBtnRef(el, opt.value)"
      type="button"
      role="radio"
      :aria-checked="modelValue === opt.value"
      class="gender-picker-btn"
      :class="{ 'is-active': modelValue === opt.value, [`is-${opt.value}`]: modelValue === opt.value }"
      @click="$emit('update:modelValue', opt.value)"
    >
      <Icon :icon="opt.icon" class="w-4 h-4" />
      <span>{{ opt.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { Icon } from '@iconify/vue'
import gsap from 'gsap'

// Shared 3-way gender toggle (setup + lobby). A single gradient "thumb"
// slides between options with a spring, instead of three separately
// flooding buttons. Colour semantics: male = hot, female = volt, other = iris.
const props = defineProps<{
  modelValue: string
  ariaLabel?: string
}>()
defineEmits<{ (e: 'update:modelValue', value: string): void }>()

const options = [
  { value: 'male', label: 'Male', icon: 'mdi:gender-male' },
  { value: 'female', label: 'Female', icon: 'mdi:gender-female' },
  { value: 'other', label: 'Other', icon: 'mdi:gender-non-binary' },
]

const rootRef = ref<HTMLElement | null>(null)
const thumbRef = ref<HTMLElement | null>(null)
const btnEls = new Map<string, HTMLElement>()
const setBtnRef = (el: any, key: string) => (el ? btnEls.set(key, el) : btnEls.delete(key))

function moveThumb(animate: boolean) {
  const btn = btnEls.get(props.modelValue)
  const thumb = thumbRef.value
  if (!btn || !thumb) return
  const vars = { x: btn.offsetLeft, width: btn.offsetWidth, opacity: 1 }
  if (animate) gsap.to(thumb, { ...vars, duration: 0.5, ease: 'elastic.out(1, 0.75)' })
  else gsap.set(thumb, vars)
}

watch(() => props.modelValue, () => nextTick(() => moveThumb(true)))

let ro: ResizeObserver | null = null
onMounted(() => {
  nextTick(() => moveThumb(false))
  if (rootRef.value && 'ResizeObserver' in window) {
    ro = new ResizeObserver(() => moveThumb(false))
    ro.observe(rootRef.value)
  }
})
onBeforeUnmount(() => ro?.disconnect())
</script>

<style scoped>
.gender-picker {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 4px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.gender-picker-thumb {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 0;
  width: 0;
  opacity: 0;
  border-radius: 12px;
  background-image: var(--grad-hot);
  box-shadow: 0 8px 22px -8px rgba(255, 45, 111, 0.7);
  transition: background-image 0.3s ease, box-shadow 0.3s ease;
}
.gender-picker-thumb.is-female {
  background-image: var(--grad-volt);
  box-shadow: 0 8px 22px -8px rgba(255, 181, 71, 0.6);
}
.gender-picker-thumb.is-other {
  background-image: var(--grad-iris);
  box-shadow: 0 8px 22px -8px rgba(139, 92, 246, 0.7);
}
.gender-picker-btn {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 44px;
  padding: 0.4rem 0.25rem;
  border-radius: 12px;
  color: rgba(247, 243, 255, 0.55);
  font-size: 0.78rem;
  font-weight: 700;
  transition: color 0.25s ease;
}
.gender-picker-btn:hover {
  color: var(--color-paper);
}
.gender-picker-btn.is-active {
  color: #fff;
}
.gender-picker-btn.is-female {
  color: var(--color-ink);
}
</style>
