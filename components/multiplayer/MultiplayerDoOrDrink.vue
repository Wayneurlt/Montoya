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
      <h1 class="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-none text-paper">
        Do <span class="text-gradient">or</span> Drink
      </h1>
    </div>

    <!-- Turn Indicator -->
    <TurnIndicator :current-player="currentPlayer" />

    <!-- Loading State -->
    <div v-if="questionsLoading" class="mb-4 sm:mb-6 glass rounded-2xl p-4 text-center">
      <div class="flex items-center justify-center gap-3">
        <Icon icon="svg-spinners:180-ring" class="w-5 h-5 text-hot" />
        <span class="font-medium text-paper/75 text-sm sm:text-base">Shuffling the deck…</span>
      </div>
    </div>

    <!-- The table: one challenge deck on every device. The host draws; when
         the round arrives from the server every client flies the top card
         face-up into the play slot, and sends it back under the deck when
         the round ends. -->
    <div ref="flipStageRef" class="mb-4 sm:mb-6">
      <div class="max-w-[150px] sm:max-w-[180px] mx-auto">
        <CardDeck
          ref="deckRef"
          tone="hot"
          label="Do or Drink"
          index="D"
          icon="mdi:cards"
          :disabled="deckLocked"
          :dim="!!currentCard && cardFlipped"
          @draw="handleDraw($event)"
        />
      </div>
      <p v-if="!currentCard" class="mt-4 text-center text-sm text-paper/45">
        <template v-if="!isHost">Waiting for the host to draw…</template>
        <template v-else-if="isDrawing">Dealing…</template>
        <template v-else>Tap the deck to draw a card</template>
      </p>

      <!-- Play slot: the real card. Hidden while a FlyingCard is landing on
           it or carrying it away, so the hand-off is seamless. -->
      <div
        v-if="currentCard"
        ref="playSlotRef"
        class="max-w-md mx-auto mt-6 sm:mt-7"
        :style="{ visibility: cardFlipped ? 'visible' : 'hidden' }"
      >
        <div
          class="card-face p-6 sm:p-8 md:p-10 min-h-[260px] flex items-center justify-center"
          :class="{ 'is-volt': currentCard.text && currentCard.intensity === 1 }"
        >
          <!-- Full challenge: only the host + the player on turn receive it -->
          <template v-if="currentCard.text">
            <div class="card-index card-index-tl" :class="currentCard.intensity === 1 ? 'text-volt' : 'text-hot'">
              <Icon icon="mdi:cards" class="w-3.5 h-3.5" />L{{ currentCard.intensity }}
            </div>
            <div class="card-index card-index-br" :class="currentCard.intensity === 1 ? 'text-volt' : 'text-hot'">
              <Icon icon="mdi:cards" class="w-3.5 h-3.5" />L{{ currentCard.intensity }}
            </div>

            <div class="text-center w-full">
              <!-- Intensity Badge -->
              <div class="mb-4 sm:mb-6 flex justify-center">
                <div ref="typeBadgeRef" class="badge-stamp px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base" :class="intensityClass">
                  <Icon
                    :icon="
                      currentCard.intensity === 1
                        ? 'mdi:emoticon-happy'
                        : currentCard.intensity === 2
                        ? 'mdi:emoticon-excited'
                        : 'mdi:emoticon-devil'
                    "
                    class="w-5 h-5 sm:w-6 sm:h-6"
                  />
                  Level {{ currentCard.intensity }}
                </div>
              </div>

              <!-- Challenge Text -->
              <p ref="questionTextRef" class="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight mb-5 sm:mb-6 leading-snug px-1 sm:px-2 text-paper break-words">
                {{ currentCard.text }}
              </p>

              <!-- Target Player (if any) -->
              <div v-if="currentCard.target" class="flex justify-center mb-4 sm:mb-5">
                <div class="inline-flex items-center gap-2.5 max-w-full rounded-2xl bg-white/5 border border-white/10 pl-2 pr-4 py-2">
                  <span class="avatar is-iris w-8 h-8 text-xs">{{ currentCard.target.nickname?.charAt(0)?.toUpperCase() }}</span>
                  <span class="text-sm sm:text-base font-semibold text-paper truncate">
                    <span class="text-paper/50 font-medium">To</span> {{ currentCard.target.nickname }}
                  </span>
                  <Icon icon="mdi:account-arrow-right" class="w-4 h-4 text-hot shrink-0" />
                </div>
              </div>

              <!-- Penalty -->
              <p class="inline-flex items-center gap-2 font-display font-bold text-sm sm:text-base px-4 sm:px-5 py-2 rounded-full bg-white/5 border border-white/10">
                <Icon icon="mdi:glass-cocktail" class="w-4 h-4" :class="intensityTextClass" />
                <span class="text-paper/60 font-semibold">Penalty</span>
                <span :class="intensityTextClass">{{ currentCard.drinkAmount }}</span>
              </p>
            </div>
          </template>

          <!-- Redacted round (everyone else), or text still on its way -->
          <template v-else>
            <div class="card-index card-index-tl text-hot"><Icon icon="mdi:cards" class="w-3.5 h-3.5" />D</div>
            <div class="card-index card-index-br text-hot"><Icon icon="mdi:cards" class="w-3.5 h-3.5" />D</div>
            <div class="text-center w-full">
              <div class="mb-4 sm:mb-6 flex justify-center">
                <div class="badge-stamp px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base bg-hot text-paper">
                  <Icon icon="mdi:cards" class="w-5 h-5 sm:w-6 sm:h-6" />
                  Challenge
                </div>
              </div>
              <p class="flex items-center justify-center gap-2 font-display text-lg sm:text-xl font-bold mb-5 sm:mb-6 leading-snug px-1 sm:px-2 text-paper/60 break-words">
                <template v-if="canReadTableCard">
                  <Icon icon="svg-spinners:3-dots-fade" class="w-5 h-5 shrink-0" />
                  Revealing…
                </template>
                <template v-else>
                  <Icon icon="mdi:eye-off-outline" class="w-5 h-5 shrink-0" />
                  Only {{ currentCard.player?.nickname || 'the player' }} can read this one
                </template>
              </p>
              <div v-if="currentCard.target" class="flex justify-center">
                <div class="inline-flex items-center gap-2.5 max-w-full rounded-2xl bg-white/5 border border-white/10 pl-2 pr-4 py-2">
                  <span class="avatar is-iris w-8 h-8 text-xs">{{ currentCard.target.nickname?.charAt(0)?.toUpperCase() }}</span>
                  <span class="text-sm sm:text-base font-semibold text-paper truncate">
                    <span class="text-paper/50 font-medium">To</span> {{ currentCard.target.nickname }}
                  </span>
                  <Icon icon="mdi:account-arrow-right" class="w-4 h-4 text-hot shrink-0" />
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
    <FlyingCard ref="flyerRef" />

    <!-- Action Buttons -->
    <div v-if="currentCard && cardFlipped" class="mb-4 sm:mb-6">
      <StickyActionBar v-if="isHost">
        <div class="grid grid-cols-2 gap-3 sm:gap-4 w-full">
          <button
            @click="handleComplete"
            class="btn btn-primary is-volt"
          >
            <Icon icon="mdi:check-bold" class="w-5 h-5 sm:w-6 sm:h-6" />
            Completed
          </button>
          <button
            @click="handleDrink"
            class="btn btn-primary"
          >
            <Icon icon="mdi:glass-cocktail" class="w-5 h-5 sm:w-6 sm:h-6" />
            Take drink
          </button>
        </div>
      </StickyActionBar>
      <p v-else class="flex items-center justify-center gap-2 text-center text-paper/55 text-sm">
        <span class="live-dot !bg-volt" />
        Waiting for the host — completed or drink
      </p>
      <!-- Host: Skip Question Button -->
      <button
        v-if="isHost"
        @click="handleSkip"
        class="btn btn-secondary mt-3 sm:mt-4"
      >
        <Icon icon="mdi:skip-next" class="w-5 h-5 text-volt" />
        Skip question
      </button>
    </div>

    <!-- Hesitation Timer -->
    <div v-if="currentCard && cardFlipped" ref="timerBlockRef" class="card-poster p-4 sm:p-5 mb-4 sm:mb-6">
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
          :class="hesitationTime <= 5 ? 'text-wine' : 'text-volt'"
        >
          {{ hesitationTime }}s
        </span>
      </div>
      <div class="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
        <div
          class="h-full rounded-full transition-all duration-1000 ease-linear"
          :class="hesitationTime <= 5 ? 'bg-hot' : 'bg-volt'"
          :style="{ width: hesitationPercent + '%' }"
        ></div>
      </div>
    </div>

    <!-- Waiting State -->
    <WaitingForHost
      v-if="roomState.gamePhase === 'lobby' && !isHost"
      :host-name="hostName"
      :multiplayer="props.multiplayer"
    />

    <!-- Player List with Turn Highlighting -->
    <MultiplayerPlayerList :players="roomState.players" :current-turn-socket-id="currentPlayer?.socketId" />
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, onBeforeUnmount, watch, onMounted, nextTick, type DeepReadonly } from 'vue'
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

