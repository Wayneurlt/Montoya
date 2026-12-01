<template>
  <div class="max-w-3xl mx-auto relative z-10 pt-2 sm:pt-4 md:pt-6 lg:pt-8 pb-4 sm:pb-6">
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
    <div ref="titleBlockRef" class="text-center mb-5 sm:mb-7 md:mb-8">
      <div class="eyebrow justify-center mb-2 sm:mb-3">Multiplayer</div>
      <h1 class="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-none mb-3 text-paper">
        Truth <span class="text-gradient">or</span> Dare
      </h1>
      <span class="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-xs font-semibold text-paper/65">
        <Icon :icon="roomState.answerVisibility === 'anonymous' ? 'mdi:incognito' : 'mdi:eye-outline'" class="w-3.5 h-3.5 text-iris" />
        {{ roomState.answerVisibility === 'anonymous' ? 'Anonymous mode' : 'Public mode' }}
      </span>
    </div>

    <!-- Turn Indicator - always show whose turn when playing -->
    <div v-if="roomState.gamePhase === 'playing'" class="mb-4 sm:mb-6">
      <TurnIndicator v-if="currentPlayer" :current-player="currentPlayer" />
      <div v-else class="card-poster p-4 sm:p-5 text-center flex items-center justify-center gap-2.5">
        <Icon icon="svg-spinners:3-dots-fade" class="w-5 h-5 text-hot" />
        <p class="text-paper/60 text-sm sm:text-base">Waiting to see whose turn…</p>
      </div>
    </div>

    <!-- Intensity Mode (Host Only): two full choices, not a slim switch -->
    <div v-if="isHost" class="mb-4 sm:mb-5 md:mb-6 grid grid-cols-2 gap-3">
      <button
        @click="setSpicyMode(false, $event)"
        class="mode-card"
        :class="{ 'is-active': !isSpicyMode }"
      >
        <Icon icon="mdi:emoticon-happy-outline" class="w-6 h-6 sm:w-7 sm:h-7" />
        <span class="mode-card-title">Normal</span>
        <span class="mode-card-desc">Mild and playful questions</span>
        <Icon icon="mdi:check-circle" class="mode-card-check" />
      </button>
      <button
        @click="setSpicyMode(true, $event)"
        class="mode-card is-volt"
        :class="{ 'is-active': isSpicyMode }"
      >
        <Icon icon="mdi:fire" class="w-6 h-6 sm:w-7 sm:h-7" />
        <span class="mode-card-title">Spicy</span>
        <span class="mode-card-desc">Hot and steamy questions</span>
        <Icon icon="mdi:check-circle" class="mode-card-check" />
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="questionsLoading" class="mb-4 sm:mb-6 glass rounded-2xl p-4 text-center">
      <div class="flex items-center justify-center gap-3">
        <Icon icon="svg-spinners:180-ring" class="w-5 h-5 text-hot" />
        <span class="font-medium text-paper/75 text-sm sm:text-base">Shuffling the deck…</span>
      </div>
    </div>

    <!-- The table: a Truth deck and a Dare deck on every device. The host
         draws; when the round arrives from the server every client flies the
         top card of the matching deck face-up into the play slot, and sends it
         back under its deck when the round ends. -->
    <div ref="flipStageRef" class="mb-4 sm:mb-6">
      <div class="grid grid-cols-2 gap-5 sm:gap-8 max-w-[290px] sm:max-w-sm mx-auto">
        <div class="text-center">
          <CardDeck
            ref="truthDeckRef"
            tone="hot"
            label="Truth"
            index="T"
            icon="mdi:chat-question"
            :disabled="deckLocked"
            :dim="!!tableCard && cardFlipped"
            @draw="handleDraw('TRUTH', $event)"
          />
        </div>
        <div class="text-center">
          <CardDeck
            ref="dareDeckRef"
            tone="volt"
            label="Dare"
            index="D"
            icon="mdi:fire"
            :disabled="deckLocked"
            :dim="!!tableCard && cardFlipped"
            @draw="handleDraw('DARE', $event)"
          />
        </div>
      </div>
      <p v-if="isHost && !tableCard" class="mt-4 text-center text-sm text-paper/45">
        <template v-if="isDrawing">Dealing…</template>
        <template v-else>Tap a deck to draw a card</template>
      </p>

      <!-- Play slot: the real card. Hidden while a FlyingCard is landing on
           it or carrying it away, so the hand-off is seamless. -->
      <div
        v-if="tableCard"
        ref="playSlotRef"
        class="max-w-md mx-auto mt-6 sm:mt-7"
        :style="{ visibility: cardFlipped ? 'visible' : 'hidden' }"
      >
        <div
          class="card-face p-6 sm:p-8 md:p-10 min-h-[240px] flex items-center justify-center"
          :class="{ 'is-volt': tableCard.type === 'DARE' }"
        >
          <div class="card-index card-index-tl" :class="tableCard.type === 'DARE' ? 'text-volt' : 'text-hot'">
            <Icon :icon="tableCard.type === 'DARE' ? 'mdi:fire' : 'mdi:chat-question'" class="w-3.5 h-3.5" />
            {{ tableCard.type === 'DARE' ? 'D' : 'T' }}
          </div>
          <div class="card-index card-index-br" :class="tableCard.type === 'DARE' ? 'text-volt' : 'text-hot'">
            <Icon :icon="tableCard.type === 'DARE' ? 'mdi:fire' : 'mdi:chat-question'" class="w-3.5 h-3.5" />
            {{ tableCard.type === 'DARE' ? 'D' : 'T' }}
          </div>

          <div class="text-center w-full">
            <!-- Type Badge -->
            <div class="mb-4 sm:mb-6 flex justify-center">
              <div
                ref="typeBadgeRef"
                class="badge-stamp px-5 sm:px-6 py-2.5 sm:py-3 text-base sm:text-lg"
                :class="tableCard.type === 'DARE' ? 'bg-volt text-ink' : 'bg-hot text-paper'"
              >
                <Icon :icon="tableCard.type === 'DARE' ? 'mdi:fire' : 'mdi:chat-question'" class="w-5 h-5 sm:w-6 sm:h-6" />
                {{ tableCard.type === 'DARE' ? 'DARE' : 'TRUTH' }}
              </div>
            </div>

            <!-- Question Text (only the host + the player on turn receive it) -->
            <p
              v-if="tableCard.text"
              ref="questionTextRef"
              class="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight mb-5 sm:mb-6 leading-snug px-1 sm:px-2 text-paper break-words"
            >
              {{ tableCard.text }}
            </p>
            <p
              v-else
              class="flex items-center justify-center gap-2 font-display text-lg sm:text-xl font-bold mb-5 sm:mb-6 leading-snug px-1 sm:px-2 text-paper/60 break-words"
            >
              <template v-if="canReadTableCard">
                <Icon icon="svg-spinners:3-dots-fade" class="w-5 h-5 shrink-0" />
                Revealing…
              </template>
              <template v-else>
                <Icon icon="mdi:eye-off-outline" class="w-5 h-5 shrink-0" />
                Only {{ tableCard.player?.nickname || 'the player' }} can read this one
              </template>
            </p>

            <!-- Target Player (for Dares) -->
            <div v-if="tableCard.target" class="inline-flex items-center gap-2.5 max-w-full rounded-2xl bg-white/5 border border-white/10 pl-2 pr-4 py-2">
              <span class="avatar is-volt w-8 h-8 text-xs">{{ tableCard.target.nickname?.charAt(0)?.toUpperCase() }}</span>
              <span class="text-sm sm:text-base font-semibold text-paper truncate">
                <span class="text-paper/50 font-medium">To</span> {{ tableCard.target.nickname }}
              </span>
              <Icon icon="mdi:account-arrow-right" class="w-4 h-4 text-volt shrink-0" />
            </div>
          </div>
        </div>
      </div>
    </div>
    <FlyingCard ref="flyerRef" />

    <!-- Hesitation Timer -->
    <div v-if="tableCard && cardFlipped" ref="timerBlockRef" class="card-poster p-4 sm:p-5 mb-4 sm:mb-6">
      <div class="flex justify-between items-center mb-3">
        <div class="flex items-center gap-2.5">
          <span class="grid place-items-center w-8 h-8 rounded-full bg-white/5 border border-white/10">
            <Icon icon="mdi:timer-sand" class="w-4 h-4 text-volt" />
          </span>
          <span class="eyebrow !text-[10px]">Hesitation timer</span>
        </div>
        <span
          ref="timerNumberRef"
          class="font-extrabold font-display text-2xl sm:text-3xl tabular-nums"
          :class="hesitationTime <= 10 ? 'text-wine' : 'text-volt'"
        >
          {{ Math.floor(hesitationTime / 60) }}:{{ String(Math.floor(hesitationTime % 60)).padStart(2, '0') }}
        </span>
      </div>
      <div class="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
        <div
          class="h-full rounded-full transition-all duration-1000 ease-linear"
          :class="hesitationTime <= 10 ? 'bg-hot' : 'bg-volt'"
          :style="{ width: hesitationPercent + '%' }"
        ></div>
      </div>
    </div>

    <!-- Action Buttons (Host only - host marks completed/failed) -->
    <StickyActionBar v-if="tableCard && cardFlipped && isHost">
      <div class="grid grid-cols-2 gap-3 sm:gap-4 w-full">
        <button
          @click="handleComplete"
          class="btn btn-primary is-volt"
        >
          <Icon icon="mdi:check-bold" class="w-5 h-5 sm:w-6 sm:h-6" />
          Completed
        </button>
        <button
          @click="handleFail"
          class="btn btn-primary"
        >
          <Icon icon="mdi:close-thick" class="w-5 h-5 sm:w-6 sm:h-6" />
          Failed
        </button>
      </div>
    </StickyActionBar>
    <p v-else-if="tableCard && cardFlipped && !isHost" class="flex items-center justify-center gap-2 text-center text-paper/55 text-sm mb-4">
      <span class="live-dot !bg-volt" />
      Waiting for the host to call it — completed or failed
    </p>

    <!-- Waiting for Host -->
    <WaitingForHost
      v-if="roomState.gamePhase === 'playing' && !roomState.currentPrompt && !isHost"
      :host-name="hostName"
      :multiplayer="props.multiplayer"
    />
    <div v-else-if="roomState.gamePhase === 'playing' && (!roomState.currentPrompt || !roomState.currentPrompt.text) && isHost" class="card-poster p-6 sm:p-8 mb-4 sm:mb-6 text-center">
      <span class="grid place-items-center w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-full bg-hot shadow-hard">
        <Icon icon="mdi:cards" class="w-7 h-7 sm:w-8 sm:h-8 text-white" />
      </span>
      <p class="text-lg sm:text-xl font-display font-extrabold">{{ roomState.currentPrompt?.player?.nickname ? `Waiting for ${roomState.currentPrompt.player.nickname} to receive their question…` : 'Draw a card to start' }}</p>
      <p v-if="!roomState.currentPrompt?.player?.nickname" class="text-sm text-paper/55 mt-1.5">Pick truth or dare above — everyone sees it flip.</p>
    </div>

    <!-- Host Controls -->
    <div v-if="isHost" class="card-poster p-4 sm:p-5 md:p-6 space-y-3">
      <h3 class="eyebrow mb-1">
        <Icon icon="mdi:crown" class="w-4 h-4 text-volt" />
        Host controls
      </h3>

      <div class="grid gap-3" :class="roomState.currentPrompt ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'">
        <button
          @click="handleRandomDraw"
          :disabled="isDrawing"
          class="btn btn-secondary"
        >
          <Icon :icon="isDrawing ? 'svg-spinners:180-ring' : 'mdi:dice-multiple'" class="w-5 h-5 text-hot" />
          {{ isDrawing ? 'Drawing…' : 'Random card' }}
        </button>

        <button
          v-if="roomState.currentPrompt"
          @click="handleSkip"
          class="btn btn-secondary"
        >
          <Icon icon="mdi:skip-next" class="w-5 h-5 text-volt" />
          Skip question
        </button>
      </div>
    </div>

    <!-- Player List -->
    <MultiplayerPlayerList :players="roomState.players" :current-turn-socket-id="currentPlayer?.socketId" />
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, onMounted, onBeforeUnmount, watch, nextTick, type DeepReadonly } from 'vue'
import { Icon } from '@iconify/vue'
import { useRouter } from 'vue-router'
import gsap from 'gsap'
import { navigateTo } from '#app'
import TurnIndicator from './TurnIndicator.vue'
import WaitingForHost from './WaitingForHost.vue'
import MultiplayerGameHeader from './MultiplayerGameHeader.vue'
import MultiplayerPlayerList from './MultiplayerPlayerList.vue'
import CardDeck from '../CardDeck.vue'
import FlyingCard from '../FlyingCard.vue'
import { useMultiplayer, type RoomState } from '~/composables/useMultiplayer'
import { useMultiplayerQuestions, excludedIndicesForScope, makeScopedPromptKey } from '~/composables/useMultiplayerQuestions'
import { staggerReveal, punchScale, tickPulse, shake, celebrateBurst } from '~/composables/useGameAnimations'

