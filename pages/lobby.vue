<template>
  <div class="lobby-page min-h-screen bg-nightlife text-paper px-4 sm:px-6 relative overflow-x-hidden overflow-y-auto">
    <BackgroundIcons />

    <div class="max-w-4xl mx-auto relative z-10 pt-4 sm:pt-6 safe-bottom">
      <!-- Sticky top bar: room code stays visible (for sharing) while scrolling -->
      <div ref="headerRef" class="lobby-sticky-header flex items-center justify-between gap-3 mb-6 sm:mb-8">
        <NuxtLink to="/" class="nav-chip" aria-label="Home">
          <Icon icon="mdi:arrow-left" class="w-4 h-4" />
          <span>Home</span>
        </NuxtLink>
        <button
          v-if="safeRoomState.roomCode"
          @click="copyRoomCode"
          class="nav-chip !gap-2.5 relative"
          :title="copied ? 'Copied!' : 'Copy room code'"
        >
          <span class="live-dot" />
          <span class="font-display font-extrabold tracking-[0.18em] text-gradient">{{ safeRoomState.roomCode }}</span>
          <Icon :icon="copied ? 'mdi:check' : 'mdi:content-copy'" class="w-4 h-4" :class="copied ? 'text-aqua' : 'text-paper/45'" />
        </button>
        <span v-else class="inline-flex items-center gap-2 text-xs text-paper/45">
          <span class="live-dot" :class="{ '!bg-paper/30': !isConnected }" />
          {{ isConnected ? 'Online' : 'Connecting…' }}
        </span>
      </div>

      <!-- Connection lost (reconnection exhausted) -->
      <transition name="fade">
        <div v-if="connectionLost" class="mb-5 card-poster p-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-10 h-10 rounded-xl bg-wine/15 grid place-items-center shrink-0">
              <Icon icon="mdi:wifi-off" class="w-5 h-5 text-wine" />
            </span>
            <p class="text-paper font-semibold">Lost connection to the server.</p>
          </div>
          <button type="button" @click="retryConnection" class="btn btn-primary !w-auto !min-h-[42px] !px-5 !text-sm">
            Retry
          </button>
        </div>
      </transition>

      <!-- Error -->
      <transition name="fade">
        <div v-if="displayError" class="mb-5 card-poster p-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-10 h-10 rounded-xl bg-wine/15 grid place-items-center shrink-0">
              <Icon icon="mdi:alert-circle" class="w-5 h-5 text-wine" />
            </span>
            <p class="text-paper font-semibold">{{ displayError }}</p>
          </div>
          <button
            type="button"
            @click="localError = null; clearError()"
            class="shrink-0 w-9 h-9 grid place-items-center rounded-full hover:bg-white/5 text-paper/60 hover:text-paper transition-colors"
            aria-label="Dismiss"
          >
            <Icon icon="mdi:close" class="w-5 h-5" />
          </button>
        </div>
      </transition>

      <!-- ============================ LOBBY PHASE ============================ -->
      <div ref="mainContentRef" v-if="!safeRoomState.gamePhase || safeRoomState.gamePhase === 'lobby'">
        <!-- ---------- In a room ---------- -->
        <div v-if="safeRoomState.roomCode" class="space-y-5">
          <!-- Room hero -->
          <div class="card-poster p-6 sm:p-8 overflow-hidden" data-aos="zoom-in" data-aos-duration="600">
            <div class="room-glow" aria-hidden="true" />
            <div class="relative grid md:grid-cols-[1fr_auto] gap-6 md:gap-10 items-center">
              <div class="text-center md:text-left">
                <p class="eyebrow mb-2 justify-center md:justify-start">You're in</p>
                <h1 class="font-display text-3xl sm:text-5xl font-extrabold leading-tight break-words">
                  {{ safeRoomState.roomName || 'Game Room' }}
                </h1>

                <p class="mt-5 mb-2.5 text-[11px] uppercase tracking-[0.2em] font-semibold text-paper/45">Room code · tap to copy</p>
                <button
                  @click="copyRoomCode"
                  class="code-tiles group"
                  :aria-label="`Copy room code ${safeRoomState.roomCode}`"
                >
                  <span
                    v-for="(ch, i) in safeRoomState.roomCode.split('')"
                    :key="i + ch"
                    class="code-tile font-display"
                    :style="{ animationDelay: `${i * 70}ms` }"
                  >{{ ch }}</span>
                  <transition name="pop">
                    <span v-if="copied" class="copied-flag">Copied!</span>
                  </transition>
                </button>

                <div class="mt-5 flex flex-wrap gap-2 justify-center md:justify-start">
                  <span class="meta-chip">
                    <Icon icon="mdi:account-group" class="w-4 h-4 text-hot" />
                    {{ playerCount }} player{{ playerCount === 1 ? '' : 's' }}
                  </span>
                  <span class="meta-chip capitalize">
                    <Icon :icon="safeRoomState.answerVisibility === 'anonymous' ? 'mdi:incognito' : 'mdi:eye'" class="w-4 h-4 text-volt" />
                    {{ safeRoomState.answerVisibility }}
                  </span>
                  <span class="meta-chip">
                    <Icon :icon="isHost ? 'mdi:crown' : 'mdi:account'" class="w-4 h-4 text-volt" />
                    {{ isHost ? 'You host' : 'Guest' }}
                  </span>
                </div>
              </div>

              <div v-if="qrDataUrl" class="flex flex-col items-center">
                <div class="qr-frame">
                  <img :src="qrDataUrl" alt="Scan to join room" class="rounded-xl bg-white p-2" width="160" height="160" />
                  <span class="qr-scan" aria-hidden="true" />
                </div>
                <p class="text-xs text-paper/45 mt-3 flex items-center gap-1.5">
                  <Icon icon="mdi:qrcode-scan" class="w-4 h-4" />
                  Scan to join
                </p>
              </div>
            </div>
          </div>

          <!-- Players -->
          <div class="card-poster p-5 sm:p-6" data-aos="fade-up">
            <div class="flex items-center justify-between mb-4">
              <h3 class="eyebrow">At the table</h3>
              <span class="text-xs text-paper/45">{{ playerCount }} joined</span>
            </div>
            <TransitionGroup tag="div" name="seat" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 relative">
              <div
                v-for="player in safeRoomState.players"
                :key="player.socketId"
                class="seat"
                :class="{ 'is-host': player.isHost, 'is-away': !player.connected }"
              >
                <span class="avatar w-11 h-11 text-base" :class="player.isHost ? 'is-volt' : 'is-iris'">
                  {{ player.nickname.charAt(0).toUpperCase() }}
                </span>
                <div class="min-w-0 flex-1">
                  <div class="font-semibold flex items-center gap-2 truncate">
                    <span class="truncate">{{ player.nickname }}</span>
                    <Icon v-if="player.isHost" icon="mdi:crown" class="w-4 h-4 text-volt flex-shrink-0" />
                  </div>
                  <div class="text-xs flex items-center gap-1.5" :class="player.connected ? 'text-aqua/80' : 'text-paper/40'">
                    <span class="w-1.5 h-1.5 rounded-full" :class="player.connected ? 'bg-aqua' : 'bg-paper/30'" />
                    {{ player.connected ? (player.isHost ? 'Hosting' : 'Ready') : 'Away' }}
                  </div>
                </div>
              </div>
              <div v-if="playerCount < 2" key="__invite" class="seat is-empty">
                <span class="w-11 h-11 rounded-full border-2 border-dashed border-white/15 grid place-items-center">
                  <Icon icon="mdi:plus" class="w-5 h-5 text-paper/30" />
                </span>
                <span class="text-sm text-paper/40">Waiting for friends — share the code</span>
              </div>
            </TransitionGroup>
          </div>

          <!-- Game picker -->
          <div class="card-poster p-5 sm:p-6" data-aos="fade-up">
            <div class="flex items-center justify-between mb-4 gap-3">
              <h3 class="eyebrow">{{ isHost ? 'Choose the game' : 'Up next' }}</h3>
              <span v-if="!isHost" class="text-xs text-paper/45 flex items-center gap-1.5">
                <Icon icon="mdi:lock" class="w-3.5 h-3.5" /> Host picks
              </span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                v-for="game in multiplayerGames"
                :key="game.value"
                @click="selectedGame = game.value"
                :disabled="!isHost"
                class="lobby-game group"
                :class="{ 'is-active': selectedGame === game.value }"
                :aria-pressed="selectedGame === game.value"
              >
                <span class="lobby-game-icon bg-hot">
                  <Icon :icon="game.icon" class="w-5 h-5 text-white" />
                </span>
                <span class="text-sm font-display font-extrabold leading-tight text-left">{{ game.name }}</span>
                <span class="lobby-game-check" aria-hidden="true">
                  <Icon icon="mdi:check-bold" class="w-3 h-3" />
                </span>
              </button>
            </div>
          </div>

          <button @click="handleLeaveRoom" class="btn btn-danger">
            <Icon icon="mdi:logout" class="w-4 h-4" />
            Leave room
          </button>
        </div>

        <!-- ---------- Create / Join ---------- -->
        <div v-else class="max-w-xl mx-auto">
          <div class="text-center mb-8">
            <p class="eyebrow justify-center mb-3" data-aos="fade-up">Multiplayer</p>
            <h1 class="font-display text-5xl sm:text-6xl font-extrabold leading-[0.98]" data-aos="fade-up" data-aos-delay="80">
              Everyone's <span class="text-gradient">phone.</span><br />One game.
            </h1>
            <p class="text-paper/55 mt-4" data-aos="fade-up" data-aos-delay="160">Open a room and share the code, or jump into a friend's.</p>
          </div>

          <!-- Tabs with a sliding thumb -->
          <div class="pill-toggle mb-5" data-aos="fade-up" data-aos-delay="200">
            <span class="tab-thumb" :style="{ transform: isCreating ? 'translateX(0)' : 'translateX(calc(100% + 0.35rem))' }" aria-hidden="true" />
            <button @click="isCreating = true" :class="{ 'tab-active': isCreating }" class="pill-toggle-btn py-3 flex items-center justify-center gap-2">
              <Icon icon="mdi:plus-circle" class="w-4 h-4" /> Create room
            </button>
            <button @click="isCreating = false" :class="{ 'tab-active': !isCreating }" class="pill-toggle-btn py-3 flex items-center justify-center gap-2">
              <Icon icon="mdi:login" class="w-4 h-4" /> Join room
            </button>
          </div>

          <div class="card-poster p-5 sm:p-7" data-aos="fade-up" data-aos-delay="260">
            <Transition name="swap" mode="out-in">
              <!-- Create -->
              <div v-if="isCreating" key="create" class="space-y-5">
                <div>
                  <label class="field-label" for="create-nickname">Your nickname</label>
                  <input
                    id="create-nickname"
                    v-model="createForm.nickname"
                    type="text"
                    placeholder="What should we call you?"
                    maxlength="20"
                    class="field"
                  />
                </div>
                <div>
                  <label class="field-label" for="create-room-name">Room name <span class="normal-case tracking-normal text-paper/30 font-medium">— optional</span></label>
                  <input
                    id="create-room-name"
                    v-model="createForm.roomName"
                    type="text"
                    placeholder="Saturday Night Chaos"
                    class="field"
                  />
                </div>
                <div>
                  <span class="field-label">Answers are</span>
                  <div class="grid grid-cols-2 gap-2.5">
                    <button
                      v-for="opt in visibilityOptions"
                      :key="opt.value"
                      type="button"
                      @click="createForm.answerVisibility = opt.value"
                      class="mode-card !p-4 !items-start !text-left !gap-1"
                      :class="{ 'is-active': createForm.answerVisibility === opt.value, 'is-volt': opt.value === 'public' }"
                      :aria-pressed="createForm.answerVisibility === opt.value"
                    >
                      <Icon :icon="opt.icon" class="w-5 h-5" />
                      <span class="mode-card-title !text-base text-paper">{{ opt.label }}</span>
                      <span class="mode-card-desc !text-left">{{ opt.copy }}</span>
                      <Icon icon="mdi:check-circle" class="mode-card-check" />
                    </button>
                  </div>
                </div>
                <div>
                  <span class="field-label">Gender</span>
                  <GenderPicker v-model="createForm.gender" aria-label="Your gender" />
                </div>
              </div>

              <!-- Join -->
              <div v-else key="join" class="space-y-5">
                <div>
                  <label class="field-label" for="join-code">Room code</label>
                  <input
                    id="join-code"
                    v-model="joinForm.roomCode"
                    type="text"
                    placeholder="ABC123"
                    maxlength="6"
                    autocomplete="off"
                    autocapitalize="characters"
                    class="field code-input font-display"
                    @input="joinForm.roomCode = joinForm.roomCode.toUpperCase().replace(/[^A-Z0-9]/g, ''); localError = null; clearError()"
                  />
                  <div class="flex justify-center gap-1.5 mt-2.5" aria-hidden="true">
                    <span
                      v-for="n in 6"
                      :key="n"
                      class="h-1 w-6 rounded-full transition-all duration-300"
                      :class="joinForm.roomCode.length >= n ? 'bg-hot' : 'bg-white/10'"
                    />
                  </div>
                </div>
                <div>
                  <label class="field-label" for="join-nickname">Your nickname</label>
                  <input
                    id="join-nickname"
                    v-model="joinForm.nickname"
                    type="text"
                    placeholder="What should we call you?"
                    maxlength="20"
                    class="field"
                  />
                </div>
                <div>
                  <span class="field-label">Gender</span>
                  <GenderPicker v-model="joinForm.gender" aria-label="Your gender" />
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <!-- Sticky primary action -->
        <StickyActionBar>
          <div class="w-full" :class="{ 'max-w-xl mx-auto': !safeRoomState.roomCode }">
            <template v-if="safeRoomState.roomCode">
              <p v-if="!isHost" class="text-center text-xs sm:text-sm text-paper/55 mb-2.5 flex items-center justify-center gap-1.5">
                <Icon icon="mdi:information-outline" class="w-4 h-4 text-hot" />
                Only the host can start the game
              </p>
              <p v-else-if="lobbyActionHint" class="text-center text-xs sm:text-sm text-paper/55 mb-2.5 flex items-center justify-center gap-1.5">
                <Icon icon="mdi:information-outline" class="w-4 h-4 text-hot" />
                {{ lobbyActionHint }}
              </p>
              <button
                v-if="isHost"
                @click="handleStartGame"
                :disabled="!canStartGame || !selectedGame || isStartingGame"
                class="btn btn-primary is-brand !min-h-[58px] !text-lg"
              >
                <Icon :icon="isStartingGame ? 'svg-spinners:180-ring' : 'mdi:play-circle'" class="w-6 h-6" />
                <span>{{ isStartingGame ? 'Starting…' : 'Start the game' }}</span>
              </button>
              <button
                v-else
                @click="handleRingHost"
                :disabled="isRinging || ringHostCooldown > 0"
                class="btn btn-primary"
              >
                <Icon icon="mdi:bell-ring" class="w-5 h-5" />
                {{ isRinging ? 'Ringing…' : ringHostCooldown > 0 ? `Ring again in ${ringHostCooldown}s` : 'Ring the host' }}
              </button>
            </template>
            <button
              v-else-if="isCreating"
              @click="handleCreateRoom"
              :disabled="!createForm.nickname.trim() || isConnecting"
              class="btn btn-primary"
            >
              <Icon :icon="isConnecting ? 'svg-spinners:180-ring' : 'mdi:rocket-launch'" class="w-5 h-5" />
              {{ isConnecting ? 'Connecting…' : 'Create room' }}
            </button>
            <button
              v-else
              @click="handleJoinRoom"
              :disabled="!joinForm.roomCode || joinForm.roomCode.length !== 6 || !joinForm.nickname.trim() || isConnecting"
              class="btn btn-primary is-volt"
            >
              <Icon :icon="isConnecting ? 'svg-spinners:180-ring' : 'mdi:login'" class="w-5 h-5" />
              {{ isConnecting ? 'Connecting…' : 'Join room' }}
            </button>
          </div>
        </StickyActionBar>
      </div>

      <!-- Game phase: redirecting -->
      <div v-else-if="safeRoomState.gamePhase === 'playing' && safeRoomState.currentGame" class="text-center py-24">
        <div class="relative w-20 h-20 mx-auto mb-6">
          <span class="absolute inset-0 rounded-full border-2 border-hot/40 animate-ping" />
          <div class="relative w-20 h-20 rounded-full bg-hot grid place-items-center shadow-hard">
            <Icon icon="mdi:cards-playing" class="w-9 h-9 text-white" />
          </div>
        </div>
        <p class="font-display text-2xl font-extrabold">Dealing the cards…</p>
      </div>
    </div>

    <MultiplayerPaywallModal @success="handlePaywallSuccess" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { Icon } from '@iconify/vue'
