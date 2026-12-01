<template>
  <div
    class="min-h-screen bg-nightlife text-paper p-3 sm:p-4 relative overflow-x-hidden overflow-y-auto safe-bottom"
  >
    <!-- Background Icons Pattern -->
    <BackgroundIcons />

    <!-- Rules Modal -->
    <div
      v-if="showRules"
      class="fixed inset-0 bg-ink/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div class="card-poster p-5 sm:p-7 max-w-md w-full my-auto">
        <div class="text-center">
          <p class="eyebrow mb-3">House rules</p>
          <h2 class="font-display text-3xl sm:text-4xl font-extrabold leading-[1] mb-3 text-paper">
            Dice <span class="text-gradient">of</span> Desire
          </h2>
          <p class="mb-6 text-paper/55 text-sm">
            Roll for intimate commands and escalating challenges.
          </p>
        </div>

        <div class="space-y-3 mb-6">
          <div class="bg-white/5 border border-white/10 p-4 rounded-2xl">
            <h3 class="font-display font-extrabold text-base mb-2 flex items-center gap-2.5">
              <span class="w-8 h-8 rounded-xl bg-hot/15 grid place-items-center shrink-0">
                <Icon icon="mdi:account-group" class="w-4.5 h-4.5 text-hot" />
              </span>
              <span>Game modes</span>
            </h3>
            <ul class="list-disc pl-5 space-y-1 text-sm text-paper/80">
              <li>
                <span class="font-semibold text-hot">Free-for-All:</span>
                Roll for any opposite-gender player
              </li>
              <li>
                <span class="font-semibold text-volt">Paired Mode:</span>
                Roll only for your partner
              </li>
            </ul>
          </div>

          <div class="bg-white/5 border border-white/10 p-4 rounded-2xl">
            <h3 class="font-display font-extrabold text-base mb-2 flex items-center gap-2.5">
              <span class="w-8 h-8 rounded-xl bg-volt/15 grid place-items-center shrink-0">
                <Icon icon="mdi:dice-multiple" class="w-4.5 h-4.5 text-volt" />
              </span>
              <span>Special rolls</span>
            </h3>
            <ul class="list-disc pl-5 space-y-1 text-sm text-paper/80">
              <li>
                <span class="font-semibold text-paper">"Your Choice":</span> Target picks
                the action
              </li>
              <li>
                <span class="font-semibold text-paper">Matching numbers:</span> 1 minute
                duration + remove clothing
              </li>
              <li>
                <span class="font-semibold text-hot">Snake eyes (⚀⚀):</span>
                Immediately switch roles
              </li>
              <li>
                <span class="font-semibold text-volt">Double six (⚅⚅):</span>
                Both players perform the action
              </li>
            </ul>
          </div>
        </div>

        <button
          @click="startGame"
          class="btn btn-primary"
        >
          <Icon icon="mdi:dice" class="w-5 h-5" />
          Start game
        </button>
      </div>
    </div>

    <!-- Game Board -->
    <div v-else class="max-w-3xl mx-auto p-1 sm:p-2 relative z-10">
      <!-- Header with Home Button & Game Mode -->
      <div ref="headerRowRef" class="flex items-center justify-between gap-2 mb-5 sm:mb-6">
        <div class="flex gap-2 min-w-0">
          <NuxtLink to="/setup?step=game-selection" class="nav-chip" aria-label="Back">
            <Icon icon="mdi:arrow-left" class="w-4 h-4" />
            <span>Back</span>
          </NuxtLink>
          <NuxtLink to="/" class="nav-chip" aria-label="Home">
            <Icon icon="mdi:home" class="w-4 h-4" />
            <span class="hidden sm:inline">Home</span>
          </NuxtLink>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <span
            class="badge-stamp text-[10px] px-3 py-1.5 border"
            :class="gameMode === 'free-for-all' ? 'border-hot/40 text-hot bg-hot/10' : 'border-volt/40 text-volt bg-volt/10'"
          >
            <Icon
              :icon="gameMode === 'free-for-all' ? 'mdi:account-group' : 'mdi:heart'"
              class="w-3.5 h-3.5"
            />
            <span class="hidden sm:inline">{{
              gameMode === "free-for-all" ? "Free-for-All" : "Paired"
            }}</span>
            <span class="sm:hidden">{{
              gameMode === "free-for-all" ? "FFA" : "Paired"
            }}</span>
          </span>
          <span class="badge-stamp text-[10px] px-3 py-1.5 bg-hot text-white">Lv {{ gameLevel }}</span>
        </div>
      </div>

      <!-- Game Title -->
      <div ref="titleBlockRef" class="text-center mb-5 sm:mb-7">
        <p class="eyebrow mb-3">Pass &amp; play</p>
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold leading-[1] mb-3 px-2 text-paper">
          Dice <span class="text-gradient">of</span> Desire
        </h1>
        <p class="text-paper/55 text-sm sm:text-base px-2">Roll for intimate commands.</p>
      </div>

      <!-- Player Status -->
      <div ref="turnBlockRef" class="card-poster overflow-hidden grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4 mb-4 sm:mb-6 p-3 sm:p-5">
        <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div class="avatar w-10 h-10 sm:w-14 sm:h-14 text-lg sm:text-2xl">
            {{ currentPlayer.name?.charAt(0)?.toUpperCase() }}
          </div>
          <div class="min-w-0">
            <h3 class="eyebrow !text-[10px] before:!hidden">Rolling</h3>
            <p class="text-lg sm:text-3xl font-extrabold font-display flex items-center gap-1.5 min-w-0 leading-tight">
              <span class="truncate">{{ currentPlayer.name }}</span>
              <span class="text-xl sm:text-2xl text-hot flex-shrink-0">{{
                currentPlayer.gender === "male" ? "♂" : "♀"
              }}</span>
            </p>
          </div>
        </div>
        <Icon icon="mdi:arrow-right" class="w-5 h-5 text-paper/30" />
        <div class="flex items-center justify-end gap-2.5 sm:gap-3 min-w-0 text-right">
          <div class="min-w-0">
            <h3 class="eyebrow !text-[10px] before:!hidden">Target</h3>
            <p class="text-lg sm:text-3xl font-extrabold font-display flex items-center justify-end gap-1.5 min-w-0 leading-tight">
              <span class="text-xl sm:text-2xl text-volt flex-shrink-0">{{
                targetPlayer.gender === "male" ? "♂" : "♀"
              }}</span>
              <span class="truncate">{{ targetPlayer.name }}</span>
            </p>
          </div>
          <div class="avatar is-volt w-10 h-10 sm:w-14 sm:h-14 text-lg sm:text-2xl">
            {{ targetPlayer.name?.charAt(0)?.toUpperCase() }}
          </div>
        </div>
      </div>

      <!-- Dice Area -->
      <div
        ref="diceAreaRef"
        class="card-poster p-4 sm:p-6 lg:p-8 mb-4 sm:mb-6"
      >
        <div class="flex justify-center items-end gap-8 sm:gap-14 mb-6 sm:mb-8 pt-6">
          <RollingDie
            ref="bodyDieRef"
            :faces="BODY_PARTS"
            :value="currentRoll.body"
            label="Body part"
            tone="hot"
            from="left"
            :highlight="currentRoll.body === YOUR_CHOICE"
            @tap="handleRollDice"
          />
          <RollingDie
            ref="actionDieRef"
            :faces="ACTIONS"
            :value="currentRoll.action"
            label="Action"
            tone="volt"
            from="right"
            :highlight="currentRoll.action === YOUR_CHOICE"
            @tap="handleRollDice"
          />
        </div>
        <button
          ref="rollButtonRef"
          @click="handleRollDice($event)"
          :disabled="isRolling || isTimerRunning"
          class="btn btn-primary sm:text-lg"
        >
          <Icon
            v-if="isRolling"
            icon="svg-spinners:3-dots-fade"
            class="w-6 h-6"
          />
          <Icon v-else icon="mdi:dice" class="w-6 h-6" />
          {{ isRolling ? "Rolling..." : "Roll the dice" }}
        </button>
      </div>

      <!-- Result Display -->
      <div
        v-if="currentResult"
        ref="resultPanelRef"
        class="card-face is-volt p-4 sm:p-6 pt-10 sm:pt-10 mb-4 sm:mb-6"
      >
        <div class="card-index card-index-tl text-volt"><Icon icon="mdi:dice-multiple" class="w-3.5 h-3.5" />R</div>
        <div class="card-index card-index-br text-volt"><Icon icon="mdi:dice-multiple" class="w-3.5 h-3.5" />R</div>

        <h3
          class="font-display text-xl sm:text-2xl font-extrabold mb-3 sm:mb-4 text-center flex items-center justify-center gap-2"
        >
          <Icon icon="mdi:fire" class="w-5 h-5 sm:w-6 sm:h-6 text-hot" />
          <span class="text-paper">Your <span class="text-gradient">command</span></span>
          <Icon icon="mdi:fire" class="w-5 h-5 sm:w-6 sm:h-6 text-hot" />
        </h3>
        <div
          class="bg-white/5 border border-white/10 rounded-2xl p-3 sm:p-5 mb-4 sm:mb-6 text-center"
        >
          <div class="flex items-center justify-center gap-3 sm:gap-4">
            <p ref="resultTextRef" class="font-display text-lg sm:text-2xl lg:text-3xl font-extrabold text-center leading-snug px-1 sm:px-2 text-paper flex-1 min-w-0 break-words">{{ currentResult }}</p>

            <!-- Hesitation timer: kept small and beside the result text so it no longer pushes Completed/Failed down the card -->
            <div ref="timerWrapRef" class="relative w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 flex-shrink-0">
              <svg class="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  stroke-width="3"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  :stroke="secondsLeft <= 5 ? '#ff5c6c' : '#ffb547'"
                  stroke-width="3"
                  stroke-linecap="round"
                  :stroke-dasharray="`${timerPercent}, 100`"
                />
              </svg>
              <span
                ref="secondsTextRef"
                class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 font-display font-extrabold text-[10px] sm:text-xs tabular-nums"
                :class="secondsLeft <= 5 ? 'text-wine' : 'text-paper'"
              >
                {{ secondsLeft }}s
              </span>
            </div>
          </div>
          <p
            v-if="specialEffect"
            class="badge-stamp mt-4 text-[11px] sm:text-xs bg-volt text-ink px-5 py-2.5 mx-auto max-w-full"
          >
            <Icon :icon="specialEffectIcon" class="w-5 h-5" />
            {{ specialEffect }}
          </p>
        </div>

        <!-- Primary action: now directly after the result text/pill instead of below the timer graphic; sticky so it stays reachable regardless of card height -->
        <StickyActionBar>
          <div class="flex gap-2 sm:gap-3 justify-center w-full">
            <button
              @click="handleCompleteAction($event)"
              class="btn btn-primary is-volt flex-1 !px-4"
            >
              <Icon icon="mdi:check-bold" class="w-4 h-4 sm:w-5 sm:h-5" />
              Completed
            </button>
            <button
              @click="handleFailAction($event)"
              class="btn btn-primary flex-1 !px-4"
            >
              <Icon icon="mdi:close-thick" class="w-4 h-4 sm:w-5 sm:h-5" />
              Failed
            </button>
          </div>
        </StickyActionBar>
      </div>

      <!-- History: collapsed by default so it doesn't eat gameplay space -->
      <div class="card-poster overflow-hidden" data-aos="fade-up">
        <button
          type="button"
          @click="toggleLog"
          class="w-full flex items-center justify-between p-4 text-paper/70 hover:text-paper transition-colors"
        >
          <span class="flex items-center gap-2.5">
            <Icon icon="mdi:history" class="w-5 h-5 text-hot" />
            <span class="eyebrow before:!hidden">Game history</span>
            <span v-if="history.length" class="bg-white/10 text-paper/60 text-xs px-2 py-0.5 rounded-full font-medium">{{ history.length }}</span>
          </span>
          <Icon icon="mdi:chevron-down" class="w-5 h-5 transition-transform duration-200" :class="{ 'rotate-180': logExpanded }" />
        </button>
        <div ref="logBodyRef" class="overflow-hidden" style="height: 0">
          <ul class="space-y-2 sm:space-y-3 max-h-40 sm:max-h-52 overflow-y-auto px-4 pb-4 text-xs sm:text-sm">
            <li
              v-for="(item, index) in history"
              :key="index"
              class="py-2.5 px-3 rounded-xl bg-white/[0.04] group"
            >
              <div class="flex justify-between items-start gap-2">
                <div class="min-w-0">
                  <p class="font-semibold text-paper">
                    <span class="text-hot">{{ item.roller }}</span> →
                    <span class="text-volt">{{ item.target }}</span
                    >:
                  </p>
                  <p class="mt-1 text-paper/80 break-words">{{ item.result }}</p>
                  <p
                    v-if="item.special"
                    class="text-volt text-xs sm:text-sm mt-1 flex items-center gap-1"
                  >
                    <Icon :icon="getEffectIcon(item.special)" class="w-4 h-4" />
                    {{ item.special }}
                  </p>
                </div>
                <span class="flex-shrink-0">
                  <Icon
                    v-if="item.status === 'completed'"
                    icon="mdi:check-circle"
                    class="w-5 h-5 text-volt"
                  />
                  <Icon
                    v-else-if="item.status === 'failed'"
                    icon="mdi:close-circle"
                    class="w-5 h-5 text-hot"
                  />
                </span>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from "vue";
