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
        Dice of <span class="text-gradient">Desire</span>
      </h1>
      <p class="text-paper/55 text-sm font-medium">
        The host rolls — everyone watches it land.
      </p>
    </div>

    <!-- Turn Indicator - always show when playing -->
    <div v-if="roomState.gamePhase === 'playing'" class="mb-4 sm:mb-6">
      <TurnIndicator v-if="currentPlayer" :current-player="currentPlayer" />
      <div v-else class="card-poster p-4 sm:p-5 text-center flex items-center justify-center gap-2.5">
        <Icon icon="svg-spinners:3-dots-fade" class="w-5 h-5 text-hot" />
        <p class="text-paper/60 text-sm sm:text-base">Waiting to see whose turn…</p>
      </div>
    </div>

    <!-- Target Player (if any) -->
    <div v-if="targetPlayer" class="flex justify-center mb-4 sm:mb-6">
      <div class="inline-flex items-center gap-3 max-w-full rounded-2xl bg-white/5 border border-white/10 pl-2 pr-5 py-2">
        <span class="avatar is-volt w-10 h-10 text-sm">{{ targetPlayer.nickname?.charAt(0)?.toUpperCase() }}</span>
        <span class="min-w-0 text-left">
          <span class="block text-[10px] font-display font-semibold uppercase tracking-[0.2em] text-paper/50">Target</span>
          <span class="block text-base sm:text-lg font-display font-extrabold text-paper truncate leading-tight">{{ targetPlayer.nickname }}</span>
        </span>
      </div>
    </div>

    <!-- Dice Area -->
    <div class="card-poster p-5 sm:p-6 md:p-8 mb-4 sm:mb-6">
      <div class="flex justify-center items-end gap-8 sm:gap-14 mb-6 sm:mb-8 pt-6">
        <RollingDie
          ref="bodyDieRef"
          :faces="BODY_PARTS"
          :value="currentRoll.body"
          label="Body part"
          tone="hot"
          from="left"
          :highlight="currentRoll.body === YOUR_CHOICE"
          @tap="isHost && handleRoll()"
        />
        <RollingDie
          ref="actionDieRef"
          :faces="ACTIONS"
          :value="currentRoll.action"
          label="Action"
          tone="volt"
          from="right"
          :highlight="currentRoll.action === YOUR_CHOICE"
          @tap="isHost && handleRoll()"
        />
      </div>
      <p v-if="privateRollFor" class="flex items-center justify-center gap-2 text-center text-paper/55 text-sm mb-4">
        <Icon icon="mdi:eye-off" class="w-4 h-4 text-volt" />
        Rolled privately for <span class="font-semibold text-paper">{{ privateRollFor }}</span>
      </p>
      <button
        v-if="isHost"
        @click="handleRoll"
        :disabled="isRolling || isTimerRunning"
        class="btn btn-primary is-brand"
      >
        <Icon v-if="isRolling" icon="svg-spinners:3-dots-fade" class="w-5 h-5 sm:w-6 sm:h-6" />
        <Icon v-else icon="mdi:dice-multiple" class="w-5 h-5 sm:w-6 sm:h-6" />
        {{ isRolling ? "Rolling…" : "Roll the dice" }}
      </button>
      <p v-else class="flex items-center justify-center gap-2 text-center text-paper/55 text-sm mt-1">
        <span class="live-dot !bg-volt" />
        Waiting for the host to roll…
      </p>
    </div>

    <!-- Result Display -->
    <div v-if="currentResult" class="card-face p-5 sm:p-7 md:p-8 mb-4 sm:mb-6">
      <div class="card-index card-index-tl text-hot"><Icon icon="mdi:fire" class="w-3.5 h-3.5" />CMD</div>
      <div class="card-index card-index-br text-hot"><Icon icon="mdi:fire" class="w-3.5 h-3.5" />CMD</div>

      <div class="mb-4 sm:mb-6 mt-3 sm:mt-0 flex justify-center">
        <div ref="typeBadgeRef" class="badge-stamp bg-hot text-white px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base">
          <Icon icon="mdi:fire" class="w-5 h-5 sm:w-6 sm:h-6" />
          Your command
        </div>
      </div>

      <!-- Result text + a smaller inline timer ring beside it, instead of a
           full-size ring stacked above the action buttons, so Completed/
           Failed stay reachable without extra scrolling. -->
      <div class="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 mb-5">
        <div class="flex-1 min-w-0 w-full">
          <p ref="questionTextRef" class="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-center sm:text-left leading-tight px-1 sm:px-2 text-paper break-words">
            {{ currentResult }}
          </p>
          <div v-if="specialEffect" class="flex justify-center sm:justify-start mt-4">
            <p class="text-volt font-display font-bold text-xs sm:text-sm inline-flex items-center gap-2 bg-volt/10 border border-volt/30 rounded-full px-4 sm:px-5 py-2 sm:py-2.5">
              <Icon :icon="specialEffectIcon" class="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              {{ specialEffect }}
            </p>
          </div>
        </div>

        <!-- Timer: smaller, beside the text rather than a large block above the buttons -->
        <div class="relative w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0">
          <svg class="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              stroke-width="3"
            />
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              :stroke="secondsLeft <= 5 ? '#ff2d6f' : '#ffb547'"
              stroke-width="3"
              stroke-linecap="round"
              :stroke-dasharray="`${timerPercent}, 100`"
            />
          </svg>
          <div class="absolute inset-0 grid place-items-center">
            <span
              ref="timerNumberRef"
              class="text-lg sm:text-xl font-display font-extrabold tabular-nums"
              :class="secondsLeft <= 5 ? 'text-wine' : 'text-paper'"
            >
              {{ secondsLeft }}s
            </span>
          </div>
        </div>
      </div>

      <StickyActionBar v-if="isHost">
        <div class="grid grid-cols-2 gap-3 sm:gap-4 w-full">
          <button
            @click="handleCompleteAction"
            class="btn btn-primary is-volt"
          >
            <Icon icon="mdi:check-bold" class="w-5 h-5" />
            Completed
          </button>
          <button
            @click="handleFailAction"
            class="btn btn-primary"
          >
            <Icon icon="mdi:close-thick" class="w-5 h-5" />
            Failed
          </button>
        </div>
      </StickyActionBar>
      <p v-else class="flex items-center justify-center gap-2 text-paper/55 text-sm text-center">
        <span class="live-dot !bg-volt" />
        Waiting for the host — completed or failed
      </p>
    </div>

    <!-- History: collapsed by default so it doesn't eat gameplay space -->
    <div class="card-poster overflow-hidden">
      <button
        type="button"
        @click="toggleLog"
        class="w-full flex items-center justify-between gap-3 p-4 sm:px-5 text-paper/80 hover:text-paper transition-colors"
      >
        <span class="flex items-center gap-2.5">
          <span class="grid place-items-center w-8 h-8 rounded-full bg-white/5 border border-white/10">
            <Icon icon="mdi:history" class="w-4 h-4 text-iris" />
          </span>
          <span class="font-display font-bold text-sm sm:text-base">Game history</span>
          <span v-if="history.length" class="bg-white/10 text-paper/70 text-xs px-2 py-0.5 rounded-full font-semibold">{{ history.length }}</span>
        </span>
        <Icon icon="mdi:chevron-down" class="w-5 h-5 transition-transform duration-200" :class="{ 'rotate-180': logExpanded }" />
      </button>
      <div ref="logBodyRef" class="overflow-hidden" style="height: 0">
        <ul class="space-y-2 text-xs sm:text-sm px-4 sm:px-5 pb-4 max-h-60 overflow-y-auto">
          <li
            v-for="(item, index) in history"
            :key="index"
            class="py-2.5 px-3 rounded-2xl bg-white/5 border border-white/5"
          >
            <div class="flex justify-between items-start gap-2">
              <div class="min-w-0">
                <p class="font-semibold text-paper/90 break-words">
                  <span class="text-hot">{{ item.roller }}</span> →
                  <span class="text-volt">{{ item.target }}</span>
                </p>
                <p class="mt-1 text-paper/75 break-words">{{ item.result }}</p>
                <p v-if="item.special" class="text-volt text-xs sm:text-sm mt-1 flex items-center gap-1">
                  <Icon :icon="getEffectIcon(item.special)" class="w-4 h-4" />
                  {{ item.special }}
                </p>
              </div>
              <Icon
                v-if="item.status === 'completed'"
                icon="mdi:check-circle"
                class="w-5 h-5 text-aqua flex-shrink-0"
              />
              <Icon
                v-else-if="item.status === 'failed'"
                icon="mdi:close-circle"
                class="w-5 h-5 text-wine flex-shrink-0"
              />
            </div>
          </li>
          <li v-if="!history.length" class="py-3 text-center text-paper/45">No rolls yet.</li>
        </ul>
      </div>
    </div>

    <!-- Player List -->
    <MultiplayerPlayerList :players="roomState.players" :current-turn-socket-id="currentPlayer?.socketId" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onBeforeUnmount, onMounted, watch, nextTick, type DeepReadonly } from "vue";