const handleChangeGame = () => {
  if (!props.isHost) return
  props.multiplayer.endGame()
  navigateTo('/lobby')
}

const handleBackToLobby = () => {
  // If host, end the game first, otherwise just navigate
  if (props.multiplayer.isHost.value) {
    props.multiplayer.endGame()
  }
  // Navigate immediately - don't wait for socket response
  navigateTo('/lobby')
}

// Use the multiplayer composable's isHost directly for reactivity
const isHost = computed(() => props.multiplayer.isHost.value)

// Intensity levels: flat hot/volt badge + penalty text treatment (no gradients)
const INTENSITY_LEVELS = [
  { bgColor: "bg-volt text-ink", textColor: "text-volt" },
  { bgColor: "bg-hot text-paper", textColor: "text-hot" },
  { bgColor: "bg-hot text-paper", textColor: "text-hot" },
]

// Identity of a round on the table. Turn-based rounds carry a server
// promptId; anything else falls back to its content.
function cardIdOf(p: any): string | null {
  if (!p) return null
  if (p.promptId) return String(p.promptId)
  return `${p.promptKey ?? ''}|${p.text ?? ''}`
}

// Game State
// The card on the table: which round it is, and the last data we saw for it
// (kept so the face stays intact while it flies back after the round clears).
// A prompt already in play when we mount (reconnect) is shown statically.
const tableCardId = ref<string | null>(cardIdOf(props.roomState.currentPrompt))
const tableSnapshot = shallowRef<any>(props.roomState.currentPrompt ?? null)
// Is the real card visible in the play slot (false while a flyer covers it).
const cardFlipped = ref(!!props.roomState.currentPrompt)
const tableBusy = ref(false)