interface Props {
  roomState: DeepReadonly<RoomState>
  isHost: boolean
  multiplayer: ReturnType<typeof useMultiplayer>
}

const props = defineProps<Props>()
const router = useRouter()

// Use the multiplayer composable's isHost directly for reactivity
const isHost = computed(() => props.multiplayer.isHost.value)

const handleChangeGame = () => {
  if (!isHost.value) return
  props.multiplayer.endGame()
  // Use navigateTo for better navigation handling
  navigateTo('/lobby')
}

const handleBackToLobby = () => {
  // If host, end the game first, otherwise just navigate
  if (isHost.value) {
    props.multiplayer.endGame()
  }
  // Navigate immediately - don't wait for socket response
  navigateTo('/lobby')
}

// Identity of a round on the table. Turn-based rounds carry a server
// promptId; anything else falls back to its content.
function cardIdOf(p: any): string | null {
  if (!p) return null
  if (p.promptId) return String(p.promptId)
  return `${p.type ?? ''}|${p.promptKey ?? ''}|${p.text ?? ''}`
}

const isSpicyMode = ref(false)
const isDrawing = ref(false)
// The card on the table: which round it is, and the last data we saw for it
// (kept so the face stays intact while it flies back after the round clears).
// A prompt already in play when we mount (reconnect) is shown statically.
const tableCardId = ref<string | null>(cardIdOf(props.roomState.currentPrompt))
const tableSnapshot = shallowRef<any>(props.roomState.currentPrompt ?? null)
// Is the real card visible in the play slot (false while a flyer covers it).
const cardFlipped = ref(!!props.roomState.currentPrompt)
const tableBusy = ref(false)
const selectedCardType = ref<'TRUTH' | 'DARE' | ''>('')
const hesitationTime = ref(60) // 1 minute in seconds
const hesitationTimer = ref<number | null>(null)
const hesitationPercent = ref(100)

