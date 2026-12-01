<template>
  <Teleport to="body">
    <Transition name="admin-confirm">
      <div
        v-if="state.open"
        class="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4"
        role="alertdialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        @keydown.esc="close(false)"
      >
        <div class="absolute inset-0 bg-ink/75 backdrop-blur-sm" @click="close(false)" />
        <div class="relative w-full max-w-md card-poster p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div class="flex items-start gap-3">
            <div
              class="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
              :class="state.danger ? 'bg-wine/20 text-wine' : 'bg-hot/15 text-hot'"
            >
              <Icon :name="state.danger ? 'mdi:alert-outline' : 'mdi:help-circle-outline'" class="w-6 h-6" />
            </div>
            <div class="min-w-0">
              <h2 :id="titleId" class="font-display text-lg font-extrabold text-paper">{{ state.title }}</h2>
              <p v-if="state.message" class="text-paper/65 text-sm mt-1 whitespace-pre-line">{{ state.message }}</p>
            </div>
          </div>

          <div v-if="state.requireText" class="mt-4">
            <label class="field-label" :for="inputId">
              Type <span class="font-mono text-paper">{{ state.requireText }}</span> to confirm
            </label>
            <input :id="inputId" ref="inputEl" v-model="typed" class="field" autocomplete="off" />
          </div>

          <div class="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" class="btn btn-secondary sm:!w-auto !min-h-[44px]" @click="close(false)">
              Cancel
            </button>
            <button
              ref="confirmEl"
              type="button"
              class="btn sm:!w-auto !min-h-[44px]"
              :class="state.danger ? 'btn-danger' : 'btn-primary'"
              :disabled="!canConfirm"
              @click="close(true)"
            >
              {{ state.confirmLabel || 'Confirm' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useAdminConfirmState } from '~/composables/useAdminApi'

const state = useAdminConfirmState()
const typed = ref('')
const inputEl = ref<HTMLInputElement | null>(null)
const confirmEl = ref<HTMLButtonElement | null>(null)
const titleId = 'admin-confirm-title'
const inputId = 'admin-confirm-input'

const canConfirm = computed(() => !state.value.requireText || typed.value.trim() === state.value.requireText)

watch(() => state.value.open, async (open) => {
  typed.value = ''
  if (open) {
    await nextTick()
    ;(inputEl.value ?? confirmEl.value)?.focus()
  }
})

function close(ok: boolean) {
  if (ok && !canConfirm.value) return
  const resolve = state.value.resolve
  state.value = { ...state.value, open: false, resolve: undefined }
  resolve?.(ok)
}
</script>

<style scoped>
.admin-confirm-enter-active, .admin-confirm-leave-active { transition: opacity .18s ease; }
.admin-confirm-enter-from, .admin-confirm-leave-to { opacity: 0; }
</style>