import { Icon } from "@iconify/vue";
import gsap from "gsap";
import { useGameStore } from "~/stores/game";
import { navigateTo } from "#app";
import { BODY_PARTS, ACTIONS, YOUR_CHOICE, rollDicePair, describeRoll } from "~/utils/diceOfDesire";
import { staggerReveal, punchScale, tickPulse, shake, celebrateBurst } from "~/composables/useGameAnimations";
// Sessionless: no server session polling

const gameStore = useGameStore();
// Logs how long the game lasted (no database cards to count in this game).
useCardTracking({ game: "dice-of-desire", players: () => gameStore.players.length });

// Dice faces + compatibility rules live in utils/diceOfDesire.ts (shared with multiplayer).

// Load game data from localStorage
const getLocalStorage = (key, defaultValue) => {
  if (typeof window !== "undefined" && window.localStorage) {
    const value = window.localStorage.getItem(key);
    if (!value) return defaultValue;
    try {
      return JSON.parse(value);
    } catch (e) {
      console.error(`Failed to parse localStorage key "${key}":`, e);
      return defaultValue;
    }
  }
  return defaultValue;
};

// Game State
const showRules = ref(true);
const isRolling = ref(false);
const isTimerRunning = ref(false);
const secondsLeft = ref(30);
const timerPercent = ref(100);
const timer = ref(null);
const specialEffect = ref("");
const specialEffectIcon = ref("mdi:star");
const gameMode = ref("free-for-all"); // 'free-for-all' or 'relationship'
const gameLevel = ref(1);
const currentRoll = ref({ body: "", action: "" });
const currentResult = ref("");
const history = ref([]);
const logExpanded = ref(false);