// Live prompt when it's the card on the table (so late-arriving text shows),
// else the snapshot of the card still on its way back to the deck.
const tableCard = computed<any>(() => {
  if (!tableCardId.value) return null
  const live = props.roomState.currentPrompt
  if (live && cardIdOf(live) === tableCardId.value) return live
  return tableSnapshot.value
})

// Only the host and the player on turn ever receive the question text.
const canReadTableCard = computed(() => {
  if (isHost.value) return true
  const mine = props.multiplayer.myPlayer.value?.socketId
  return !!mine && mine === tableCard.value?.player?.socketId
})

// Only the host draws, one card at a time.
const deckLocked = computed(() =>
  !isHost.value || questionsLoading.value || isDrawing.value || tableBusy.value || !!tableCardId.value
)

// Animation refs
const headerRowRef = ref<HTMLElement | null>(null)
const titleBlockRef = ref<HTMLElement | null>(null)
const flipStageRef = ref<HTMLElement | null>(null)
// Card table
const truthDeckRef = ref<any>(null)
const dareDeckRef = ref<any>(null)
const playSlotRef = ref<HTMLElement | null>(null)
const flyerRef = ref<any>(null)
const deckFor = (type: any) => (type === 'DARE' ? dareDeckRef.value : truthDeckRef.value)
const timerBlockRef = ref<HTMLElement | null>(null)
const timerNumberRef = ref<HTMLElement | null>(null)
const typeBadgeRef = ref<HTMLElement | null>(null)
const questionTextRef = ref<HTMLElement | null>(null)

