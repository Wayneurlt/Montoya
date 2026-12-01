<template>
  <BottomSheet :model-value="isPaywallOpen" :dismissible="!isPolling" @update:model-value="handleSheetUpdate">
    <div class="text-center text-paper">
      <div class="relative mx-auto mb-5 w-20 h-20">
        <div class="absolute inset-0 rounded-3xl bg-hot blur-xl opacity-60" />
        <div class="relative w-20 h-20 rounded-3xl bg-hot grid place-items-center shadow-hard">
          <Icon icon="mdi:crown" class="w-10 h-10 text-white" />
        </div>
      </div>

      <div class="eyebrow justify-center mb-2">Multiplayer pass</div>
      <h2 class="font-display text-2xl sm:text-3xl font-extrabold mb-2">Unlock the <span class="text-gradient">party</span></h2>
      <p class="text-sm text-paper/60 mb-6 max-w-xs mx-auto">
        Host unlimited rooms for {{ passHours }} hours. Friends join with your room code — free.
      </p>

      <div class="flex items-end justify-center gap-1.5 mb-6">
        <span class="text-sm font-semibold text-paper/50 mb-1.5">KES</span>
        <span class="font-display text-5xl font-extrabold text-gradient leading-none">{{ passAmount }}</span>
        <span class="text-sm text-paper/50 mb-1.5">/ {{ passHours }}h</span>
      </div>

      <ul class="grid gap-2 text-left text-sm mb-6 max-w-xs mx-auto">
        <li v-for="perk in perks" :key="perk" class="flex items-center gap-2.5 text-paper/80">
          <span class="w-5 h-5 rounded-full bg-volt/15 grid place-items-center flex-shrink-0">
            <Icon icon="mdi:check-bold" class="w-3 h-3 text-volt" />
          </span>
          {{ perk }}
        </li>
      </ul>

      <template v-if="!isPolling">
        <label class="field-label text-left" for="mpesa-phone">M-Pesa number</label>
        <input
          id="mpesa-phone"
          v-model="phoneNumber"
          type="tel"
          inputmode="tel"
          placeholder="07XX XXX XXX"
          class="field text-center text-lg tracking-wider mb-4"
          @keyup.enter="handlePay"
        />

        <button
          @click="handlePay"
          :disabled="!isValidPhone || isSubmitting"
          class="btn btn-primary"
        >
          <Icon :icon="isSubmitting ? 'svg-spinners:180-ring' : 'mdi:cellphone-check'" class="w-5 h-5" />
          {{ isSubmitting ? 'Starting…' : 'Pay with M-Pesa' }}
        </button>
      </template>

      <template v-else>
        <div class="py-4">
          <div class="relative mx-auto w-16 h-16 mb-4">
            <span class="absolute inset-0 rounded-full border-2 border-volt/40 animate-ping" />
            <div class="relative w-16 h-16 rounded-full bg-volt/10 grid place-items-center">
              <Icon icon="mdi:cellphone-message" class="w-8 h-8 text-volt" />
            </div>
          </div>
          <p class="text-sm text-paper/75">
            Check your phone and enter your M-Pesa PIN to finish…
          </p>
        </div>
      </template>

      <p v-if="error" class="text-sm text-wine mt-4">{{ error }}</p>
    </div>
  </BottomSheet>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Icon } from '@iconify/vue'
import { usePayment } from '~/composables/usePayment'

const emit = defineEmits<{ (e: 'success'): void }>()

const { isPaywallOpen, isPolling, error, closePaywall, initiatePayment } = usePayment()

const config = useRuntimeConfig()
const passAmount = config.public.multiplayerPassAmount
const passHours = config.public.multiplayerPassHours

const perks = ['Unlimited rooms, every game', 'Everyone plays from their own phone', 'Live votes, turns & reveals']

const phoneNumber = ref('')
const isSubmitting = ref(false)

const isValidPhone = computed(() => /^(\+254|254|0)(7|1)\d{8}$/.test(phoneNumber.value.replace(/\s+/g, '')))

const handlePay = async () => {
  if (!isValidPhone.value || isSubmitting.value) return
  isSubmitting.value = true
  try {
    const success = await initiatePayment(phoneNumber.value.replace(/\s+/g, ''))
    if (success) {
      emit('success')
    }
  } finally {
    isSubmitting.value = false
  }
}

const handleClose = () => {
  closePaywall()
}

const handleSheetUpdate = (value: boolean) => {
  if (!value) handleClose()
}
</script>
