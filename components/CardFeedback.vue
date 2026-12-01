<template>
  <div v-if="enabled" class="card-feedback" :class="{ 'is-compact': compact }" @click.stop>
    <span class="card-feedback-label">{{ vote === 'report' ? 'Reported — thanks' : vote ? 'Thanks!' : 'Rate this card' }}</span>
    <div class="card-feedback-btns" role="group" aria-label="Rate this card">
      <button
        type="button"
        class="fb-btn"
        :class="{ 'is-on is-up': vote === 'up' }"
        :aria-pressed="vote === 'up'"
        aria-label="Good card"
        :disabled="busy"
        @click="send(vote === 'up' ? 'clear' : 'up')"
      >
        <Icon icon="mdi:thumb-up-outline" class="w-4 h-4" />
      </button>
      <button
        type="button"
        class="fb-btn"
        :class="{ 'is-on is-down': vote === 'down' }"
        :aria-pressed="vote === 'down'"
        aria-label="Bad card"
        :disabled="busy"
        @click="send(vote === 'down' ? 'clear' : 'down')"
      >
        <Icon icon="mdi:thumb-down-outline" class="w-4 h-4" />
      </button>
      <button
        type="button"
        class="fb-btn"
        :class="{ 'is-on is-report': vote === 'report' }"
        :aria-pressed="vote === 'report'"
        :aria-expanded="reportOpen"
        aria-label="Report card"
        :disabled="busy"
        @click="vote === 'report' ? send('clear') : (reportOpen = !reportOpen)"
      >
        <Icon icon="mdi:flag-outline" class="w-4 h-4" />
      </button>
    </div>

    <Transition name="fb-pop">
      <div v-if="reportOpen" class="fb-reasons" role="menu" aria-label="Why are you reporting this card?">
        <p class="fb-reasons-title">What's wrong with it?</p>
        <button
          v-for="r in reasons"
          :key="r.value"
          type="button"
          role="menuitem"
          class="fb-reason"
          @click="send('report', r.value)"
        >
          <Icon :icon="r.icon" class="w-4 h-4 opacity-70" />
          {{ r.label }}
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { push } from 'notivue'
import { getUserId } from '~/composables/useAnalytics'

const props = defineProps<{
  game: string
  text?: string | null
  compact?: boolean
}>()

type Vote = 'up' | 'down' | 'report'
const STORE_KEY = 'montoya_card_votes'
const DB_GAMES = ['truth-or-dare', 'do-or-drink', 'never-have-i-ever', 'most-likely-to', 'would-you-rather']

const reasons = [
  { value: 'offensive', label: 'Offensive or hurtful', icon: 'mdi:alert-octagon-outline' },
  { value: 'too-extreme', label: 'Too extreme', icon: 'mdi:fire-alert' },
  { value: 'confusing', label: "Doesn't make sense", icon: 'mdi:help-circle-outline' },
  { value: 'duplicate', label: 'Seen it already', icon: 'mdi:content-duplicate' },
  { value: 'other', label: 'Something else', icon: 'mdi:dots-horizontal' }
]

// Status messages some games show in the card slot aren't cards.
const NOT_A_CARD = /^(questions are loading|error loading|loading|no (more )?questions)/i
const enabled = computed(() => {
  const t = props.text?.trim()
  return DB_GAMES.includes(props.game) && !!t && !NOT_A_CARD.test(t)
})
const key = computed(() => `${props.game}|${props.text?.trim() ?? ''}`)
const vote = ref<Vote | null>(null)
const busy = ref(false)
const reportOpen = ref(false)

function readStore(): Record<string, Vote> {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') } catch { return {} }
}
function writeStore(k: string, v: Vote | null) {
  try {
    const store = readStore()
    if (v) store[k] = v
    else delete store[k]
    // Keep the most recent 500 votes so this never grows without bound.
    const entries = Object.entries(store)
    localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(entries.slice(-500))))
  } catch { /* storage unavailable — votes still reach the server */ }
}

watch(key, () => {
  reportOpen.value = false
  vote.value = import.meta.client ? readStore()[key.value] ?? null : null
}, { immediate: true })

async function send(next: Vote | 'clear', reason?: string) {
  if (busy.value || !enabled.value) return
  const previous = vote.value
  const k = key.value
  vote.value = next === 'clear' ? null : next
  reportOpen.value = false
  busy.value = true
  try {
    await $fetch('/api/play/feedback', {
      method: 'POST',
      body: { game: props.game, text: props.text, vote: next, reason, clientId: getUserId() }
    })
    writeStore(k, vote.value)
    if (next === 'report') push.success({ message: "Thanks — we'll review this card." })
  } catch {
    if (key.value === k) vote.value = previous
    push.error({ message: "Couldn't send that. Check your connection." })
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.card-feedback {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 0.75rem;
}
.card-feedback-label {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(247, 243, 255, 0.4);
}
.is-compact .card-feedback-label { display: none; }
.card-feedback-btns {
  display: inline-flex;
  gap: 0.25rem;
  padding: 0.2rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.fb-btn {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 999px;
  color: rgba(247, 243, 255, 0.5);
  transition: background 0.2s ease, color 0.2s ease, transform 0.3s var(--ease-spring, ease);
}
.fb-btn:hover:not(:disabled) { color: var(--color-paper); background: rgba(255, 255, 255, 0.08); }
.fb-btn:active:not(:disabled) { transform: scale(0.88); }
.fb-btn:disabled { opacity: 0.6; }
.fb-btn.is-on.is-up { color: var(--color-aqua, #2ee6d6); background: rgba(46, 230, 214, 0.14); }
.fb-btn.is-on.is-down { color: var(--color-volt, #ffb547); background: rgba(255, 181, 71, 0.14); }
.fb-btn.is-on.is-report { color: #ff5c6c; background: rgba(255, 92, 108, 0.14); }

.fb-reasons {
  position: absolute;
  bottom: calc(100% + 0.5rem);
  left: 50%;
  translate: -50% 0;
  z-index: 30;
  width: min(16rem, 86vw);
  padding: 0.5rem;
  border-radius: 18px;
  background: #16131f;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 20px 50px -12px rgba(0, 0, 0, 0.8);
}
.fb-reasons-title {
  padding: 0.35rem 0.6rem 0.45rem;
  font-size: 0.72rem;
  font-weight: 700;
  color: rgba(247, 243, 255, 0.55);
}
.fb-reason {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  width: 100%;
  padding: 0.6rem;
  border-radius: 12px;
  font-size: 0.85rem;
  text-align: left;
  color: var(--color-paper, #f7f3ff);
}
.fb-reason:hover { background: rgba(255, 255, 255, 0.07); }
.fb-pop-enter-active, .fb-pop-leave-active { transition: opacity 0.15s ease, translate 0.2s ease; }
.fb-pop-enter-from, .fb-pop-leave-to { opacity: 0; translate: -50% 6px; }
</style>
