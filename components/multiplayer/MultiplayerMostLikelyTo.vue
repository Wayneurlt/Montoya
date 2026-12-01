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
        Most <span class="text-gradient">likely</span> to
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
      <div class="card-face p-7 sm:p-10 md:p-12 min-h-[220px] flex flex-col items-center justify-center text-center">
        <div class="card-index card-index-tl text-hot"><Icon icon="mdi:thought-bubble" class="w-3.5 h-3.5" />Q</div>
        <div class="card-index card-index-br text-hot"><Icon icon="mdi:thought-bubble" class="w-3.5 h-3.5" />Q</div>
        <p class="text-sm sm:text-base font-display font-semibold text-paper/50 mb-2">Who's most likely to…</p>
        <p class="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-snug px-1 sm:px-2 text-paper break-words">
          {{ roomState.currentPrompt?.text || roomState.currentPrompt }}
        </p>
      </div>

      <!-- Voting Options (if not voted yet) - Players can vote for themselves -->
      <div v-if="!hasVoted" class="card-poster p-4 sm:p-6">
        <h3 class="eyebrow justify-center w-full mb-4">Cast your vote</h3>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <button
            v-for="player in roomState.players"
            :key="player.socketId"
            @click="handleVote(player.socketId, $event)"
            :disabled="isSubmitting"
            class="vote-option !min-h-[8rem] !gap-2"
            :class="{ 'is-selected': myVote === player.socketId }"
          >
            <span class="avatar w-12 h-12 sm:w-14 sm:h-14 text-lg sm:text-xl" :class="player.isHost ? 'is-volt' : 'is-iris'">
              {{ player.nickname.charAt(0).toUpperCase() }}
            </span>
            <span class="flex items-center justify-center gap-1 max-w-full font-display font-bold text-sm sm:text-base text-paper">
              <span class="truncate">{{ player.nickname }}</span>
              <Icon v-if="player.isHost" icon="mdi:crown" class="w-3.5 h-3.5 text-volt flex-shrink-0" />
            </span>
          </button>
        </div>
      </div>

      <!-- Already Voted -->
      <div v-else class="card-poster p-6 sm:p-8 text-center">
        <div class="relative mx-auto mb-5 w-16 h-16">
          <span class="absolute inset-0 rounded-full bg-aqua/25 animate-ping" />
          <span class="avatar relative w-16 h-16 text-2xl">
            {{ (votedForPlayer?.nickname || '?').charAt(0).toUpperCase() }}
          </span>
        </div>
        <p class="text-xl sm:text-2xl font-display font-extrabold break-words">
          You voted for <span class="text-gradient">{{ votedForPlayer?.nickname || 'someone' }}</span>
        </p>
        <p class="flex items-center justify-center gap-2 text-sm text-paper/55 mt-2">
          <span class="live-dot" />
          Waiting for others…
        </p>
      </div>

      <!-- Live Vote Count -->
      <div v-if="votes.length > 0" class="card-poster p-4 sm:p-5">
        <div class="flex items-center justify-between gap-2 mb-4">
          <h3 class="eyebrow">Live results</h3>
          <span class="text-xs font-semibold text-paper/55 tabular-nums">
            <span class="font-display font-extrabold text-paper">{{ votes.length }} / {{ roomState.players.length }}</span> voted
          </span>
        </div>
        <div class="space-y-3">
          <div
            v-for="player in roomState.players"
            :key="player.socketId"
          >
            <div class="flex items-center justify-between gap-3 mb-1.5">
              <span class="flex items-center gap-2 min-w-0">
                <span class="avatar is-iris w-6 h-6 text-[10px]">{{ player.nickname.charAt(0).toUpperCase() }}</span>
                <span class="text-sm font-semibold truncate">{{ player.nickname }}</span>
              </span>
              <span class="text-sm font-display font-extrabold text-hot tabular-nums shrink-0">{{ getVoteCount(player.socketId) }} {{ getVoteCount(player.socketId) === 1 ? 'vote' : 'votes' }}</span>
            </div>
            <div class="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div class="h-full bg-hot rounded-full transition-[width] duration-500" :style="{ width: (getVoteCount(player.socketId) / Math.max(votes.length, 1)) * 100 + '%' }" />
            </div>
          </div>
        </div>
      </div>

      <!-- Host: Skip Question Button -->
      <StickyActionBar v-if="isHost">
        <button
          @click="handleSkip"
          :disabled="isLoading"
          class="btn btn-secondary"
        >
          <Icon :icon="isLoading ? 'svg-spinners:180-ring' : 'mdi:skip-next'" class="w-5 h-5 text-volt" />
          Skip question
        </button>
      </StickyActionBar>
    </div>

    <!-- Results Phase - Reveal with Animation -->
    <div v-else-if="roomState.gamePhase === 'results'" class="space-y-4 sm:space-y-6">
      <div class="card-poster p-5 sm:p-8">
        <div class="text-center mb-5 sm:mb-6">
          <div class="eyebrow justify-center mb-2">The room has spoken</div>
          <h2 class="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">Results</h2>
        </div>

        <!-- Winner Highlight -->
        <div v-if="winner" ref="winnerRef" class="card-face is-volt p-6 sm:p-8 mb-5 text-center">
          <div class="relative mx-auto mb-4 w-20 h-20">
            <span class="avatar is-volt w-20 h-20 text-3xl">{{ winner.nickname.charAt(0).toUpperCase() }}</span>
            <span class="absolute -top-2 -right-2 grid place-items-center w-9 h-9 rounded-full bg-volt text-ink shadow-hard">
              <Icon icon="mdi:trophy" class="w-5 h-5" />
            </span>
          </div>
          <p class="text-3xl sm:text-4xl font-display font-extrabold tracking-tight mb-1 break-words">{{ winner.nickname }}</p>
          <p class="text-base sm:text-lg font-display font-bold text-volt">Wins with {{ winner.votes }} {{ winner.votes === 1 ? 'vote' : 'votes' }}</p>
        </div>

        <!-- All Results with Vote Distribution -->
        <div class="space-y-3">
          <div
            v-for="(player, index) in sortedPlayers"
            :key="player.socketId"
            :class="[
              'rounded-3xl p-4 transition-colors duration-500',
              player.socketId === winner?.socketId
                ? 'bg-volt/10 border border-volt/50'
                : 'bg-white/5 border border-white/10'
            ]"
          >
            <div class="flex items-center justify-between gap-3 mb-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-5 text-center text-xs font-display font-extrabold text-paper/40 shrink-0">{{ index + 1 }}</span>
                <span class="avatar w-9 h-9 sm:w-10 sm:h-10 text-sm" :class="player.socketId === winner?.socketId ? 'is-volt' : 'is-iris'">
                  {{ player.nickname.charAt(0).toUpperCase() }}
                </span>
                <span class="font-display font-bold truncate">{{ player.nickname }}</span>
                <Icon v-if="player.isHost" icon="mdi:crown" class="w-4 h-4 text-volt shrink-0" />
              </div>
              <span class="text-right shrink-0">
                <span class="block text-2xl sm:text-3xl font-display font-extrabold leading-none tabular-nums" :class="player.socketId === winner?.socketId ? 'text-volt' : 'text-hot'">{{ Math.round((player.votes / totalVotes) * 100) }}%</span>
                <span class="text-xs text-paper/50 font-semibold">{{ player.votes }} {{ player.votes === 1 ? 'vote' : 'votes' }}</span>
              </span>
            </div>

            <!-- Vote Bar -->
            <div class="w-full bg-white/10 rounded-full h-2.5 sm:h-3 overflow-hidden">
              <div
                class="h-full rounded-full transition-[width] duration-1000 ease-out"
                :class="player.socketId === winner?.socketId ? 'bg-volt' : 'bg-hot'"
                :style="{ width: (player.votes / totalVotes) * 100 + '%' }"
              ></div>
            </div>

            <!-- Who voted (if public) -->
            <div v-if="roomState.answerVisibility === 'public' && player.voters.length > 0" class="mt-3 flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-paper/45">Voted by</span>
              <span
                v-for="(v, vi) in player.voters"
                :key="v.socketId || vi"
                class="name-chip"
              >
                <span class="avatar is-iris w-6 h-6 text-[10px]">{{ (v.nickname || 'Player').charAt(0).toUpperCase() }}</span>
                <span class="truncate">{{ v.nickname || 'Player' }}</span>
              </span>
            </div>
            <!-- Anonymous: only show vote count (already shown above) -->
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
            <Icon icon="mdi:account-group" class="w-8 h-8 text-white" />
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
import { ref, computed, onMounted, watch, nextTick, type DeepReadonly } from 'vue'
import { Icon } from '@iconify/vue'
import { useRouter } from 'vue-router'
import { navigateTo } from '#app'
import WaitingForHost from './WaitingForHost.vue'
import MultiplayerGameHeader from './MultiplayerGameHeader.vue'
import MultiplayerPlayerList from './MultiplayerPlayerList.vue'
import { useMultiplayer, type RoomState } from '~/composables/useMultiplayer'
import { useMultiplayerVoting } from '~/composables/useMultiplayerVoting'
import { useMultiplayerQuestions, excludedIndicesForScope, makeScopedPromptKey } from '~/composables/useMultiplayerQuestions'
import { staggerReveal, punchScale, celebrateBurst } from '~/composables/useGameAnimations'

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
  // If host, end the game first (matches every other multiplayer game),
  // otherwise just navigate.
  if (isHost.value) {
    multiplayer.endGame()
  }
  navigateTo('/lobby')
}