// Animation refs
const headerRowRef = ref(null);
const titleBlockRef = ref(null);
const turnBlockRef = ref(null);
const diceAreaRef = ref(null);
const bodyDieRef = ref(null);
const actionDieRef = ref(null);
const rollButtonRef = ref(null);
const resultPanelRef = ref(null);
const resultTextRef = ref(null);
const timerWrapRef = ref(null);
const secondsTextRef = ref(null);
const logBodyRef = ref(null);

// Load players from game store
const players = computed(() => gameStore.players);

// Set game mode from store
watch(() => gameStore.gameMode, (newMode) => {
  if (newMode) {
    gameMode.value = newMode;
  }
}, { immediate: true });

// Computed Properties
const currentPlayer = computed(() => gameStore.currentPlayer || {});
const targetPlayer = computed(() => {
  if (players.value.length === 0) return {};

  if (gameMode.value === "relationship") {
    // In paired mode, target is always the partner
    return (
      players.value.find((p) => p.id === currentPlayer.value.partnerId) || {}
    );
  }

  // Free-for-all mode - find opposite gender
  const oppositeGenderPlayers = players.value.filter(
    (p) =>
      p.id !== currentPlayer.value.id && p.gender !== currentPlayer.value.gender
  );

  // If no opposite gender, just pick someone else
  if (oppositeGenderPlayers.length === 0) {
    return players.value.find((p) => p.id !== currentPlayer.value.id) || {};
  }

  return oppositeGenderPlayers[
    Math.floor(Math.random() * oppositeGenderPlayers.length)
  ];
});