import { Icon } from "@iconify/vue";
import { useRouter } from "vue-router";
import gsap from "gsap";
import { navigateTo } from "#app";
import TurnIndicator from './TurnIndicator.vue';
import WaitingForHost from './WaitingForHost.vue';
import MultiplayerGameHeader from './MultiplayerGameHeader.vue';
import MultiplayerPlayerList from './MultiplayerPlayerList.vue';
import { useMultiplayer, type RoomState } from '~/composables/useMultiplayer';
import { staggerReveal, punchScale, tickPulse, shake, celebrateBurst } from '~/composables/useGameAnimations';
import RollingDie from '~/components/RollingDie.vue';
import { BODY_PARTS, ACTIONS, YOUR_CHOICE, rollDicePair, describeRoll } from '~/utils/diceOfDesire';

interface Props {
  roomState: DeepReadonly<RoomState>;
  isHost: boolean;
  multiplayer: ReturnType<typeof useMultiplayer>;
}

const props = defineProps<Props>();
const router = useRouter();

const handleChangeGame = () => {
  if (!props.isHost) return;
  props.multiplayer.endGame();
  navigateTo("/lobby");
};

const handleBackToLobby = () => {
  // If host, end the game first, otherwise just navigate
  if (props.multiplayer.isHost.value) {
    props.multiplayer.endGame();
  }
  // Navigate immediately - don't wait for socket response
  navigateTo("/lobby");
};