const isSubmitting = ref(false)

// Animation refs
const headerRowRef = ref<HTMLElement | null>(null)
const titleBlockRef = ref<HTMLElement | null>(null)
const winnerRef = ref<HTMLElement | null>(null)

// Get host name
const hostName = computed(() => {
  const host = roomState.value.players.find((p: any) => p.isHost)
  return host?.nickname || 'Host'
})

const votes = computed(() => multiplayer.votes.value || [])

// Get vote count for a player
const getVoteCount = (socketId: string) => {
  return votes.value.filter((v: any) => v.vote === socketId).length
}

// Calculate results
const sortedPlayers = computed(() => {
  return roomState.value.players.map((player: any) => {
    const playerVotes = votes.value.filter((v: any) => v.vote === player.socketId)
    return {
      ...player,
      votes: playerVotes.length,
      // Public: show who voted, Anonymous: empty array
      voters: roomState.value.answerVisibility === 'public'
        ? playerVotes.map((v: any) => ({ nickname: v.nickname, socketId: v.socketId }))
        : []
    }
  }).sort((a: any, b: any) => b.votes - a.votes)
})

const winner = computed(() => {
  const sorted = sortedPlayers.value
  return sorted.length > 0 && sorted[0].votes > 0 ? sorted[0] : null
})

