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
        Never have I <span class="text-gradient">ever</span>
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
    <div v-if="roomState.gamePhase === 'playing' && roomState.currentPrompt" class="space-y-4 sm:space-y-6">
      <!-- Current Question -->
      <div ref="questionCardRef" class="card-face p-7 sm:p-10 md:p-12 min-h-[220px] flex flex-col items-center justify-center text-center">
        <div class="card-index card-index-tl text-hot">
          <Icon icon="mdi:thought-bubble" class="w-3.5 h-3.5" />Q
        </div>
        <div class="card-index card-index-br text-hot">
          <Icon icon="mdi:thought-bubble" class="w-3.5 h-3.5" />Q
        </div>
        <p class="text-sm sm:text-base font-display font-semibold text-paper/50 mb-2">Never have I ever…</p>
        <p class="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-snug px-1 sm:px-2 text-paper break-words">
          {{ roomState.currentPrompt?.text || roomState.currentPrompt }}
        </p>
      </div>

      <!-- Voting Options (if not voted yet) - Self-voting only -->
      <StickyActionBar v-if="!hasVoted">
        <div class="grid grid-cols-2 gap-3 sm:gap-4 w-full">
          <button
            @click="handleVote('I Have', $event)"
            :disabled="isSubmitting"
            class="vote-option is-volt"
          >
            <span class="vote-option-icon bg-volt text-ink">
              <Icon icon="mdi:check-bold" class="w-6 h-6" />
            </span>
            <span class="font-display font-extrabold text-lg sm:text-xl text-paper">I have</span>
            <span class="text-xs sm:text-sm text-paper/55">Yep, done that</span>
          </button>
          <button
            @click="handleVote('I Have Not', $event)"
            :disabled="isSubmitting"
            class="vote-option"
          >
            <span class="vote-option-icon bg-hot text-white">
              <Icon icon="mdi:close-thick" class="w-6 h-6" />
            </span>
            <span class="font-display font-extrabold text-lg sm:text-xl text-paper">I have not</span>
            <span class="text-xs sm:text-sm text-paper/55">Never done that</span>
          </button>
        </div>
      </StickyActionBar>

      <!-- Already Voted - Waiting for others -->
      <div v-else class="card-poster p-6 sm:p-8 text-center">
        <div class="relative mx-auto mb-5 w-16 h-16">
          <span class="absolute inset-0 rounded-full bg-aqua/25 animate-ping" />
          <span class="relative grid place-items-center w-16 h-16 rounded-full bg-hot shadow-hard">
            <Icon icon="mdi:check-bold" class="w-8 h-8 text-white" />
          </span>
        </div>
        <p class="text-xl sm:text-2xl font-display font-extrabold mb-1.5">Vote locked in</p>
        <p v-if="myVote" class="text-sm text-paper/55 mb-4">You said <span class="font-semibold text-gradient">{{ myVote === 'I Have' ? 'I have' : 'I have not' }}</span></p>
        <div class="max-w-xs mx-auto">
          <div class="flex items-center justify-between text-xs font-semibold text-paper/55 mb-2">
            <span>Waiting for others</span>
            <span class="font-display font-extrabold text-paper tabular-nums">{{ votes.length }} / {{ roomState.players.length }}</span>
          </div>
          <div class="h-2 bg-white/10 rounded-full overflow-hidden">
            <div class="h-full bg-hot rounded-full transition-[width] duration-500" :style="{ width: (roomState.players.length ? Math.min(100, (votes.length / roomState.players.length) * 100) : 0) + '%' }" />
          </div>
        </div>
      </div>

      <!-- Host: Skip Question Button - sticky once it's the only action left (post-vote) -->
      <StickyActionBar v-if="isHost && hasVoted">
        <button
          @click="handleSkip"
          :disabled="isLoading"
          class="btn btn-secondary"
        >
          <Icon :icon="isLoading ? 'svg-spinners:180-ring' : 'mdi:skip-next'" class="w-5 h-5 text-volt" />
          Skip question
        </button>
      </StickyActionBar>
      <div v-else-if="isHost">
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

    <!-- Results Phase - Auto-transitioned -->
    <div v-else-if="roomState.gamePhase === 'results'" class="space-y-4 sm:space-y-6">
      <div class="card-poster p-5 sm:p-8">
        <div class="text-center mb-5 sm:mb-7">
          <div class="eyebrow justify-center mb-2">The verdict</div>
          <h2 class="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Results</h2>
        </div>

        <div class="space-y-3 sm:space-y-4">
          <!-- I Have -->
          <div class="rounded-3xl bg-white/5 border border-white/10 p-4 sm:p-5">
            <div class="flex items-end justify-between gap-3 mb-3">
              <span class="flex items-center gap-2.5 min-w-0">
                <span class="grid place-items-center w-9 h-9 rounded-full bg-volt text-ink shrink-0">
                  <Icon icon="mdi:check-bold" class="w-5 h-5" />
                </span>
                <span class="font-display font-extrabold text-lg sm:text-xl">I have</span>
              </span>
              <span class="text-right shrink-0">
                <span class="block text-3xl sm:text-4xl font-display font-extrabold text-volt leading-none tabular-nums">{{ votes.length ? Math.round((iHaveCount / votes.length) * 100) : 0 }}%</span>
                <span class="text-xs text-paper/50 font-semibold">{{ iHaveCount }} {{ iHaveCount === 1 ? 'vote' : 'votes' }}</span>
              </span>
            </div>
            <div class="h-2.5 bg-white/10 rounded-full overflow-hidden">
              <div class="h-full bg-volt rounded-full transition-[width] duration-700" :style="{ width: (votes.length ? (iHaveCount / votes.length) * 100 : 0) + '%' }" />
            </div>
            <!-- Anonymous: show only totals, Public: show names -->
            <div v-if="roomState.answerVisibility === 'public' && iHaveVotes.length > 0" class="mt-4 flex flex-wrap gap-2">
              <span
                v-for="vote in iHaveVotes"
                :key="vote.socketId || Math.random()"
                class="name-chip"
              >
                <span class="avatar is-volt w-6 h-6 text-[10px]">{{ (vote.nickname || 'Player').charAt(0).toUpperCase() }}</span>
                <span class="truncate">{{ vote.nickname || 'Player' }}</span>
              </span>
            </div>
          </div>

          <!-- I Have Not -->
          <div class="rounded-3xl bg-white/5 border border-white/10 p-4 sm:p-5">
            <div class="flex items-end justify-between gap-3 mb-3">
              <span class="flex items-center gap-2.5 min-w-0">
                <span class="grid place-items-center w-9 h-9 rounded-full bg-hot text-white shrink-0">
                  <Icon icon="mdi:close-thick" class="w-5 h-5" />
                </span>
                <span class="font-display font-extrabold text-lg sm:text-xl">I have not</span>
              </span>
              <span class="text-right shrink-0">
                <span class="block text-3xl sm:text-4xl font-display font-extrabold text-hot leading-none tabular-nums">{{ votes.length ? Math.round((iHaveNotCount / votes.length) * 100) : 0 }}%</span>
                <span class="text-xs text-paper/50 font-semibold">{{ iHaveNotCount }} {{ iHaveNotCount === 1 ? 'vote' : 'votes' }}</span>
              </span>
            </div>
            <div class="h-2.5 bg-white/10 rounded-full overflow-hidden">
              <div class="h-full bg-hot rounded-full transition-[width] duration-700" :style="{ width: (votes.length ? (iHaveNotCount / votes.length) * 100 : 0) + '%' }" />
            </div>
            <!-- Anonymous: show only totals, Public: show names -->
            <div v-if="roomState.answerVisibility === 'public' && iHaveNotVotes.length > 0" class="mt-4 flex flex-wrap gap-2">
              <span
                v-for="vote in iHaveNotVotes"
                :key="vote.socketId || Math.random()"
                class="name-chip"
              >
                <span class="avatar w-6 h-6 text-[10px]">{{ (vote.nickname || 'Player').charAt(0).toUpperCase() }}</span>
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
            <Icon icon="mdi:thought-bubble" class="w-8 h-8 text-white" />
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
      v-else-if="roomState.gamePhase === 'lobby'"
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
const questionCardRef = ref<HTMLElement | null>(null)