const { questionsLoading, loadInitialQuestions, notifyIfRepeat } = useMultiplayerQuestions(props.multiplayer)

// Question trackers (same as single-player)
let normalTruthTracker: any = null
let spicyTruthTracker: any = null
let normalDareTracker: any = null
let spicyDareTracker: any = null

// Load questions from database (same as single-player)
async function loadQuestions() {
  const truthResponse = await $fetch('/api/questions/truth-or-dare?type=TRUTH&limit=1000')
  const dareResponse = await $fetch('/api/questions/truth-or-dare?type=DARE&limit=1000')

  const allTruthQuestions = truthResponse.questions || []
  const allDareQuestions = dareResponse.questions || []

  const normalTruths = allTruthQuestions
    .filter((q: any) => {
      const intensity = q.intensity ?? 2
      return intensity <= 3
    })
    .map((q: any) => q.text || String(q))

  const spicyTruths = allTruthQuestions
    .filter((q: any) => {
      const intensity = q.intensity ?? 2
      return intensity >= 4
    })
    .map((q: any) => q.text || String(q))

  const normalDares = allDareQuestions
    .filter((q: any) => {
      const intensity = q.intensity ?? 2
      return intensity <= 3
    })
    .map((q: any) => q.text || String(q))

  const spicyDares = allDareQuestions
    .filter((q: any) => {
      const intensity = q.intensity ?? 2
      return intensity >= 4
    })
    .map((q: any) => q.text || String(q))

  // Use trackers (import from composables if available, or create simple ones)
  const { useTruthTracker, useDareTracker } = await import('~/composables/useQuestionTracker')

  normalTruthTracker = useTruthTracker(normalTruths.length > 0 ? normalTruths : (spicyTruths.length > 0 ? spicyTruths : []), false)
  spicyTruthTracker = useTruthTracker(spicyTruths.length > 0 ? spicyTruths : (normalTruths.length > 0 ? normalTruths : []), true)
  normalDareTracker = useDareTracker(normalDares.length > 0 ? normalDares : (spicyDares.length > 0 ? spicyDares : []), false)
  spicyDareTracker = useDareTracker(spicyDares.length > 0 ? spicyDares : (normalDares.length > 0 ? normalDares : []), true)

  normalTruthTracker.initializeTracker()
  spicyTruthTracker.initializeTracker()
  normalDareTracker.initializeTracker()
  spicyDareTracker.initializeTracker()

  console.log('✅ Questions loaded:', {
    normalTruths: normalTruths.length,
    spicyTruths: spicyTruths.length,
    normalDares: normalDares.length,
    spicyDares: spicyDares.length,
  })
}