// Live prompt when it's the card on the table (so late-arriving private
// fields show), else the snapshot of the card on its way back to the deck.
const tableCard = computed<any>(() => {
  if (!tableCardId.value) return null
  const live = props.roomState.currentPrompt
  if (live && cardIdOf(live) === tableCardId.value) return live
  return tableSnapshot.value
})

// What the slot shows. Text/intensity/penalty only reach the host + the
// player on turn; everyone else gets the redacted round (no text).
const currentCard = computed<any>(() => {
  const p = tableCard.value
  if (!p) return null
  return {
    text: p.text,
    intensity: p.intensity || 1,
    drinkAmount: p.drinkAmount || '1 sip',
    target: p.target,
    player: p.player,
  }
})
const gameHistory = ref<any[]>([])
const hesitationTime = ref(15)
const hesitationTimer = ref<any>(null)
const hesitationPercent = ref(100)
const isDrawing = ref(false)
const baseDrinkAmount = ref("1")
const gameLevel = ref(1)

// Animation refs
const headerRowRef = ref<HTMLElement | null>(null)
const titleBlockRef = ref<HTMLElement | null>(null)
const flipStageRef = ref<HTMLElement | null>(null)
// Card table
const deckRef = ref<any>(null)
const playSlotRef = ref<HTMLElement | null>(null)
const flyerRef = ref<any>(null)
const timerBlockRef = ref<HTMLElement | null>(null)
const timerNumberRef = ref<HTMLElement | null>(null)
const typeBadgeRef = ref<HTMLElement | null>(null)
const questionTextRef = ref<HTMLElement | null>(null)

// Question tracker
let challengeTracker: any = null

// Who is up: from current prompt or server's nextUpPlayer (before host draws)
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

const lastTurnPlayerId = ref<string | null>(null)