const votes = computed(() => multiplayer.votes.value || [])

const iHaveVotes = computed(() => {
  return votes.value.filter((v: any) => v.vote === 'I Have')
})

const iHaveNotVotes = computed(() => {
  return votes.value.filter((v: any) => v.vote === 'I Have Not')
})

const iHaveCount = computed(() => iHaveVotes.value.length)
const iHaveNotCount = computed(() => iHaveNotVotes.value.length)

// Get host name
const hostName = computed(() => {
  const host = roomState.value.players.find((p: any) => p.isHost)
  return host?.nickname || 'Host'
})

const { hasVoted, myVote, submitVote: castVote } = useMultiplayerVoting(multiplayer)

const submitVote = async (vote: 'I Have' | 'I Have Not') => {
  if (isSubmitting.value || hasVoted.value) return

  // Set submitting immediately to prevent double clicks
  isSubmitting.value = true
  hasVoted.value = true
  myVote.value = vote

  try {
    // Submit vote - server will auto-transition to results when all players vote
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

const handleVote = (vote: 'I Have' | 'I Have Not', evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  submitVote(vote)
}

// Results are now auto-shown when all players vote, so this is no longer needed
// But keeping for backwards compatibility
const showResults = () => {
  if (!isHost.value) return
  multiplayer.showResults()
}

// Question tracker
let questionTracker: any = null

// Load questions from database
async function loadQuestions() {
  const response = await $fetch('/api/questions/group-game?gameType=NEVER_HAVE_I_EVER&limit=1000')
  const questions = response.questions || []
  const questionTexts = questions.map((q: any) => q.text || String(q))

  const { useNeverHaveIEverTracker } = await import('~/composables/useQuestionTracker')
  questionTracker = useNeverHaveIEverTracker(questionTexts)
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

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