import { push } from 'notivue'
import QRCode from 'qrcode'
import { useRoute } from 'vue-router'
import { useMultiplayer } from '~/composables/useMultiplayer'
import { playRingSound, vibrateRing } from '~/composables/useRingSound'
import { usePayment } from '~/composables/usePayment'
import { useGameStore } from '~/stores/game'
import MultiplayerPaywallModal from '~/components/payment/MultiplayerPaywallModal.vue'
import { staggerReveal } from '~/composables/useGameAnimations'

const route = useRoute()

// Multiplayer room state lives in a process-wide singleton (see useMultiplayer.ts),
// not per-request — rendering it during SSR could leak one user's live room into
// another user's server-rendered HTML, so this page is client-only.
definePageMeta({ ssr: false })

const multiplayer = useMultiplayer()
const gameStore = useGameStore()

const {
  isConnected,
  connectionLost,
  roomState,
  error,
  isHost,
  playerCount,
  canStartGame,
  connect,
  retryConnection,
  createRoom,
  joinRoom,
  startGame,
  leaveRoom,
  updateNickname,
  attemptAutoReconnect,
  ringHost,
  clearError,
  paymentRequired,
  clearPaymentRequired,
} = multiplayer

const { passActive, passToken, checkEntitlement, openPaywall } = usePayment()

