<template>
  <div class="max-w-3xl mx-auto relative z-10 pt-4 sm:pt-6 md:pt-8">
    <!-- Header -->
    <div ref="headerRowRef">
      <MultiplayerGameHeader
        :room-code="roomState.roomCode"
        :is-host="isHost"
        @back-to-lobby="handleBackToLobby"
        @change-game="handleChangeGame"
      />
    </div>

    <!-- Game Title -->
    <div ref="titleBlockRef" class="text-center mb-5 sm:mb-7">
      <div class="eyebrow justify-center mb-2 sm:mb-3">Multiplayer</div>
      <h1 class="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-none mb-3 text-paper">
        Would you <span class="text-gradient">rather</span>
      </h1>
      <span class="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-semibold text-paper/65">
        <Icon :icon="roomState.answerVisibility === 'anonymous' ? 'mdi:incognito' : 'mdi:eye-outline'" class="w-3.5 h-3.5 text-iris" />
        {{ roomState.answerVisibility === 'anonymous' ? 'Anonymous mode' : 'Public mode' }}
      </span>
    </div>

    <!-- Loading State -->
    <div v-if="questionsLoading" class="mb-4 sm:mb-6 glass rounded-2xl p-4 text-center">
      <div class="flex items-center justify-center gap-3">
        <Icon icon="svg-spinners:180-ring" class="w-5 h-5 text-hot" />
        <span class="font-medium text-paper/75 text-sm sm:text-base">Shuffling the questions…</span>
      </div>
    </div>

    <!-- Playing Phase: Show Question and Voting -->
    <div v-if="roomState.gamePhase === 'playing' && roomState.currentPrompt && parsedOptions" class="space-y-4 sm:space-y-6">
      <!-- Two Options as full choice cards. Deliberately NOT wrapped in
           StickyActionBar: these are large content cards (~200px+ each, with
           a VS badge), not a slim action row — docking them to the viewport
           bottom would permanently cover most of the screen and overlap the
           Live Results below, unlike every other screen's compact 1-2 button
           sticky bar. Tapping a card directly casts the vote (no separate
           confirm step), so there's no discrete small CTA to extract here. -->
      <div class="relative grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <!-- Option A -->
        <button
          @click="handleVote('Option A', $event)"
          :disabled="isSubmitting || hasVoted"
          :class="[
            'vote-option wyr-option',
            { 'is-selected': myVote === 'Option A' },
            { 'is-dimmed': hasVoted && myVote !== 'Option A' }
          ]"
        >
          <span class="wyr-tag bg-hot text-white">A</span>
          <Icon v-if="myVote === 'Option A'" icon="mdi:check-circle" class="absolute top-4 right-4 w-6 h-6 text-hot" />
          <p class="font-display text-xl sm:text-2xl font-extrabold text-paper text-center leading-snug break-words px-2">
            {{ parsedOptions.optionA }}
          </p>
        </button>

        <!-- VS Badge -->
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
          <div class="grid place-items-center w-12 h-12 rounded-full bg-card-solid border border-white/15 shadow-hard-sm">
            <span class="font-display font-extrabold text-sm text-gradient">vs</span>
          </div>
        </div>

        <!-- Option B -->
        <button
          @click="handleVote('Option B', $event)"
          :disabled="isSubmitting || hasVoted"
          :class="[
            'vote-option is-volt wyr-option',
            { 'is-selected': myVote === 'Option B' },
            { 'is-dimmed': hasVoted && myVote !== 'Option B' }
          ]"
        >
          <span class="wyr-tag bg-volt text-ink">B</span>
          <Icon v-if="myVote === 'Option B'" icon="mdi:check-circle" class="absolute top-4 right-4 w-6 h-6 text-volt" />
          <p class="font-display text-xl sm:text-2xl font-extrabold text-paper text-center leading-snug break-words px-2">
            {{ parsedOptions.optionB }}
          </p>
        </button>
      </div>

      <!-- Already Voted -->
      <div v-if="hasVoted" class="glass rounded-3xl p-4 sm:p-5 flex items-center justify-center gap-3 text-center">
        <span class="grid place-items-center w-9 h-9 rounded-full bg-hot shrink-0">
          <Icon icon="mdi:check-bold" class="w-5 h-5 text-white" />
        </span>
        <p class="text-base sm:text-lg font-display font-extrabold">Vote locked in <span class="text-paper/50 font-semibold">· waiting for others…</span></p>
      </div>

      <!-- Live Vote Count - Real-time Animation -->
      <div v-if="votes.length > 0" class="card-poster p-4 sm:p-5">
        <div class="flex items-center justify-between gap-2 mb-4">
          <h3 class="eyebrow">Live results</h3>
          <span class="text-xs font-semibold text-paper/55 tabular-nums">
            <span class="font-display font-extrabold text-paper">{{ votes.length }} / {{ roomState.players.length }}</span> voted
          </span>
        </div>
        <div class="space-y-4">
          <!-- Option A -->
          <div>
            <div class="flex items-center justify-between gap-3 mb-2">
              <span class="flex items-center gap-2 text-sm font-semibold">
                <span class="wyr-tag-sm bg-hot text-white">A</span>
                Option A
              </span>
              <span class="flex items-baseline gap-1.5 shrink-0">
                <span class="text-lg font-display font-extrabold text-hot tabular-nums">{{ optionAPercentage }}%</span>
                <span class="text-xs text-paper/50 font-semibold">{{ optionACount }} {{ optionACount === 1 ? 'vote' : 'votes' }}</span>
              </span>
            </div>
            <div class="w-full bg-white/10 rounded-full h-2.5 sm:h-3 overflow-hidden">
              <div
                class="bg-hot h-full rounded-full transition-[width] duration-500 ease-out"
                :style="{ width: optionAPercentage + '%' }"
              ></div>
            </div>
            <!-- Public: Show who picked -->
            <div v-if="roomState.answerVisibility === 'public' && optionAVotes.length > 0" class="mt-2.5 flex flex-wrap gap-2">
              <span
                v-for="vote in optionAVotes"
                :key="vote.socketId || Math.random()"
                class="name-chip"
              >
                <span class="avatar w-6 h-6 text-[10px]">{{ (vote.nickname || 'Player').charAt(0).toUpperCase() }}</span>
                <span class="truncate">{{ vote.nickname || 'Player' }}</span>
              </span>
            </div>
          </div>

          <!-- Option B -->
          <div>
            <div class="flex items-center justify-between gap-3 mb-2">
              <span class="flex items-center gap-2 text-sm font-semibold">
                <span class="wyr-tag-sm bg-volt text-ink">B</span>
                Option B
              </span>
              <span class="flex items-baseline gap-1.5 shrink-0">
                <span class="text-lg font-display font-extrabold text-volt tabular-nums">{{ optionBPercentage }}%</span>
                <span class="text-xs text-paper/50 font-semibold">{{ optionBCount }} {{ optionBCount === 1 ? 'vote' : 'votes' }}</span>
              </span>
            </div>
            <div class="w-full bg-white/10 rounded-full h-2.5 sm:h-3 overflow-hidden">
              <div
                class="bg-volt h-full rounded-full transition-[width] duration-500 ease-out"
                :style="{ width: optionBPercentage + '%' }"
              ></div>
            </div>
            <!-- Public: Show who picked -->
            <div v-if="roomState.answerVisibility === 'public' && optionBVotes.length > 0" class="mt-2.5 flex flex-wrap gap-2">
              <span
                v-for="vote in optionBVotes"
                :key="vote.socketId || Math.random()"
                class="name-chip"
              >
                <span class="avatar is-volt w-6 h-6 text-[10px]">{{ (vote.nickname || 'Player').charAt(0).toUpperCase() }}</span>
                <span class="truncate">{{ vote.nickname || 'Player' }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Host: Skip Question Button -->
      <div v-if="isHost">
        <button
          @click="handleSkip"
          :disabled="isLoading"
          class="btn btn-secondary"
        >
          <Icon :icon="isLoading ? 'svg-spinners:180-ring' : 'mdi:skip-next'" class="w-5 h-5 text-volt" />
          Skip question
        </button>
      </div>
    </div>

    <!-- Results Phase -->
    <div v-else-if="roomState.gamePhase === 'results'" class="space-y-4 sm:space-y-6">
      <div class="card-poster p-5 sm:p-8">
        <div class="text-center mb-5 sm:mb-7">
          <div class="eyebrow justify-center mb-2">The room decided</div>
          <h2 class="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Results</h2>
        </div>

        <div class="space-y-3 sm:space-y-4">
          <!-- Option A -->
          <div
            class="rounded-3xl p-4 sm:p-5 border transition-colors"
            :class="optionACount >= optionBCount && optionACount > 0 ? 'bg-hot/10 border-hot/50' : 'bg-white/5 border-white/10'"
          >
            <div class="flex items-start justify-between gap-3 mb-3">
              <div class="flex items-start gap-3 min-w-0">
                <span class="wyr-tag !static shrink-0 bg-hot text-white">A</span>
                <p class="font-display font-bold text-base sm:text-lg leading-snug break-words min-w-0">{{ parsedOptions?.optionA || 'Option A' }}</p>
              </div>
              <span class="text-right shrink-0">
                <span class="block text-3xl sm:text-4xl font-display font-extrabold text-hot leading-none tabular-nums">{{ optionAPercentage }}%</span>
                <span class="text-xs text-paper/50 font-semibold">{{ optionACount }} {{ optionACount === 1 ? 'vote' : 'votes' }}</span>
              </span>
            </div>
            <div class="w-full bg-white/10 rounded-full h-2.5 sm:h-3 overflow-hidden">
              <div class="bg-hot h-full rounded-full transition-[width] duration-700" :style="{ width: optionAPercentage + '%' }"></div>
            </div>
            <!-- Public: Show who picked -->
            <div v-if="roomState.answerVisibility === 'public' && optionAVotes.length > 0" class="mt-3 flex flex-wrap gap-2">
              <span
                v-for="vote in optionAVotes"
                :key="vote.socketId || Math.random()"
                class="name-chip"
              >
                <span class="avatar w-6 h-6 text-[10px]">{{ (vote.nickname || 'Player').charAt(0).toUpperCase() }}</span>
                <span class="truncate">{{ vote.nickname || 'Player' }}</span>
              </span>
            </div>
          </div>

          <!-- Option B -->
          <div
            class="rounded-3xl p-4 sm:p-5 border transition-colors"
            :class="optionBCount >= optionACount && optionBCount > 0 ? 'bg-volt/10 border-volt/50' : 'bg-white/5 border-white/10'"
          >
            <div class="flex items-start justify-between gap-3 mb-3">
              <div class="flex items-start gap-3 min-w-0">
                <span class="wyr-tag !static shrink-0 bg-volt text-ink">B</span>
                <p class="font-display font-bold text-base sm:text-lg leading-snug break-words min-w-0">{{ parsedOptions?.optionB || 'Option B' }}</p>
              </div>
              <span class="text-right shrink-0">
                <span class="block text-3xl sm:text-4xl font-display font-extrabold text-volt leading-none tabular-nums">{{ optionBPercentage }}%</span>
                <span class="text-xs text-paper/50 font-semibold">{{ optionBCount }} {{ optionBCount === 1 ? 'vote' : 'votes' }}</span>
              </span>
            </div>
            <div class="w-full bg-white/10 rounded-full h-2.5 sm:h-3 overflow-hidden">
              <div class="bg-volt h-full rounded-full transition-[width] duration-700" :style="{ width: optionBPercentage + '%' }"></div>
            </div>
            <!-- Public: Show who picked -->
            <div v-if="roomState.answerVisibility === 'public' && optionBVotes.length > 0" class="mt-3 flex flex-wrap gap-2">
              <span
                v-for="vote in optionBVotes"
                :key="vote.socketId || Math.random()"
                class="name-chip"
              >
                <span class="avatar is-volt w-6 h-6 text-[10px]">{{ (vote.nickname || 'Player').charAt(0).toUpperCase() }}</span>
                <span class="truncate">{{ vote.nickname || 'Player' }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Host Controls for Next Round -->
      <StickyActionBar v-if="isHost">
        <button
          @click="handleNext"
          :disabled="isLoading"
          class="btn btn-primary"
        >
          {{ isLoading ? 'Loading…' : 'Next question' }}
          <Icon :icon="isLoading ? 'svg-spinners:180-ring' : 'mdi:arrow-right'" class="w-5 h-5" />
        </button>
      </StickyActionBar>
      <WaitingForHost
        v-else
        :host-name="hostName"
        :multiplayer="multiplayer"
        message="Waiting for host to continue..."
      />
    </div>

    <!-- Game Started but No Question Yet -->
    <div v-else-if="roomState.gamePhase === 'playing' && !roomState.currentPrompt" class="space-y-4 sm:space-y-6">
      <div class="card-poster p-7 sm:p-10 text-center">
        <div class="relative mx-auto mb-5 w-16 h-16">
          <span class="absolute inset-0 rounded-full bg-hot/30 animate-ping" />
          <span class="relative grid place-items-center w-16 h-16 rounded-full bg-hot shadow-hard">
            <Icon icon="mdi:scale-balance" class="w-8 h-8 text-white" />
          </span>
        </div>
        <p class="text-2xl sm:text-3xl font-display font-extrabold mb-1.5">Game started</p>
        <p class="text-paper/55 text-sm sm:text-base">Waiting for the host to load the first question…</p>
      </div>

      <!-- Host: Load First Question -->
      <StickyActionBar v-if="isHost">
        <button
          @click="handleNext"
          :disabled="isLoading"
          class="btn btn-primary"
        >
          {{ isLoading ? 'Loading…' : 'Load first question' }}
          <Icon :icon="isLoading ? 'svg-spinners:180-ring' : 'mdi:arrow-right'" class="w-5 h-5" />
        </button>
      </StickyActionBar>
    </div>

    <!-- Waiting State -->
    <WaitingForHost
      v-else
      :host-name="hostName"
      :multiplayer="multiplayer"
    />

    <!-- Player List -->
    <MultiplayerPlayerList :players="roomState.players" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, type DeepReadonly } from 'vue'
import { Icon } from '@iconify/vue'
import { useRouter } from 'vue-router'
import { navigateTo } from '#app'
import WaitingForHost from './WaitingForHost.vue'
import MultiplayerGameHeader from './MultiplayerGameHeader.vue'
import MultiplayerPlayerList from './MultiplayerPlayerList.vue'
import { useMultiplayer, type RoomState } from '~/composables/useMultiplayer'
import { useMultiplayerVoting } from '~/composables/useMultiplayerVoting'
import { useMultiplayerQuestions, excludedIndicesForScope, makeScopedPromptKey } from '~/composables/useMultiplayerQuestions'
import { staggerReveal, punchScale } from '~/composables/useGameAnimations'

interface Props {
  roomState: DeepReadonly<RoomState>
  isHost: boolean
  multiplayer: ReturnType<typeof useMultiplayer>
}

const props = defineProps<Props>()
const router = useRouter()

// Use the multiplayer composable directly for reactivity
const multiplayer = props.multiplayer
const roomState = computed(() => multiplayer.roomState.value)
const isHost = computed(() => multiplayer.isHost.value)

const handleChangeGame = () => {
  if (!isHost.value) return
  multiplayer.endGame()
  navigateTo('/lobby')
}

const handleBackToLobby = () => {
  // If host, end the game first, otherwise just navigate
  if (isHost.value) {
    multiplayer.endGame()
  }
  // Navigate immediately - don't wait for socket response
  navigateTo('/lobby')
}

const isSubmitting = ref(false)

// Animation refs
const headerRowRef = ref<HTMLElement | null>(null)
const titleBlockRef = ref<HTMLElement | null>(null)

// Get host name
const hostName = computed(() => {
  const host = roomState.value.players.find((p: any) => p.isHost)
  return host?.nickname || 'Host'
})

const votes = computed(() => multiplayer.votes.value || [])

const parsedOptions = computed(() => {
  const prompt = roomState.value.currentPrompt
  if (!prompt) return null

  const text = prompt.text || prompt
  // Parse "Would you rather X or Y?" format
  const match = text.match(/Would you rather (.+?) or (.+?)\??$/i)
  if (match) {
    return {
      optionA: match[1].trim(),
      optionB: match[2].trim()
    }
  }

  // Fallback: split by " or "
  const parts = text.split(' or ')
  if (parts.length === 2) {
    return {
      optionA: parts[0].replace(/Would you rather /i, '').trim(),
      optionB: parts[1].trim()
    }
  }

  return null
})

const optionAVotes = computed(() => {
  return votes.value.filter((v: any) => v.vote === 'Option A')
})

const optionBVotes = computed(() => {
  return votes.value.filter((v: any) => v.vote === 'Option B')
})

const optionACount = computed(() => optionAVotes.value.length)
const optionBCount = computed(() => optionBVotes.value.length)

const totalVotes = computed(() => Math.max(votes.value.length, 1))
const optionAPercentage = computed(() => Math.round((optionACount.value / totalVotes.value) * 100))
const optionBPercentage = computed(() => Math.round((optionBCount.value / totalVotes.value) * 100))

const { hasVoted, myVote, submitVote: castVote } = useMultiplayerVoting(multiplayer)

const submitVote = async (vote: 'Option A' | 'Option B') => {
  if (isSubmitting.value || hasVoted.value) return

  // Set submitting immediately to prevent double clicks
  isSubmitting.value = true
  hasVoted.value = true
  myVote.value = vote

  try {
    castVote(vote)
  } catch (error) {
    console.error('Error submitting vote:', error)
    // Reset on error
    hasVoted.value = false
    myVote.value = null
  } finally {
    isSubmitting.value = false
  }
}

const handleVote = (vote: 'Option A' | 'Option B', evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  submitVote(vote)
}

const showResults = () => {
  if (!isHost.value) return
  multiplayer.showResults()
}

// Question tracker
let questionTracker: any = null

// Load questions from database
async function loadQuestions() {
  const response = await $fetch('/api/questions/group-game?gameType=WOULD_YOU_RATHER&limit=1000')
  const questions = response.questions || []
  const questionTexts = questions.map((q: any) => q.text || String(q))

  const { useWouldYouRatherTracker } = await import('~/composables/useQuestionTracker')
  questionTracker = useWouldYouRatherTracker(questionTexts)
  questionTracker.initializeTracker()
}

const { questionsLoading, isLoading, loadInitialQuestions, withHostLoading } = useMultiplayerQuestions(multiplayer)

const getNextQuestion = () => withHostLoading(async () => {
  if (!questionTracker) {
    await loadQuestions()
  }

  if (questionTracker) {
    const excluded = excludedIndicesForScope(roomState.value.usedPromptKeys, 'question')
    const result = questionTracker.getNextQuestion(excluded)
    multiplayer.nextRound({
      text: result.question,
      intensity: 2,
      promptKey: makeScopedPromptKey('question', result.index),
    })
    return result
  }
})

const handleSkipQuestion = () => withHostLoading(async () => {
  if (!questionTracker) {
    await loadQuestions()
  }

  if (questionTracker) {
    const excluded = excludedIndicesForScope(roomState.value.usedPromptKeys, 'question')
    const result = questionTracker.getNextQuestion(excluded)
    multiplayer.skipQuestion({
      text: result.question,
      intensity: 2,
      promptKey: makeScopedPromptKey('question', result.index),
    })
    return result
  }
})

const handleNext = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  getNextQuestion()
}