const totalVotes = computed(() => {
  return Math.max(votes.value.length, 1)
})

const { hasVoted, myVote, submitVote: castVote } = useMultiplayerVoting(multiplayer)

// Find the player we voted for, derived from myVote
const votedForPlayer = computed(() => {
  if (!myVote.value) return null
  return roomState.value.players.find((p: any) => p.socketId === myVote.value) || null
})

const submitVote = async (playerSocketId: string) => {
  if (isSubmitting.value || hasVoted.value) return

  // Set submitting immediately to prevent double clicks
  isSubmitting.value = true
  hasVoted.value = true
  myVote.value = playerSocketId

  try {
    castVote(playerSocketId)
  } catch (error) {
    console.error('Error submitting vote:', error)
    // Reset on error
    hasVoted.value = false
    myVote.value = null
  } finally {
    isSubmitting.value = false
  }
}

const handleVote = (playerSocketId: string, evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  submitVote(playerSocketId)
}

const showResults = () => {
  if (!isHost.value) return
  multiplayer.showResults()
}

// Question tracker
let questionTracker: any = null

// Load questions from database
async function loadQuestions() {
  const response = await $fetch('/api/questions/group-game?gameType=MOST_LIKELY_TO&limit=1000')
  const questions = response.questions || []
  const questionTexts = questions.map((q: any) => q.text || String(q))

  const { useMostLikelyToTracker } = await import('~/composables/useQuestionTracker')
  questionTracker = useMostLikelyToTracker(questionTexts)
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

// Celebrate with a GSAP particle burst instead of CSS confetti emoji when a
// winner is revealed.
watch(winner, async (newWinner, oldWinner) => {
  if (newWinner && !oldWinner) {
    await nextTick()
    celebrateBurst(winnerRef.value)
  }
})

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