const isRinging = ref(false)
const ringHostCooldown = ref(0)
let ringCooldownTimer: ReturnType<typeof setInterval> | null = null
let isComponentMounted = true
let pendingConnectTimeout: ReturnType<typeof setTimeout> | null = null

// Animation refs
const headerRef = ref(null)
const mainContentRef = ref(null)

const handleRingHost = () => {
  if (isRinging.value || ringHostCooldown.value > 0) return
  isRinging.value = true
  ringHostCooldown.value = 10
  ringHost()
  setTimeout(() => { isRinging.value = false }, 1000)
  if (ringCooldownTimer) clearInterval(ringCooldownTimer)
  ringCooldownTimer = setInterval(() => {
    ringHostCooldown.value--
    if (ringHostCooldown.value <= 0 && ringCooldownTimer) {
      clearInterval(ringCooldownTimer)
      ringCooldownTimer = null
    }
  }, 1000)
}

// Form state
const isCreating = ref(true)
const createForm = ref({
  roomName: '',
  answerVisibility: 'anonymous' as 'anonymous' | 'public',
  nickname: '',
  gender: 'male' as 'male' | 'female' | 'other',
})
const joinForm = ref({
  roomCode: '',
  nickname: '',
  gender: 'male' as 'male' | 'female' | 'other',
})