// Use the multiplayer composable's isHost directly for reactivity
const isHost = computed(() => props.multiplayer.isHost.value);

// Dice faces + compatibility rules live in utils/diceOfDesire.ts (shared with pass-and-play).

// Game State
const isRolling = ref(false);
const isTimerRunning = ref(false);
const secondsLeft = ref(30);
const timerPercent = ref(100);
const timer = ref<any>(null);
const specialEffect = ref("");
const specialEffectIcon = ref("mdi:star");
const currentRoll = ref({ body: "", action: "" });
const privateRollFor = ref("");
const currentResult = ref("");
const history = ref<any[]>([]);
const logExpanded = ref(false);

// Animation refs
const headerRowRef = ref<HTMLElement | null>(null);
const titleBlockRef = ref<HTMLElement | null>(null);
const bodyDieRef = ref<InstanceType<typeof RollingDie> | null>(null);
const actionDieRef = ref<InstanceType<typeof RollingDie> | null>(null);
const typeBadgeRef = ref<HTMLElement | null>(null);
const questionTextRef = ref<HTMLElement | null>(null);
const timerNumberRef = ref<HTMLElement | null>(null);
const logBodyRef = ref<HTMLElement | null>(null);

// Collapsed by default so history doesn't permanently eat gameplay space —
// animate the height open/closed rather than a plain v-if.
const toggleLog = () => {
  logExpanded.value = !logExpanded.value;
  nextTick(() => {
    if (!logBodyRef.value) return;
    if (logExpanded.value) {
      const targetHeight = logBodyRef.value.scrollHeight;
      gsap.fromTo(
        logBodyRef.value,
        { height: 0 },
        { height: targetHeight, duration: 0.35, ease: 'power2.out', onComplete: () => { gsap.set(logBodyRef.value, { height: 'auto' }); } }
      );
    } else {
      gsap.fromTo(
        logBodyRef.value,
        { height: logBodyRef.value.scrollHeight },
        { height: 0, duration: 0.28, ease: 'power2.in' }
      );
    }
  });
};