// Get random question (same logic as single-player), plus a room-scoped
// promptKey so the server can track it across a host handoff.
const getRandomQuestion = (type: 'TRUTH' | 'DARE') => {
  let tracker

  const scope = `${type}_${isSpicyMode.value ? 'spicy' : 'normal'}`
  if (type === 'TRUTH') {
    tracker = isSpicyMode.value ? spicyTruthTracker : normalTruthTracker
  } else {
    tracker = isSpicyMode.value ? spicyDareTracker : normalDareTracker
  }

  if (!tracker) {
    return { text: 'Questions are loading... Please try again in a moment.', promptKey: undefined as string | undefined }
  }

  const excluded = excludedIndicesForScope(props.roomState.usedPromptKeys, scope)
  const result = tracker.getNextQuestion(excluded)
  notifyIfRepeat(result)
  return { text: result.question, promptKey: makeScopedPromptKey(scope, result.index) }
}

// Who is up now: from current card, or from server's nextUpPlayer (before host draws)
const currentPlayer = computed(() => {
  if (props.roomState.currentPrompt?.player) {
    return props.roomState.currentPrompt.player
  }
  const next = props.roomState.nextUpPlayer
  if (next) {
    return { socketId: next.socketId, nickname: next.nickname }
  }
  return null
})