const selectedGame = ref<string | null>(null)

const visibilityOptions = [
  { value: 'anonymous' as const, label: 'Anonymous', icon: 'mdi:incognito', copy: 'Answers and votes stay hidden' },
  { value: 'public' as const, label: 'Public', icon: 'mdi:eye', copy: 'Names shown next to answers' },
]
const isConnecting = ref(false)
const isStartingGame = ref(false)
const copied = ref(false)
const qrDataUrl = ref<string | null>(null)
const localError = ref<string | null>(null)
// Tracks which action the paywall was opened for, so a successful payment
// retries the right thing instead of always re-attempting room creation.
const pendingPaywallAction = ref<'create' | 'start'>('create')

// Use local error instead of readonly error from composable
const displayError = computed(() => localError.value || error.value)

const copyRoomCode = async () => {
  if (!safeRoomState.value.roomCode) return
  try {
    await navigator.clipboard.writeText(safeRoomState.value.roomCode)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (err) {
    console.error('Failed to copy:', err)
  }
}

// Safe room state access
const safeRoomState = computed(() => {
  if (!roomState || !roomState.value) {
    return {
      roomId: null,
      roomCode: null,
      roomName: undefined,
      hostSocketId: null,
      players: [],
      maxPlayers: 999,
      answerVisibility: 'anonymous' as const,
      currentGame: null,
      gamePhase: 'lobby' as const,
      currentPrompt: null,
    }
  }
  return roomState.value
})

// Regenerate the join QR whenever a room code appears/changes, so scanning it
// takes a player straight to a pre-filled join form instead of a bare code.
watch(() => safeRoomState.value.roomCode, async (code) => {
  if (!code || typeof window === 'undefined') {
    qrDataUrl.value = null
    return
  }
  try {
    const joinUrl = `${window.location.origin}/lobby?join=1&code=${code}`
    qrDataUrl.value = await QRCode.toDataURL(joinUrl, { width: 180, margin: 1 })
  } catch (e) {
    console.error('Failed to generate join QR code:', e)
    qrDataUrl.value = null
  }
}, { immediate: true })

// Reason the sticky Start Game button is disabled, for the host only —
// non-hosts get the fixed "only the host can start" message instead.
const lobbyActionHint = computed(() => {
  if (!selectedGame.value) return 'Please select a game first'
  if (playerCount.value < 2) return `Need at least 2 players to start (${playerCount.value}/2)`
  if (!canStartGame.value) return 'Waiting for more players...'
  return null
})

// Multiplayer games (excluding single-device only games)
const multiplayerGames = [
  { value: 'truth-or-dare', name: 'Truth or Dare', icon: 'mdi:cards-heart' },
  { value: 'dice-of-desire', name: 'Dice of Desire', icon: 'mdi:dice-6' },
  { value: 'do-or-drink', name: 'Do or Drink', icon: 'mdi:glass-cocktail' },
  { value: 'never-have-i-ever', name: 'Never Have I Ever', icon: 'mdi:hand-back-right' },
  { value: 'most-likely-to', name: 'Most Likely To', icon: 'mdi:account-group-outline' },
  { value: 'would-you-rather', name: 'Would You Rather', icon: 'mdi:help-circle' },
]

const handleCreateRoom = async () => {
  if (!createForm.value.nickname.trim() || isConnecting.value) return

  pendingPaywallAction.value = 'create'
  if (!passActive.value) {
    openPaywall()
    return
  }

  isConnecting.value = true
  localError.value = null

  try {
    // Connect first
    const socket = connect()
    if (!socket) {
      localError.value = 'Failed to initialize connection'
      isConnecting.value = false
      return
    }

    // Wait for connection to be established (max 3 seconds)
    let attempts = 0
    while (!isConnected.value && attempts < 15 && isComponentMounted) {
      await new Promise(resolve => setTimeout(resolve, 200))
      attempts++
    }

    if (!isComponentMounted) return

    if (!isConnected.value) {
      localError.value = 'Connection timeout. Please refresh and try again.'
      isConnecting.value = false
      return
    }

    // Create room
    createRoom({
      roomName: createForm.value.roomName || undefined,
      answerVisibility: createForm.value.answerVisibility,
      nickname: createForm.value.nickname,
      gender: createForm.value.gender,
      passToken: passToken.value,
    })

    // Store room info for reconnection (will be updated when room is created)
    // Update nickname and gender after room is created
    pendingConnectTimeout = setTimeout(() => {
      if (!isComponentMounted) return
      // Only update nickname / persist room info if the room actually got created —
      // room:create can be rejected server-side (e.g. payment required), in which case
      // roomCode is never set and there's no room to update.
      if (roomState.value.roomCode) {
        updateNickname(createForm.value.nickname, createForm.value.gender)
        localStorage.setItem('multiplayer_room', JSON.stringify({
          roomCode: roomState.value.roomCode,
          nickname: createForm.value.nickname,
          gender: createForm.value.gender,
          isHost: true,
        }))
      }
      isConnecting.value = false
    }, 500)
  } catch (err) {
    console.error('Error creating room:', err)
    localError.value = 'Failed to create room. Please try again.'
    isConnecting.value = false
  }
}

const handleJoinRoom = async () => {
  if (!joinForm.value.roomCode || joinForm.value.roomCode.length !== 6) return
  if (!joinForm.value.nickname.trim() || isConnecting.value) return

  isConnecting.value = true
  localError.value = null

  try {
    // Connect first
    const socket = connect()
    if (!socket) {
      localError.value = 'Failed to initialize connection'
      isConnecting.value = false
      return
    }

    // Wait for connection to be established (max 3 seconds)
    let attempts = 0
    while (!isConnected.value && attempts < 15 && isComponentMounted) {
      await new Promise(resolve => setTimeout(resolve, 200))
      attempts++
    }

    if (!isComponentMounted) return

    if (!isConnected.value) {
      localError.value = 'Connection timeout. Please refresh and try again.'
      isConnecting.value = false
      return
    }

    // Join room
    joinRoom(joinForm.value.roomCode, joinForm.value.nickname, joinForm.value.gender)

    // Store room info for reconnection
    localStorage.setItem('multiplayer_room', JSON.stringify({
      roomCode: joinForm.value.roomCode,
      nickname: joinForm.value.nickname,
      gender: joinForm.value.gender,
    }))

    // Update nickname and gender after joining (in case joinRoom doesn't accept gender)
    pendingConnectTimeout = setTimeout(() => {
      if (!isComponentMounted) return
      updateNickname(joinForm.value.nickname, joinForm.value.gender)
      isConnecting.value = false
    }, 500)
  } catch (err) {
    console.error('Error joining room:', err)
    localError.value = 'Failed to join room. Please try again.'
    isConnecting.value = false
  }
}

const handleStartGame = () => {
  if (!selectedGame.value || !canStartGame.value) return

  pendingPaywallAction.value = 'start'
  isStartingGame.value = true
  gameStore.setSelectedGame(selectedGame.value as any)
  startGame(selectedGame.value, undefined, passToken.value)

  // Navigation happens reactively once the server confirms gamePhase → 'playing'
  // (see the roomState.gamePhase watcher below). Every client — host included —
  // goes through that single path instead of the host also firing its own
  // immediate navigateTo, which used to race the server round-trip and could
  // flash the game screen before bouncing back if the start was rejected.
}

const handleLeaveRoom = () => {
  leaveRoom()
  navigateTo('/')
}

// Watch for game phase changes
watch(() => roomState.value.gamePhase, (newPhase) => {
  if (newPhase === 'playing' && roomState.value.currentGame) {
    // Store room info with nickname
    if (roomState.value.roomCode) {
      const existingInfo = localStorage.getItem('multiplayer_room')
      let roomInfo: any = {}
      if (existingInfo) {
        try {
          roomInfo = JSON.parse(existingInfo)
        } catch (e) {
          roomInfo = {}
        }
      }
      localStorage.setItem('multiplayer_room', JSON.stringify({
        ...roomInfo,
        roomCode: roomState.value.roomCode,
        isHost: isHost.value,
        answerVisibility: roomState.value.answerVisibility,
      }))
    }

    // Navigate to multiplayer game
    navigateTo(`/multiplayer/${roomState.value.currentGame}`)
  }
})

let hostRingHandler: ((e: Event) => void) | null = null

const handlePaywallSuccess = () => {
  if (pendingPaywallAction.value === 'start') {
    handleStartGame()
  } else {
    handleCreateRoom()
  }
}

watch(paymentRequired, (blocked) => {
  if (blocked) {
    isConnecting.value = false
    isStartingGame.value = false
    clearPaymentRequired()
    openPaywall()
  }
})

// Any room:error (start rejected, room full, etc.) means "Start Game" didn't
// go through — clear the pending state so the button doesn't stay stuck.
watch(error, (message) => {
  if (message) {
    isStartingGame.value = false
  }
})

onMounted(() => {
  connect()
  checkEntitlement()

  // Arriving via a scanned join QR: jump to the Join tab and pre-fill the code.
  if (route.query.join === '1' && typeof route.query.code === 'string') {
    isCreating.value = false
    joinForm.value.roomCode = route.query.code.toUpperCase().replace(/[^A-Z0-9]/g, '')
  }

  // Host ring: show toast + sound when a player rings (host is on lobby)
  if (typeof window !== 'undefined') {
    hostRingHandler = (event: Event) => {
      const data = (event as CustomEvent<{ playerName: string; message: string }>).detail
      vibrateRing()
      playRingSound()
      push.warning({ title: '🔔 Someone is waiting!', message: data.message, duration: 6000 })
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('🔔 Players are waiting!', { body: data.message })
      }
    }
    window.addEventListener('host-ring', hostRingHandler)
  }

  // Watch for connection and auto-reconnect
  watch(isConnected, (connected) => {
    if (connected && typeof window !== 'undefined') {
      const roomInfo = localStorage.getItem('multiplayer_room')
      if (roomInfo && !roomState.value?.roomCode) {
        try {
          const info = JSON.parse(roomInfo)
          if (info.roomCode && info.nickname) {
            // Update form values
            joinForm.value.roomCode = info.roomCode
            joinForm.value.nickname = info.nickname
            joinForm.value.gender = info.gender || 'male'
            isCreating.value = false

            // Rejoin room using the composable method
            setTimeout(() => {
              if (!isComponentMounted) return
              console.log('🔄 Auto-reconnecting to room from lobby:', info.roomCode)
              attemptAutoReconnect()
            }, 300)
          }
        } catch (e) {
          console.error('Failed to parse room info:', e)
          localStorage.removeItem('multiplayer_room')
        }
      }
    }
  }, { immediate: true })

  staggerReveal([headerRef.value, mainContentRef.value])
})