// Who is up: from current prompt or server's nextUpPlayer (before host rolls)
const currentPlayer = computed(() => {
  if (props.roomState.currentPrompt?.player) {
    return props.roomState.currentPrompt.player;
  }
  const next = props.roomState.nextUpPlayer;
  if (next) {
    return { socketId: next.socketId, nickname: next.nickname };
  }
  return null;
});

const lastTurnPlayerId = ref<string | null>(null);

function getNextPlayerAfter(afterSocketId: string | null) {
  const players = props.roomState.players;
  if (!players?.length) return null;
  const list = players.filter((p: any) => p.connected !== false).length ? players.filter((p: any) => p.connected !== false) : players;
  if (!list.length) return null;
  if (!afterSocketId) return { socketId: list[0].socketId, nickname: list[0].nickname, gender: list[0].gender };
  const idx = list.findIndex((p: any) => p.socketId === afterSocketId);
  if (idx === -1) return { socketId: list[0].socketId, nickname: list[0].nickname, gender: list[0].gender };
  const next = list[(idx + 1) % list.length];
  return { socketId: next.socketId, nickname: next.nickname, gender: next.gender };
}

function getPlayerForTurn() {
  const players = props.roomState.players;
  if (!players?.length) return null;
  return getNextPlayerAfter(lastTurnPlayerId.value);
}

// Get host name
const hostName = computed(() => {
  const host = props.roomState.players.find((p: any) => p.isHost);
  return host?.nickname || 'Host';
});


// Get target player (opposite gender if available)
const targetPlayer = computed(() => {
  if (props.roomState.currentPrompt?.target) {
    return props.roomState.currentPrompt.target;
  }
  const players = props.roomState.players;
  if (!players || players.length <= 1) return null;

  const current = currentPlayer.value;
  if (!current) return null;

  // Find opposite gender
  const oppositeGender = players.filter(
    (p: any) =>
      p.socketId !== current.socketId && p.gender && p.gender !== current.gender
  );

  if (oppositeGender.length > 0) {
    return oppositeGender[Math.floor(Math.random() * oppositeGender.length)];
  }

  // Fallback to any other player
  const others = players.filter((p: any) => p.socketId !== current.socketId);
  return others.length > 0
    ? others[Math.floor(Math.random() * others.length)]
    : null;
});

// Helper Functions
const getEffectIcon = (effectText: string) => {
  if (effectText.includes("Snake Eyes")) return "mdi:dice-1";
  if (effectText.includes("Double Six")) return "mdi:dice-6";
  if (effectText.includes("Matching")) return "mdi:heart";
  if (effectText.includes("remove clothing")) return "mdi:tshirt-crew-off";
  return "mdi:star";
};

// ---------------------------------------------------------------- rolling
// Every roll carries a rollId so each device can tell a fresh roll from a
// state echo / reconnect (and the host can skip animating its own echo).
let ownRollId: string | null = null;
let animatedRollId: string | null = null;
let spectatorTimer: ReturnType<typeof setTimeout> | null = null;

const makeRollId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Throw both dice onto the given faces; always resolves. */
async function throwDice(body: string, action: string) {
  try {
    await Promise.all([
      bodyDieRef.value?.roll(body),
      actionDieRef.value?.roll(action, { delay: 0.12 }),
    ]);
  } catch (e) {
    console.error('Dice animation failed:', e);
  }
}