// Track who just had their turn so we advance to the next player
const lastTurnPlayerId = ref<string | null>(null)

// Return the player after the given socketId in the list (round-robin), or first if not found
function getNextPlayerAfter(afterSocketId: string | null): { socketId: string; nickname: string; gender?: string } | null {
  const players = props.roomState.players
  if (!players?.length) return null
  const list = players.filter((p: any) => p.connected !== false).length ? players.filter((p: any) => p.connected !== false) : players
  if (!list.length) return null
  if (!afterSocketId) return { socketId: list[0].socketId, nickname: list[0].nickname, gender: list[0].gender }
  const idx = list.findIndex((p: any) => p.socketId === afterSocketId)
  if (idx === -1) return { socketId: list[0].socketId, nickname: list[0].nickname, gender: list[0].gender }
  const next = list[(idx + 1) % list.length]
  return { socketId: next.socketId, nickname: next.nickname, gender: next.gender }
}

// Who should do the next turn (for assigning when host draws a new card)
function getPlayerForTurn(): { socketId: string; nickname: string; gender?: string } | null {
  const players = props.roomState.players
  if (!players?.length) return null
  return getNextPlayerAfter(lastTurnPlayerId.value)
}

// Get host name
const hostName = computed(() => {
  const host = props.roomState.players.find((p: any) => p.isHost)
  return host?.nickname || 'Host'
})

// Get random target player (for Dares), excluding the given player for this turn
function getRandomTarget(forPlayer: { socketId: string } | null) {
  const players = props.roomState.players
  if (!players || players.length <= 1) return null
  const current = forPlayer || currentPlayer.value
  const otherPlayers = players.filter((p: any) => p.socketId !== current?.socketId)
  if (otherPlayers.length === 0) return null
  const randomIndex = Math.floor(Math.random() * otherPlayers.length)
  return otherPlayers[randomIndex]
}

// Draw card
const drawCard = async (type: 'TRUTH' | 'DARE') => {
  if (isDrawing.value || !props.isHost) return

  isDrawing.value = true
  selectedCardType.value = type

  const { text: content, promptKey } = getRandomQuestion(type)
  const player = currentPlayer.value
    ? { socketId: currentPlayer.value.socketId, nickname: currentPlayer.value.nickname, gender: (props.roomState.players.find((p: any) => p.socketId === currentPlayer.value?.socketId) as any)?.gender }
    : getPlayerForTurn()

  // For Dares, optionally assign a target player (different from who does the dare)
  let target = null
  if (type === 'DARE' && props.roomState.players.length > 1) {
    target = getRandomTarget(player)
  }

  // Update game state with player assignment (always send who must answer/do the dare)
  props.multiplayer.nextRound({
    type: type,
    text: content,
    promptKey,
    player: player ? {
      socketId: player.socketId,
      nickname: player.nickname,
      gender: player.gender,
    } : null,
    target: target ? {
      socketId: target.socketId,
      nickname: target.nickname,
      gender: target.gender,
    } : null,
  })

  // The deal is driven by the currentPrompt watcher below once the server
  // echoes the round back — every client (host included) animates from that
  // one event, so the host never animates twice. Stay "drawing" until then
  // (or give up after a few seconds if the echo never comes).
  clearTimeout(drawPendingTimer)
  drawPendingTimer = setTimeout(() => {
    isDrawing.value = false
  }, 4000)
}
let drawPendingTimer: ReturnType<typeof setTimeout> | undefined