onBeforeUnmount(() => {
  isComponentMounted = false
  if (pendingConnectTimeout) {
    clearTimeout(pendingConnectTimeout)
    pendingConnectTimeout = null
  }
  if (ringCooldownTimer) {
    clearInterval(ringCooldownTimer)
    ringCooldownTimer = null
  }
  if (typeof window !== 'undefined' && hostRingHandler) {
    window.removeEventListener('host-ring', hostRingHandler)
    hostRingHandler = null
  }
})
</script>

<style scoped>
.lobby-page {
  min-height: 100vh;
  min-height: 100dvh;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s, transform 0.4s var(--ease-out-expo);
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.lobby-sticky-header {
  position: sticky;
  top: 0;
  z-index: 20;
  padding: 0.75rem 0;
  margin: -0.75rem 0 0;
  background: linear-gradient(to bottom, rgba(7, 6, 12, 0.92), rgba(7, 6, 12, 0.7) 70%, rgba(7, 6, 12, 0));
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
}

/* ---------- room hero ---------- */
.room-glow {
  position: absolute;
  top: -40%;
  left: -10%;
  width: 70%;
  height: 120%;
  background: radial-gradient(ellipse at center, rgba(255, 45, 111, 0.22), transparent 65%);
  pointer-events: none;
}
.code-tiles {
  position: relative;
  display: inline-flex;
  gap: 0.4rem;
}
.code-tile {
  display: grid;
  place-items: center;
  width: clamp(2.6rem, 11vw, 3.4rem);
  height: clamp(3.2rem, 13vw, 4.1rem);
  border-radius: 14px;
  font-size: clamp(1.6rem, 7vw, 2.2rem);
  font-weight: 800;
  color: #fff;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.02)),
    rgba(255, 45, 111, 0.12);
  border: 1px solid rgba(255, 45, 111, 0.4);
  box-shadow: 0 12px 30px -14px rgba(255, 45, 111, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.15);
  animation: tile-in 0.7s var(--ease-spring) both;
  transition: translate 0.3s var(--ease-spring), border-color 0.2s ease;
}
.code-tiles:hover .code-tile {
  border-color: rgba(255, 181, 71, 0.7);
}
.code-tiles:hover .code-tile:nth-child(odd) {
  translate: 0 -3px;
}
.code-tiles:hover .code-tile:nth-child(even) {
  translate: 0 3px;
}
@keyframes tile-in {
  from {
    opacity: 0;
    transform: translateY(18px) rotateX(-70deg);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.copied-flag {
  position: absolute;
  top: -2.1rem;
  left: 50%;
  translate: -50% 0;
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  background-image: var(--grad-volt);
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 800;
  white-space: nowrap;
}
.pop-enter-active {
  transition: opacity 0.2s ease, transform 0.45s var(--ease-spring);
}
.pop-leave-active {
  transition: opacity 0.2s ease;
}
.pop-enter-from {
  opacity: 0;
  transform: translateY(8px) scale(0.7);
}
.pop-leave-to {
  opacity: 0;
}
.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.8rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 0.8rem;
  font-weight: 600;
  color: rgba(247, 243, 255, 0.75);
}
.qr-frame {
  position: relative;
  padding: 0.6rem;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  overflow: hidden;
  box-shadow: 0 20px 50px -20px rgba(255, 45, 111, 0.5);
}
.qr-scan {
  position: absolute;
  left: 0.6rem;
  right: 0.6rem;
  top: 0.6rem;
  height: 3px;
  border-radius: 999px;
  background: var(--grad-brand);
  box-shadow: 0 0 18px 4px rgba(255, 45, 111, 0.55);
  animation: qr-scan 2.6s ease-in-out infinite;
}
@keyframes qr-scan {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(160px);
  }
}

/* ---------- seats ---------- */
.seat {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.75rem;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.07);
  transition: opacity 0.3s ease, border-color 0.3s ease;
}
.seat.is-host {
  border-color: rgba(255, 181, 71, 0.35);
  background: rgba(255, 181, 71, 0.05);
}
.seat.is-away {
  opacity: 0.5;
}
.seat.is-empty {
  border-style: dashed;
  background: transparent;
}
.seat-enter-active {
  transition: opacity 0.45s ease, transform 0.6s var(--ease-spring);
}
.seat-leave-active {
  transition: opacity 0.25s ease, transform 0.3s ease;
  position: absolute;
}
.seat-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.9);
}
.seat-leave-to {
  opacity: 0;
  transform: scale(0.9);
}
.seat-move {
  transition: transform 0.45s var(--ease-out-expo);
}