const handleSkip = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  handleSkipQuestion()
}

onMounted(() => {
  loadInitialQuestions(loadQuestions)
  nextTick(() => {
    staggerReveal([headerRowRef.value, titleBlockRef.value])
  })
})
</script>

<style scoped>
/* Large tappable vote cards. Buttons get a GSAP punchScale on click, so the
   hover lift uses the independent `translate` property, never `transform`. */
.vote-option {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  width: 100%;
  min-height: 9rem;
  padding: 1.25rem 0.85rem;
  border-radius: 1.5rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.25s ease, background-color 0.25s ease, box-shadow 0.3s ease, translate 0.35s var(--ease-spring);
}
.vote-option:not(:disabled):hover {
  translate: 0 -3px;
  border-color: rgba(255, 45, 111, 0.55);
  background: rgba(255, 45, 111, 0.08);
}
.vote-option.is-volt:not(:disabled):hover {
  border-color: rgba(255, 181, 71, 0.6);
  background: rgba(255, 181, 71, 0.08);
}
.vote-option.is-selected {
  border-color: var(--color-hot);
  background: rgba(255, 45, 111, 0.1);
  box-shadow: var(--glow-hot);
}
.vote-option:disabled:not(.is-selected) {
  opacity: 0.5;
  cursor: not-allowed;
}
.vote-option-icon {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-bottom: 0.25rem;
  border-radius: 999px;
  box-shadow: 0 10px 24px -10px rgba(0, 0, 0, 0.6);
}
.name-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  max-width: 100%;
  padding: 0.3rem 0.8rem 0.3rem 0.3rem;
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 0.875rem;
  font-weight: 600;
  color: rgba(247, 243, 255, 0.88);
}

.vote-option.is-volt.is-selected {
  border-color: var(--color-volt);
  background: rgba(255, 181, 71, 0.1);
  box-shadow: var(--glow-volt);
}
.vote-option.is-dimmed {
  opacity: 0.45;
}
.wyr-option {
  min-height: 170px;
  padding: 2.5rem 1.25rem 1.75rem;
}
@media (min-width: 640px) {
  .wyr-option {
    min-height: 220px;
  }
}
.wyr-tag {
  position: absolute;
  top: 1rem;
  left: 1rem;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 0.85rem;
}
.wyr-tag-sm {
  display: grid;
  place-items: center;
  width: 1.4rem;
  height: 1.4rem;
  border-radius: 999px;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 0.7rem;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