const handleDraw = (type: 'TRUTH' | 'DARE', evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  drawCard(type)
}

// Draw random card
const drawRandomCard = async () => {
  const type = Math.random() > 0.5 ? 'TRUTH' : 'DARE'
  await drawCard(type)
}

const handleRandomDraw = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  drawRandomCard()
}

// Complete challenge - move to next player
const completeChallenge = () => {
  if (!props.roomState.currentPrompt) return
  const current = props.roomState.currentPrompt.player
  if (current?.socketId) lastTurnPlayerId.value = current.socketId
  resetHesitationTimer()
  props.multiplayer.nextRound(null)
}

// Fail challenge - move to next player
const failChallenge = () => {
  if (!props.roomState.currentPrompt) return
  const current = props.roomState.currentPrompt.player
  if (current?.socketId) lastTurnPlayerId.value = current.socketId
  resetHesitationTimer()
  props.multiplayer.nextRound(null)
}

const handleComplete = (evt: MouseEvent) => {
  celebrateBurst(evt.currentTarget as HTMLElement)
  completeChallenge()
}

const handleFail = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  failChallenge()
}

// Skip question
const handleSkipQuestion = () => {
  if (!props.roomState.currentPrompt || !props.isHost) return
  const current = props.roomState.currentPrompt.player
  if (current?.socketId) lastTurnPlayerId.value = current.socketId
  props.multiplayer.skipQuestion(null)
}

const handleSkip = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  handleSkipQuestion()
}

// Start hesitation timer
const startHesitationTimer = () => {
  clearInterval(hesitationTimer.value || undefined)
  hesitationTime.value = 60 // 1 minute
  hesitationPercent.value = 100
  hesitationTimer.value = setInterval(() => {
    hesitationTime.value--
    hesitationPercent.value = (hesitationTime.value / 60) * 100
    tickPulse(timerNumberRef.value, { scale: hesitationTime.value <= 10 ? 1.4 : 1.15 })
    if (hesitationTime.value === 10) {
      shake(timerBlockRef.value)
    }
    if (hesitationTime.value <= 0) {
      clearInterval(hesitationTimer.value || undefined)
      hesitationTimer.value = null
      // Auto-fail if time runs out
      if (props.roomState.currentPrompt) {
        failChallenge()
      }
    }
  }, 1000) as unknown as number
}

// Reset hesitation timer
const resetHesitationTimer = () => {
  clearInterval(hesitationTimer.value || undefined)
  hesitationTimer.value = null
  hesitationTime.value = 60
  hesitationPercent.value = 100
}

const setSpicyMode = (value: boolean, evt: MouseEvent) => {
  if (isSpicyMode.value === value) return
  punchScale(evt.currentTarget as HTMLElement)
  isSpicyMode.value = value
}

// ── The table ───────────────────────────────────────────────────────────
// roomState.currentPrompt is the single source of truth. syncTable() moves
// the table toward it one flight at a time: a different round on the table
// flies back under its deck, then the new round is dealt from its deck.
// Echoes of the same round (same id) never animate.
let unmounted = false
// Round id the running flight is heading to (deal: its id, return: null).
let flightGoalId: string | null = null