function getNextPlayerAfter(afterSocketId: string | null) {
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

function getPlayerForTurn() {
  const players = props.roomState.players
  if (!players?.length) return null
  return getNextPlayerAfter(lastTurnPlayerId.value)
}

// Get host name
const hostName = computed(() => {
  const host = props.roomState.players.find((p: any) => p.isHost)
  return host?.nickname || 'Host'
})

const { questionsLoading, loadInitialQuestions, notifyIfRepeat } = useMultiplayerQuestions(props.multiplayer)

// Only the host and the player on turn ever receive the challenge text.
const canReadTableCard = computed(() => {
  if (isHost.value) return true
  const mine = props.multiplayer.myPlayer.value?.socketId
  return !!mine && mine === tableCard.value?.player?.socketId
})

// Only the host draws, one card at a time.
const deckLocked = computed(() =>
  !isHost.value || questionsLoading.value || isDrawing.value || tableBusy.value || !!tableCardId.value
)

const intensityClass = computed(() => {
  if (!currentCard.value) return ""
  return INTENSITY_LEVELS[currentCard.value.intensity - 1]?.bgColor || ""
})

const intensityTextClass = computed(() => {
  if (!currentCard.value) return ""
  return INTENSITY_LEVELS[currentCard.value.intensity - 1]?.textColor || ""
})

// Load questions
async function loadQuestions() {
  const response = await $fetch('/api/questions/do-or-drink?limit=1000')
  const questions = response.questions || []

  const { useDoOrDrinkTracker } = await import('~/composables/useQuestionTracker')
  challengeTracker = useDoOrDrinkTracker(questions.map((q: any) => q.text || String(q)))
  challengeTracker.initializeTracker()
}

// Get random challenge, plus a room-scoped promptKey so the server can
// track it across a host handoff.
const getRandomChallenge = () => {
  if (!challengeTracker) {
    return { text: 'Questions are loading... Please wait.', promptKey: undefined as string | undefined }
  }
  const excluded = excludedIndicesForScope(props.roomState.usedPromptKeys, 'challenge')
  const result = challengeTracker.getNextQuestion(excluded)
  notifyIfRepeat(result)
  return { text: result.question, promptKey: makeScopedPromptKey('challenge', result.index) }
}

// Generate challenge (optionally exclude the player who will do the challenge)
function generateChallenge(excludePlayer?: { socketId: string } | null) {
  const intensity = Math.min(
    Math.floor(Math.random() * 3) + 1 + Math.floor(gameLevel.value / 3),
    3
  )
  let drinkAmount

  switch (intensity) {
    case 1:
      drinkAmount = baseDrinkAmount.value === "shot" ? "1 shot" : baseDrinkAmount.value === "glass" ? "1 glass" : `${baseDrinkAmount.value} sip${baseDrinkAmount.value !== "1" ? "s" : ""}`
      break
    case 2:
      drinkAmount = Math.random() > 0.5
        ? baseDrinkAmount.value === "shot" ? "2 shots" : baseDrinkAmount.value === "glass" ? "1.5 glasses" : `${Math.min(parseInt(baseDrinkAmount.value) * 2, 4)} sips`
        : "1 shot"
      break
    case 3:
      drinkAmount = Math.random() > 0.5
        ? baseDrinkAmount.value === "shot" ? "3 shots" : baseDrinkAmount.value === "glass" ? "2 glasses" : `${Math.min(parseInt(baseDrinkAmount.value) * 3, 6)} sips`
        : "2 shots"
      break
  }

  const players = props.roomState.players
  const current = excludePlayer || currentPlayer.value
  const targets = players.filter((p: any) => p.socketId !== current?.socketId)
  const hasTarget = targets.length > 0 && Math.random() > 0.3
  const target = hasTarget ? targets[Math.floor(Math.random() * targets.length)] : null

  const { text: challengeText, promptKey } = getRandomChallenge()

  return {
    text: challengeText,
    promptKey,
    intensity,
    drinkAmount,
    target: target ? {
      socketId: target.socketId,
      nickname: target.nickname,
      gender: target.gender,
    } : null,
  }
}

let drawPendingTimer: ReturnType<typeof setTimeout> | undefined

const drawCard = () => {
  if (isDrawing.value || tableCardId.value || props.roomState.currentPrompt || !props.isHost) return

  isDrawing.value = true
  let sent = false
  const player = getPlayerForTurn()
  const playerPayload = player ? {
    socketId: player.socketId,
    nickname: player.nickname,
    gender: player.gender,
  } : null

  try {
    const challenge = generateChallenge(player)

    // Update game state (always send who must do the challenge so all devices show same turn)
    props.multiplayer.nextRound({
      text: challenge.text,
      promptKey: challenge.promptKey,
      intensity: challenge.intensity,
      drinkAmount: challenge.drinkAmount,
      target: challenge.target,
      player: player ? {
        socketId: player.socketId,
        nickname: player.nickname,
        gender: player.gender,
      } : null,
    })
    sent = true

    gameHistory.value.unshift({
      text: `${player?.nickname || 'Player'} drew a level ${challenge.intensity} challenge`,
      type: "draw",
    })
  } catch (error) {
    console.error("Error generating challenge:", error)
    // Fall back to a safe default card, but send it through the room like
    // any other draw, so every device deals the same card (a host-only local
    // card would leave guests' tables out of sync).
    try {
      props.multiplayer.nextRound({
        text: "Give someone a passionate kiss or take a drink",
        intensity: 1,
        drinkAmount: "1 sip",
        target: null,
        player: playerPayload,
      })
      sent = true
    } catch (fallbackError) {
      console.error("Fallback challenge failed:", fallbackError)
    }
  } finally {
    // The deal itself is driven by the currentPrompt watcher once the server
    // echoes the round back — every client (host included) animates from that
    // one event, so the host never animates twice. Stay "drawing" until then
    // (or give up after a few seconds if the echo never comes).
    clearTimeout(drawPendingTimer)
    if (sent) {
      drawPendingTimer = setTimeout(() => { isDrawing.value = false }, 4000)
    } else {
      isDrawing.value = false
    }
  }
}

const handleDraw = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  drawCard()
}