function getSpecial(bodyIndex: number, actionIndex: number) {
  if (bodyIndex === 0 && actionIndex === 0) {
    return { text: "Snake Eyes! Switch roles immediately", icon: "mdi:account-switch", duration: 30 };
  }
  if (bodyIndex === BODY_PARTS.length - 1 && actionIndex === ACTIONS.length - 1) {
    return { text: "Double Six! Both players perform the action", icon: "mdi:account-multiple", duration: 45 };
  }
  if (bodyIndex === actionIndex) {
    return { text: "Matching! 1 minute + remove clothing", icon: "mdi:heart", duration: 60 };
  }
  return { text: "", icon: "mdi:star", duration: 30 };
}

async function revealResult() {
  await nextTick();
  if (typeBadgeRef.value) {
    gsap.fromTo(typeBadgeRef.value, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2.2)' });
  }
  if (questionTextRef.value) {
    gsap.fromTo(questionTextRef.value, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, delay: 0.12, ease: 'power2.out' });
  }
}

// Host: decide a compatible pair, broadcast it immediately (so everyone's
// dice fly at the same moment), then animate locally and reveal on landing.
const rollDice = async () => {
  if (isRolling.value || isTimerRunning.value || !props.isHost) return;

  currentResult.value = "";
  specialEffect.value = "";
  privateRollFor.value = "";
  isRolling.value = true;

  const { body: bodyPart, action, bodyIndex, actionIndex } = rollDicePair();
  const special = getSpecial(bodyIndex, actionIndex);
  const result = describeRoll(action, bodyPart);
  const player = getPlayerForTurn();
  const target = targetPlayer.value;
  const rollId = makeRollId();
  ownRollId = rollId;
  animatedRollId = rollId;

  props.multiplayer.nextRound({
    rollId,
    body: bodyPart,
    action: action,
    result,
    special: special.text,
    player: player ? { socketId: player.socketId, nickname: player.nickname, gender: player.gender } : null,
    target: target ? { socketId: target.socketId, nickname: target.nickname, gender: target.gender } : null,
    timerDuration: special.duration,
  });

  await throwDice(bodyPart, action);

  currentRoll.value = { body: bodyPart, action };
  specialEffect.value = special.text;
  specialEffectIcon.value = special.icon;
  currentResult.value = result;
  startTimer(special.duration);

  history.value.unshift({
    roller: player?.nickname || "Player",
    target: target?.nickname || "Player",
    result,
    special: special.text,
    status: null,
  });

  isRolling.value = false;
  revealResult();
};
const handleRoll = (evt?: MouseEvent) => {
  if (evt?.currentTarget) punchScale(evt.currentTarget as HTMLElement);
  rollDice();
};

const startTimer = (duration: number) => {
  clearInterval(timer.value);
  isTimerRunning.value = true;
  secondsLeft.value = duration;
  const totalDuration = duration;

  timer.value = setInterval(() => {
    secondsLeft.value--;
    timerPercent.value = (secondsLeft.value / totalDuration) * 100;
    tickPulse(timerNumberRef.value, { scale: secondsLeft.value <= 5 ? 1.4 : 1.15 });
    if (secondsLeft.value === 5) {
      shake(timerNumberRef.value);
    }

    if (secondsLeft.value <= 0) {
      clearInterval(timer.value);
      isTimerRunning.value = false;
      if (history.value.length > 0) {
        history.value[0].status = "failed";
      }
    }
  }, 1000);
};

const completeAction = () => {
  clearInterval(timer.value);
  const current = props.roomState.currentPrompt?.player;
  if (current?.socketId) lastTurnPlayerId.value = current.socketId;
  if (history.value.length > 0) {
    history.value[0].status = "completed";
  }
  props.multiplayer.nextRound(null);
  currentResult.value = "";
  specialEffect.value = "";
  isTimerRunning.value = false;
  currentRoll.value = { body: "", action: "" };
};

const failAction = () => {
  clearInterval(timer.value);
  const current = props.roomState.currentPrompt?.player;
  if (current?.socketId) lastTurnPlayerId.value = current.socketId;
  if (history.value.length > 0) {
    history.value[0].status = "failed";
  }
  props.multiplayer.nextRound(null);
  currentResult.value = "";
  specialEffect.value = "";
  isTimerRunning.value = false;
  currentRoll.value = { body: "", action: "" };
};