// Badge pop + question settle, like the single-player reveal.
async function revealBeat() {
  await nextTick()
  if (typeBadgeRef.value) {
    gsap.fromTo(typeBadgeRef.value, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2.2)' })
  }
  if (questionTextRef.value) {
    gsap.fromTo(questionTextRef.value, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, delay: 0.12, ease: 'power2.out' })
  }
}

async function dealCard(prompt: any) {
  const id = cardIdOf(prompt)
  tableSnapshot.value = prompt
  tableCardId.value = id
  cardFlipped.value = false
  flightGoalId = id
  // Render the real card (hidden) so the flyer has somewhere to land.
  await nextTick()
  try {
    await flyerRef.value?.reveal({
      deck: deckFor(prompt.type),
      faceEl: playSlotRef.value,
      onLand: () => { if (tableCardId.value === id) cardFlipped.value = true },
    })
  } finally {
    if (tableCardId.value === id) cardFlipped.value = true
  }
  if (unmounted || tableCardId.value !== id || cardIdOf(props.roomState.currentPrompt) !== id) return
  revealBeat()
  startHesitationTimer()
}

async function sendCardBack() {
  const type = tableCard.value?.type
  flightGoalId = null
  try {
    if (cardFlipped.value) {
      await flyerRef.value?.returnTo({
        deck: deckFor(type),
        faceEl: playSlotRef.value,
        // Only hide it while it's in the air; removing it would reflow the
        // page mid-flight. It's cleared once it's tucked away.
        onLift: () => { cardFlipped.value = false },
      })
    }
  } finally {
    tableCardId.value = null
    tableSnapshot.value = null
    cardFlipped.value = false
  }
}

async function syncTable() {
  if (tableBusy.value) return
  tableBusy.value = true
  try {
    // Re-read roomState after every await; bounded in case it never settles.
    for (let step = 0; step < 12 && !unmounted; step++) {
      const wanted = props.roomState.currentPrompt
      const wantedId = cardIdOf(wanted)
      if (wantedId === tableCardId.value) {
        if (wanted) tableSnapshot.value = wanted
        break
      }
      if (tableCardId.value) {
        resetHesitationTimer()
        await sendCardBack()
      } else if (wanted) {
        await dealCard(wanted)
      }
    }
  } finally {
    flightGoalId = null
    tableBusy.value = false
  }
  // Still out of step (loop budget spent): snap statically to roomState.
  const p = props.roomState.currentPrompt
  if (!unmounted && cardIdOf(p) !== tableCardId.value) {
    tableCardId.value = cardIdOf(p)
    tableSnapshot.value = p ?? null
    cardFlipped.value = !!p
    if (p) startHesitationTimer()
    else resetHesitationTimer()
  }
}

watch(() => props.roomState.currentPrompt, (prompt, prev) => {
  const id = cardIdOf(prompt)
  if (id !== cardIdOf(prev)) {
    // The host's draw (or someone else's change) has arrived.
    clearTimeout(drawPendingTimer)
    isDrawing.value = false
  }
  // Same round with fresher fields (e.g. private text): just keep the slot current.
  if (id && id === tableCardId.value) tableSnapshot.value = prompt
  if (tableBusy.value) {
    // A flight is running toward something that's no longer wanted: land it
    // now; syncTable's loop picks up the new state right after.
    if (id !== flightGoalId) flyerRef.value?.finish?.()
    return
  }
  if (id !== tableCardId.value) syncTable()
})

// Cleanup on unmount
onBeforeUnmount(() => {
  unmounted = true
  clearTimeout(drawPendingTimer)
  resetHesitationTimer()
})

onMounted(() => {
  loadInitialQuestions(loadQuestions)
  // Reconnect / late join with a round already in play: it's on the table
  // statically, so just run its timer.
  if (tableCardId.value) startHesitationTimer()
  nextTick(() => {
    staggerReveal([headerRowRef.value, titleBlockRef.value])
  })
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