/* ---------- game picker ---------- */
.lobby-game {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  min-height: 112px;
  padding: 0.9rem;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: border-color 0.3s ease, box-shadow 0.3s ease, background-color 0.3s ease, translate 0.35s var(--ease-spring);
}
.lobby-game:not(:disabled):hover {
  translate: 0 -2px;
  border-color: rgba(255, 255, 255, 0.18);
}
.lobby-game:disabled {
  cursor: default;
}
.lobby-game:disabled:not(.is-active) {
  opacity: 0.5;
}
.lobby-game.is-active {
  background: rgba(255, 45, 111, 0.1);
  border-color: rgba(255, 45, 111, 0.7);
  box-shadow: var(--glow-hot);
}
.lobby-game-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  transition: rotate 0.45s var(--ease-spring);
}
.lobby-game.is-active .lobby-game-icon,
.lobby-game:not(:disabled):hover .lobby-game-icon {
  rotate: -8deg;
}
.lobby-game-check {
  position: absolute;
  top: 0.7rem;
  right: 0.7rem;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background-image: var(--grad-hot);
  color: #fff;
  opacity: 0;
  scale: 0.3;
  transition: opacity 0.2s ease, scale 0.45s var(--ease-spring);
}
.lobby-game.is-active .lobby-game-check {
  opacity: 1;
  scale: 1;
}

/* ---------- create/join ---------- */
.tab-thumb {
  position: absolute;
  top: 5px;
  bottom: 5px;
  left: 5px;
  width: calc(50% - 5px - 0.175rem);
  border-radius: 999px;
  background-image: var(--grad-hot);
  box-shadow: 0 8px 24px -8px rgba(255, 45, 111, 0.7);
  transition: transform 0.55s var(--ease-spring);
}
.pill-toggle-btn.tab-active {
  color: #fff;
}
.code-input {
  text-align: center;
  font-size: 1.9rem;
  font-weight: 800;
  letter-spacing: 0.45em;
  text-indent: 0.45em;
  text-transform: uppercase;
  min-height: 68px;
}
.code-input::placeholder {
  letter-spacing: 0.45em;
  color: rgba(247, 243, 255, 0.15);
}
.swap-enter-active,
.swap-leave-active {
  transition: opacity 0.25s ease, transform 0.35s var(--ease-out-expo);
}
.swap-enter-from {
  opacity: 0;
  transform: translateX(16px);
}
.swap-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}
</style>