// Lifecycle Hooks
onMounted(() => {
  // Load game state from store
  gameStore.loadFromLocalStorage();

  // Set game mode from store
  if (gameStore.gameMode) {
    gameMode.value = gameStore.gameMode;
  }

  // Redirect if no players
  if (players.value.length === 0) {
    navigateTo('/setup?game=dice-of-desire');
  }
});

onBeforeUnmount(() => {
  clearInterval(timer.value);
});

// Helper Functions
const getEffectIcon = (effectText) => {
  if (effectText.includes("Snake Eyes")) return "mdi:dice-1";
  if (effectText.includes("Double Six")) return "mdi:dice-6";
  if (effectText.includes("Matching")) return "mdi:heart";
  if (effectText.includes("remove clothing")) return "mdi:tshirt-crew-off";
  return "mdi:star";
};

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
        { height: targetHeight, duration: 0.35, ease: 'power2.out', onComplete: () => gsap.set(logBodyRef.value, { height: 'auto' }) }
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

// Game Logic
const startGame = () => {
  showRules.value = false;
  nextTick(() => {
    staggerReveal([headerRowRef.value, titleBlockRef.value, turnBlockRef.value, diceAreaRef.value]);
  });
};

const rollDice = async () => {
  if (isRolling.value || isTimerRunning.value) return;

  // Reset previous result
  currentResult.value = "";
  specialEffect.value = "";
  isRolling.value = true;

  // Decide the outcome first (always a compatible pair), then throw the dice
  // so they physically land on it.
  const { body: bodyPart, action, bodyIndex, actionIndex } = rollDicePair();
  try {
    await Promise.all([
      bodyDieRef.value?.roll(bodyPart),
      actionDieRef.value?.roll(action, { delay: 0.12 }),
    ]);
  } catch (e) {
    console.error("Dice animation failed:", e);
  }
  currentRoll.value = { body: bodyPart, action: action };
  // Check for special combinations
  let timerDuration = 30;

  // Snake Eyes (1+1)
  if (bodyIndex === 0 && actionIndex === 0) {
    specialEffect.value = "Snake Eyes! Switch roles immediately";
    specialEffectIcon.value = "mdi:account-switch";
    switchRoles();
  }
  // Double Six (6+6 - assuming 6 is the last index)
  else if (
    bodyIndex === BODY_PARTS.length - 1 &&
    actionIndex === ACTIONS.length - 1
  ) {
    specialEffect.value = "Double Six! Both players perform the action";
    specialEffectIcon.value = "mdi:account-multiple";
    timerDuration = 45;
  }
  // Matching numbers
  else if (bodyIndex === actionIndex) {
    specialEffect.value = "Matching! 1 minute + remove clothing";
    specialEffectIcon.value = "mdi:heart";
    timerDuration = 60;
  }

  // Try database for DICE_OF_DESIRE as a DO card at intensity mapped from randomness (optional)
  // You can keep local logic only; leaving DB fetch out here since dice is compositional
  currentResult.value = describeRoll(action, bodyPart);
  startTimer(timerDuration);

  // Add to history
  history.value.unshift({
    roller: currentPlayer.value.name,
    target: targetPlayer.value.name,
    result: currentResult.value,
    special: specialEffect.value,
    status: null,
  });

  isRolling.value = false;

  // Reveal beat: the result text settles in after the tumble.
  await nextTick();
  if (resultTextRef.value) {
    gsap.fromTo(resultTextRef.value, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' });
  }
};

const handleRollDice = (evt) => {
  if (isRolling.value || isTimerRunning.value) return;
  if (evt?.currentTarget?.tagName === 'BUTTON') punchScale(evt.currentTarget);
  rollDice();
};

const startTimer = (duration) => {
  clearInterval(timer.value);
  isTimerRunning.value = true;
  secondsLeft.value = duration;
  const totalDuration = duration;

  timer.value = setInterval(() => {
    secondsLeft.value--;
    timerPercent.value = (secondsLeft.value / totalDuration) * 100;
    tickPulse(secondsTextRef.value, { scale: secondsLeft.value <= 5 ? 1.4 : 1.15 });
    if (secondsLeft.value === 5) {
      shake(timerWrapRef.value);
    }

    if (secondsLeft.value <= 0) {
      clearInterval(timer.value);
      isTimerRunning.value = false;
      if (history.value.length > 0) {
        history.value[0].status = "failed";
      }
      // no server turn advance
    }
  }, 1000);
};

const switchRoles = () => {
  gameStore.nextTurn();
};

const nextTurn = () => {
  switchRoles();
  currentResult.value = "";
  specialEffect.value = "";
  isTimerRunning.value = false;
  clearInterval(timer.value);
};

const completeAction = () => {
  clearInterval(timer.value);
  if (history.value.length > 0) {
    history.value[0].status = "completed";
  }
  setTimeout(nextTurn, 500);

  // Increase game level occasionally
  if (Math.random() > 0.7) {
    gameLevel.value = Math.min(gameLevel.value + 1, 5);
  }
};

const handleCompleteAction = (evt) => {
  celebrateBurst(evt?.currentTarget);
  completeAction();
};

const failAction = () => {
  clearInterval(timer.value);
  if (history.value.length > 0) {
    history.value[0].status = "failed";
  }
  setTimeout(nextTurn, 500);
};

const handleFailAction = (evt) => {
  punchScale(evt?.currentTarget);
  failAction();
};
</script>



<style>
@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}
.animate-float {
  animation: float 6s ease-in-out infinite;
}

</style>