const startHesitationTimer = () => {
  clearInterval(hesitationTimer.value)
  hesitationTime.value = 15
  hesitationPercent.value = 100
  hesitationTimer.value = setInterval(() => {
    hesitationTime.value--
    hesitationPercent.value = (hesitationTime.value / 15) * 100
    tickPulse(timerNumberRef.value, { scale: hesitationTime.value <= 5 ? 1.4 : 1.15 })
    if (hesitationTime.value === 5) {
      shake(timerBlockRef.value)
    }
    if (hesitationTime.value <= 0) {
      clearInterval(hesitationTimer.value)
      gameHistory.value.unshift({
        text: `${currentPlayer.value?.nickname || 'Player'} hesitated! Forced to drink.`,
        type: "penalty",
      })
      nextTurn()
    }
  }, 1000)
}

const completeChallenge = () => {
  if (!currentCard.value) return
  clearInterval(hesitationTimer.value)
  gameHistory.value.unshift({
    text: `${currentPlayer.value?.nickname || 'Player'} completed: ${currentCard.value.text}`,
    type: "complete",
  })

  if (Math.random() > 0.7) {
    gameLevel.value = Math.min(gameLevel.value + 1, 5)
  }

  nextTurn()
}

const takeDrink = () => {
  if (!currentCard.value) return
  clearInterval(hesitationTimer.value)

  gameHistory.value.unshift({
    text: `${currentPlayer.value?.nickname || 'Player'} drank instead: ${currentCard.value.drinkAmount}`,
    type: "drink",
  })

  nextTurn()
}

const handleComplete = (evt: MouseEvent) => {
  celebrateBurst(evt.currentTarget as HTMLElement)
  completeChallenge()
}

const handleDrink = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  takeDrink()
}

const handleSkipQuestion = () => {
  if (!props.roomState.currentPrompt || !props.isHost) return
  clearInterval(hesitationTimer.value)
  const current = props.roomState.currentPrompt?.player
  if (current?.socketId) lastTurnPlayerId.value = current.socketId
  // The card flies back once the cleared round echoes back (see syncTable).
  props.multiplayer.skipQuestion(null)
}

const handleSkip = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement)
  handleSkipQuestion()
}

const nextTurn = () => {
  const current = props.roomState.currentPrompt?.player
  if (current?.socketId) lastTurnPlayerId.value = current.socketId
  // The card flies back once the cleared round echoes back (see syncTable).
  hesitationPercent.value = 100
  hesitationTime.value = 15
  clearInterval(hesitationTimer.value)
  props.multiplayer.nextRound(null)
}

const getLogIcon = (log: any) => {
  if (typeof log === "object") {
    switch (log.type) {
      case "draw": return "mdi:cards"
      case "complete": return "mdi:check-circle"
      case "drink": return "mdi:glass-cocktail"
      case "penalty": return "mdi:alert-circle"
      default: return "mdi:information"
    }
  }
  return "mdi:information"
}

const getLogIconColor = (log: any) => {
  if (typeof log === "object") {
    switch (log.type) {
      case "draw": return "text-hot"
      case "complete": return "text-volt"
      case "drink": return "text-hot"
      case "penalty": return "text-hot"
      default: return "text-paper/60"
    }
  }
  return "text-paper/60"
}

// ── The table ───────────────────────────────────────────────────────────
// roomState.currentPrompt is the single source of truth. syncTable() moves
// the table toward it one flight at a time: a different round on the table
// flies back under the deck, then the new round is dealt from it. Echoes of
// the same round (same id) never animate.
let unmounted = false
// Round id the running flight is heading to (deal: its id, return: null).
let flightGoalId: string | null = null

const resetHesitationTimer = () => {
  clearInterval(hesitationTimer.value)
  hesitationTimer.value = null
  hesitationTime.value = 15
  hesitationPercent.value = 100
}

// Badge pop + challenge settle, like the single-player reveal.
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
      deck: deckRef.value,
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
  flightGoalId = null
  try {
    if (cardFlipped.value) {
      await flyerRef.value?.returnTo({
        deck: deckRef.value,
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

onBeforeUnmount(() => {
  unmounted = true
  clearTimeout(drawPendingTimer)
  clearInterval(hesitationTimer.value)
})

// Load questions on mount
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