const handleCompleteAction = (evt: MouseEvent) => {
  celebrateBurst(evt.currentTarget as HTMLElement);
  completeAction();
};

const handleFailAction = (evt: MouseEvent) => {
  punchScale(evt.currentTarget as HTMLElement);
  failAction();
};

// Sync with the room. Fires on the public state update and again when the
// private payload (with the actual body/action) arrives for host + player.
let firstPromptSync = true;
watch(
  () => [props.roomState.currentPrompt?.promptId, props.roomState.currentPrompt?.result, props.roomState.currentPrompt?.rollId] as const,
  async () => {
    const prompt: any = props.roomState.currentPrompt;
    const isFirst = firstPromptSync;
    firstPromptSync = false;
    if (spectatorTimer) {
      clearTimeout(spectatorTimer);
      spectatorTimer = null;
    }

    // Round cleared.
    if (!prompt) {
      currentResult.value = "";
      currentRoll.value = { body: "", action: "" };
      specialEffect.value = "";
      privateRollFor.value = "";
      isTimerRunning.value = false;
      clearInterval(timer.value);
      return;
    }

    const id = prompt.rollId || prompt.promptId;

    // We know what was rolled.
    if (prompt.result) {
      privateRollFor.value = "";
      // Host's own roll: rollDice() already animates and reveals it.
      if (prompt.rollId && prompt.rollId === ownRollId) return;

      const apply = () => {
        currentRoll.value = { body: prompt.body || "", action: prompt.action || "" };
        currentResult.value = prompt.result;
        specialEffect.value = prompt.special || "";
        specialEffectIcon.value = getEffectIcon(prompt.special || "");
        if (prompt.timerDuration) startTimer(prompt.timerDuration);
      };

      // Already shown this roll, or (re)joining mid-round: show it, don't replay.
      if (id === animatedRollId || isFirst) {
        animatedRollId = id;
        apply();
        return;
      }

      animatedRollId = id;
      currentResult.value = "";
      isRolling.value = true;
      await throwDice(prompt.body || "?", prompt.action || "?");
      // A newer roll may have arrived while this one was in the air.
      if (animatedRollId !== id) return;
      isRolling.value = false;
      apply();
      revealResult();
      return;
    }

    // Content is private to the host + selected player. Give the private
    // payload a moment to arrive; if it doesn't, this device is a spectator:
    // still throw the dice, landing on hidden "?" faces.
    // (The host always receives the private payload, so it's never a spectator.)
    if (prompt.promptId && id !== animatedRollId && !isFirst && !isHost.value && !isRolling.value) {
      const pending = prompt.promptId;
      spectatorTimer = setTimeout(async () => {
        spectatorTimer = null;
        const now: any = props.roomState.currentPrompt;
        if (!now || now.promptId !== pending || now.result || animatedRollId === pending) return;
        animatedRollId = pending;
        currentResult.value = "";
        isRolling.value = true;
        await throwDice("?", "?");
        if (animatedRollId !== pending) return;
        isRolling.value = false;
        privateRollFor.value = now.player?.nickname || "the player";
      }, 450);
    } else if (prompt.promptId && isFirst) {
      privateRollFor.value = prompt.player?.nickname || "";
    }
  },
  { immediate: true }
);
onBeforeUnmount(() => {
  clearInterval(timer.value);
  if (spectatorTimer) clearTimeout(spectatorTimer);
});

onMounted(() => {
  nextTick(() => {
    staggerReveal([headerRowRef.value, titleBlockRef.value]);
  });
});
</script>

<style scoped>
@keyframes spin {
  0% {
    transform: rotate(0deg) scale(1);
  }
  50% {
    transform: rotate(180deg) scale(1.1);
  }
  100% {
    transform: rotate(360deg) scale(1);
  }
}
.animate-spin {
  animation: spin 0.8s linear infinite;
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
