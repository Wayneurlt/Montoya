<template>
  <div
    class="min-h-screen bg-nightlife text-paper p-3 sm:p-4 relative overflow-x-hidden overflow-y-auto safe-bottom"
  >
    <!-- Background Icons Pattern -->
    <BackgroundIcons />

    <!-- Main Game Container -->
    <div
      class="max-w-3xl mx-auto p-1 sm:p-2 relative z-10"
    >
      <!-- Home Button & Info -->
      <div ref="headerRowRef" class="flex items-center justify-between gap-2 mb-6">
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
            :class="
              gameMode === 'individual'
                ? 'border-hot/40 text-hot bg-hot/10'
                : gameMode === 'teams'
                ? 'border-volt/40 text-volt bg-volt/10'
                : 'border-iris/40 text-paper bg-iris/10'
            "
          >
            {{
              gameMode === "individual"
                ? "Individual"
                : gameMode === "teams"
                ? "Teams"
                : "Elimination"
            }}
          </span>
          <span class="badge-stamp text-[10px] px-3 py-1.5 bg-hot text-white">
            Lv {{ gameLevel }}
          </span>
        </div>
      </div>

      <!-- Game Title -->
      <div ref="titleBlockRef" class="text-center mb-7 sm:mb-8">
        <p class="eyebrow mb-3">Pass &amp; play</p>
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold leading-[1] mb-3 text-paper">
          Do <span class="text-gradient">or</span> Drink
        </h1>
        <p class="text-paper/55 text-sm sm:text-base">Complete the challenge or take the penalty.</p>
      </div>

      <!-- Game Settings -->
      <div ref="settingsBlockRef" class="mb-6 sm:mb-8">
        <button
          @click="handleToggleSettings($event)"
          class="nav-chip"
          :aria-expanded="showSettings"
        >
          <Icon icon="mdi:tune-variant" class="w-4 h-4 text-volt" />
          Game settings
          <Icon icon="mdi:chevron-down" class="w-4 h-4 transition-transform duration-200" :class="{ 'rotate-180': showSettings }" />
        </button>

        <transition name="slide-down">
          <div
            v-if="showSettings"
            class="mt-3 card-poster p-4 sm:p-5"
          >
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="field-label">Drink amount</label>
                <select
                  v-model="baseDrinkAmount"
                  class="field text-sm"
                >
                  <option value="1">1 sip</option>
                  <option value="2">2 sips</option>
                  <option value="3">3 sips</option>
                  <option value="shot">1 shot</option>
                  <option value="glass">Full glass</option>
                </select>
              </div>

              <div>
                <label class="field-label">Game mode</label>
                <div class="pill-toggle">
                  <button
                    type="button"
                    class="pill-toggle-btn py-2.5 text-xs sm:text-sm"
                    :class="{ 'is-active': gameMode === 'individual' }"
                    @click="setGameMode('individual', $event)"
                  >
                    Individual
                  </button>
                  <button
                    type="button"
                    class="pill-toggle-btn py-2.5 text-xs sm:text-sm"
                    :class="{ 'is-active': gameMode === 'teams', 'is-volt': gameMode === 'teams' }"
                    @click="setGameMode('teams', $event)"
                  >
                    Teams
                  </button>
                  <button
                    type="button"
                    class="pill-toggle-btn py-2.5 text-xs sm:text-sm"
                    :class="{ 'is-active': gameMode === 'elimination' }"
                    @click="setGameMode('elimination', $event)"
                  >
                    Elimination
                  </button>
                </div>
              </div>
            </div>

            <div class="mt-4">
              <label class="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  v-model="enableHouseRules"
                  class="w-4 h-4 rounded accent-[#ff2d6f]"
                />
                <span class="text-sm text-paper/80">Enable house rules</span>
              </label>
            </div>

            <div v-if="enableHouseRules" class="mt-3">
              <label class="field-label">Custom rules</label>
              <textarea
                v-model="houseRules"
                placeholder="Enter your custom house rules..."
                class="field text-sm h-24 resize-none"
              ></textarea>
            </div>
          </div>
        </transition>
      </div>

      <!-- Player Status -->
      <div ref="turnBlockRef" class="card-poster p-4 sm:p-5 mb-6 flex justify-between items-center gap-3 overflow-hidden">
        <div class="flex items-center gap-3 sm:gap-4 min-w-0">
          <div class="avatar w-12 h-12 sm:w-14 sm:h-14 text-xl sm:text-2xl">
            {{ currentPlayer?.name?.charAt(0)?.toUpperCase() }}
          </div>
          <div class="min-w-0">
            <div class="eyebrow !text-[10px]">Now playing</div>
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-2xl sm:text-3xl font-display font-extrabold text-paper truncate leading-tight">{{ currentPlayer?.name }}</span>
              <span class="text-2xl flex-shrink-0 text-hot">{{
                currentPlayer?.gender === "male" ? "♂" : "♀"
              }}</span>
            </div>
          </div>
        </div>
        <div class="text-right flex-shrink-0 rounded-2xl bg-white/5 border border-white/10 px-3 py-2">
          <div class="text-[10px] font-semibold uppercase tracking-[0.16em] text-paper/45">Drinks</div>
          <div class="text-xl font-extrabold font-display flex items-center justify-end gap-1.5 tabular-nums">
            <Icon icon="mdi:glass-cocktail" class="w-5 h-5 text-volt" />
            <span>{{ currentPlayer?.drinks || 0 }}</span>
          </div>
        </div>
      </div>

      <!-- The table: one Challenge deck. Drawing lifts the top card and flies
           it face-up into the play slot; finishing sends it back to the
           bottom of the deck. -->
      <div ref="flipStageRef" class="mb-6">
        <div class="max-w-[145px] sm:max-w-[170px] mx-auto text-center">
          <CardDeck
            ref="deckRef"
            tone="hot"
            label="Challenge"
            index="DD"
            icon="mdi:glass-cocktail"
            :disabled="questionsLoading || isDrawing || !!currentCard"
            :dim="!!currentCard && cardFlipped"
            @draw="handleDrawCard($event)"
          />
        </div>
        <p v-if="!currentCard" class="mt-4 text-center text-sm text-paper/45">
          Tap the deck to draw a card
        </p>

        <!-- Play slot: the real card. Hidden while a FlyingCard is landing on
             it or carrying it away, so the hand-off is seamless. -->
        <div
          v-if="currentCard"
          ref="playSlotRef"
          class="max-w-md mx-auto mt-7"
          :style="{ visibility: cardFlipped ? 'visible' : 'hidden' }"
        >
          <div class="card-face p-8 md:p-10 min-h-[280px] flex items-center justify-center">
            <div class="card-index card-index-tl text-hot"><Icon icon="mdi:cards" class="w-3.5 h-3.5" />DD</div>
            <div class="card-index card-index-br text-hot"><Icon icon="mdi:cards" class="w-3.5 h-3.5" />DD</div>

            <div class="text-center w-full">
              <!-- Level Badge -->
              <div class="mb-6 flex justify-center">
                <div ref="typeBadgeRef" class="badge-stamp px-5 py-2.5 text-sm bg-hot text-white shadow-hard-sm">
                  <Icon :icon="intensityIcon" class="w-6 h-6" />
                  Level {{ currentCard.intensity }}
                </div>
              </div>

              <!-- Challenge Text -->
              <p ref="questionTextRef" class="font-display text-xl md:text-3xl font-extrabold mb-6 leading-snug px-2 text-paper break-words">
                {{ currentCard.text }}
              </p>

              <!-- Target (if applicable) -->
              <div v-if="currentCard.target" class="bg-white/5 border border-white/10 rounded-2xl p-4 max-w-sm mx-auto mb-4">
                <p class="text-base font-medium flex items-center justify-center gap-2 text-paper">
                  <Icon icon="mdi:account-arrow-right" class="w-5 h-5 text-hot" />
                  To: {{ currentCard.target.name }}
                  <span class="text-xl">{{ currentCard.target.gender === "male" ? "♂" : "♀" }}</span>
                </p>
              </div>

              <p class="badge-stamp text-[11px] px-4 py-2 bg-volt/10 text-volt border border-volt/40">
                <Icon icon="mdi:glass-cocktail" class="w-3.5 h-3.5" />
                Penalty: {{ currentCard.drinkAmount }}
              </p>
            </div>
          </div>
        </div>
      </div>
      <CardFeedback v-if="currentCard && cardFlipped" game="do-or-drink" :text="currentCard.text" class="-mt-2 mb-4" />
      <FlyingCard ref="flyerRef" />

      <!-- Tertiary action: demoted from a co-equal stacked button to a small
           text link, so the two primary actions below don't compete with it. -->
      <div v-if="currentCard && cardFlipped" class="flex justify-center mb-2">
        <button
          @click="handleResetCard($event)"
          :disabled="skipsThisPrompt >= MAX_SKIPS_PER_PROMPT"
          :title="skipsThisPrompt >= MAX_SKIPS_PER_PROMPT ? 'No more re-rolls for this turn' : `${MAX_SKIPS_PER_PROMPT - skipsThisPrompt} re-roll${MAX_SKIPS_PER_PROMPT - skipsThisPrompt === 1 ? '' : 's'} left`"
          class="btn btn-ghost text-sm"
        >
          <Icon icon="mdi:refresh" class="w-4 h-4" />
          Choose a different card
        </button>
      </div>

      <!-- Primary Action Buttons: kept reachable without scrolling -->
      <StickyActionBar v-if="currentCard && cardFlipped">
        <div class="flex flex-col gap-3 w-full">
          <button
            ref="completeButtonRef"
            @click="handleCompleteChallenge($event)"
            class="btn btn-primary is-volt"
          >
            <Icon icon="mdi:check-bold" class="w-6 h-6" />
            Completed
          </button>
          <button
            @click="handleTakeDrink($event)"
            class="btn btn-primary"
          >
            <Icon icon="mdi:glass-cocktail" class="w-6 h-6" />
            Take a drink instead ({{ currentCard.drinkAmount }})
          </button>
        </div>
      </StickyActionBar>

      <!-- Hesitation Timer -->
      <div v-if="currentCard && cardFlipped" ref="timerBlockRef" class="card-poster p-4 mb-6">
        <div class="flex justify-between items-center mb-2">
          <div class="flex items-center gap-2">
            <Icon icon="mdi:timer-sand" class="w-5 h-5 text-hot" />
            <span class="eyebrow !text-[10px] before:!hidden">Hesitation timer</span>
          </div>
          <span
            ref="timerNumberRef"
            class="font-bold font-display text-lg tabular-nums"
            :class="hesitationTime <= 5 ? 'text-hot' : 'text-volt'"
          >
            {{ hesitationTime }}s
          </span>
        </div>
        <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
          <div
            class="h-full bg-hot"
            :style="{ width: hesitationPercent.value + '%' }"
          ></div>
        </div>
      </div>

      <!-- Game Log: collapsed by default so it doesn't eat gameplay space -->
      <div class="card-poster overflow-hidden" data-aos="fade-up">
        <button
          type="button"
          @click="toggleLog"
          class="w-full flex items-center justify-between p-4 text-paper/70 hover:text-paper transition-colors"
        >
          <span class="flex items-center gap-2.5">
            <Icon icon="mdi:history" class="w-5 h-5 text-hot" />
            <span class="eyebrow before:!hidden">Game log</span>
            <span v-if="gameHistory.length" class="bg-white/10 text-paper/60 text-xs px-2 py-0.5 rounded-full font-medium">{{ gameHistory.length }}</span>
          </span>
          <Icon icon="mdi:chevron-down" class="w-5 h-5 transition-transform duration-200" :class="{ 'rotate-180': logExpanded }" />
        </button>
        <div ref="logBodyRef" class="overflow-hidden" style="height: 0">
          <ul class="space-y-2 text-xs px-4 pb-4 max-h-40 overflow-y-auto">
            <li
              v-for="(log, index) in gameHistory"
              :key="index"
              class="py-2 px-3 rounded-xl bg-white/[0.04]"
            >
              <div class="flex items-start gap-2">
                <Icon
                  :icon="getLogIcon(log)"
                  class="w-4 h-4 mt-0.5 flex-shrink-0"
                  :class="getLogIconColor(log)"
                />
                <span class="break-words text-paper/80">{{ log.text || log }}</span>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, watch } from "vue";
import { Icon } from "@iconify/vue";
import { push } from "notivue";
import gsap from "gsap";
import { useGameStore } from "~/stores/game";
import { navigateTo } from "#app";
// Questions are now loaded from database via API
import { useDoOrDrinkTracker } from "~/composables/useQuestionTracker";
import { staggerReveal, punchScale, tickPulse, shake, celebrateBurst } from "~/composables/useGameAnimations";
// Sessionless: no server session polling

const gameStore = useGameStore();

// Game Configuration
const MAX_HESITATION_TIME = 15;
const MAX_SKIPS_PER_PROMPT = 2;

// Game State
const showSettings = ref(false);
const baseDrinkAmount = ref("2");
const gameMode = ref("individual");
const enableHouseRules = ref(false);
const houseRules = ref("");
const gameLevel = ref(1);
const logExpanded = ref(false);

// Players - use gameStore with local drinks tracking
const storePlayers = computed(() => gameStore.players);
const playerDrinks = ref({}); // Track drinks separately
const players = computed(() => storePlayers.value.map((p) => ({
  ...p,
  drinks: playerDrinks.value[p.id] || 0
})));

// Gameplay
const currentCard = ref(null);
const cardFlipped = ref(false);
const gameHistory = ref([]);
const hesitationTime = ref(MAX_HESITATION_TIME);
const hesitationTimer = ref(null);
// A reactive plain object (not a ref) so GSAP can tween `.value` directly for
// a smooth per-tick animation instead of an instant jump + CSS transition.
const hesitationPercent = reactive({ value: 100 });
const isDrawing = ref(false);
const questionsLoading = ref(true);
const skipsThisPrompt = ref(0);

// Animation refs
const headerRowRef = ref(null);
const titleBlockRef = ref(null);
const settingsBlockRef = ref(null);
const turnBlockRef = ref(null);
const flipStageRef = ref(null);
const completeButtonRef = ref(null);
const timerBlockRef = ref(null);
const timerNumberRef = ref(null);
const typeBadgeRef = ref(null);
const questionTextRef = ref(null);
const logBodyRef = ref(null);
// Card table
const deckRef = ref(null);
const playSlotRef = ref(null);
const flyerRef = ref(null);

// Computed Properties
const currentPlayer = computed(
  () => players.value[gameStore.currentPlayerIndex] || {}
);

const intensityIcon = computed(() => {
  if (!currentCard.value) return "mdi:cards";
  switch (currentCard.value.intensity) {
    case 1:
      return "mdi:emoticon-happy";
    case 2:
      return "mdi:emoticon-excited";
    case 3:
      return "mdi:emoticon-devil";
    default:
      return "mdi:cards";
  }
});

const setGameMode = (mode, evt) => {
  if (gameMode.value === mode) return;
  punchScale(evt?.currentTarget);
  gameMode.value = mode;
};

const handleToggleSettings = (evt) => {
  punchScale(evt?.currentTarget);
  showSettings.value = !showSettings.value;
};

// Collapsed by default so the log doesn't permanently eat gameplay space —
// animate the height open/closed rather than a plain v-if (the disclosure
// affordance reads better with motion).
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

// Initialize question tracker (will be populated from database)
let challengeTracker = null;

// Question Selection Logic
const getRandomChallenge = () => {
  if (!challengeTracker) {
    return 'Questions are loading... Please wait.';
  }

  const result = challengeTracker.getNextQuestion();

  if (result.isRepeat) {
    push.info({ title: 'Fresh round!', message: "You've seen every question — shuffling for a new round.", duration: 4000 });
  }

  // Since questions are now just strings, result.question is the string itself
  return result.question;
};

// Game Logic
const getValidTargets = () => {
  if (!currentPlayer.value) return [];
  return players.value.filter((p) => p.id !== currentPlayer.value.id);
};

const generateChallenge = () => {
  const intensity = Math.min(
    Math.floor(Math.random() * 3) + 1 + Math.floor(gameLevel.value / 3),
    3
  );
  let drinkAmount;

  switch (intensity) {
    case 1:
      drinkAmount =
        baseDrinkAmount.value === "shot"
          ? "1 shot"
          : baseDrinkAmount.value === "glass"
          ? "1 glass"
          : `${baseDrinkAmount.value} sip${
              baseDrinkAmount.value !== "1" ? "s" : ""
            }`;
      break;
    case 2:
      drinkAmount =
        Math.random() > 0.5
          ? baseDrinkAmount.value === "shot"
            ? "2 shots"
            : baseDrinkAmount.value === "glass"
            ? "1.5 glasses"
            : `${Math.min(parseInt(baseDrinkAmount.value) * 2, 4)} sips`
          : "1 shot";
      break;
    case 3:
      drinkAmount =
        Math.random() > 0.5
          ? baseDrinkAmount.value === "shot"
            ? "3 shots"
            : baseDrinkAmount.value === "glass"
            ? "2 glasses"
            : `${Math.min(parseInt(baseDrinkAmount.value) * 3, 6)} sips`
          : "2 shots";
      break;
  }

  const targets = getValidTargets();
  const hasTarget = targets.length > 0 && Math.random() > 0.3;
  const target = hasTarget
    ? targets[Math.floor(Math.random() * targets.length)]
    : null;

  const challengeText = getRandomChallenge();

  return {
    text: challengeText,
    intensity,
    drinkAmount,
    target,
  };
};

const drawAndReveal = async () => {
  if (isDrawing.value || currentCard.value) return;

  isDrawing.value = true;

  try {
    let challenge;
    let generated = true;
    try {
      challenge = generateChallenge();
    } catch (error) {
      console.error("Error generating challenge:", error);
      generated = false;
      challenge = {
        text: "Give someone a passionate kiss or take a drink",
        intensity: 1,
        drinkAmount: "1 sip",
        target: null,
      };
    }

    // Put the real card in its slot (hidden), then fly the top card of the
    // deck onto it, turning it face-up.
    currentCard.value = challenge;
    cardFlipped.value = false;
    await nextTick();
    try {
      await flyerRef.value?.reveal({
        deck: deckRef.value,
        faceEl: playSlotRef.value,
        onLand: () => { cardFlipped.value = true; },
      });
    } finally {
      cardFlipped.value = true;
    }

    if (generated) {
      gameHistory.value.unshift({
        text: `${currentPlayer.value.name} drew a level ${challenge.intensity} challenge`,
        type: "draw",
      });
    }

    // Reveal beat: badge pops in, then the challenge text settles in.
    await nextTick();
    if (typeBadgeRef.value) {
      gsap.fromTo(typeBadgeRef.value, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2.2)' });
    }
    if (questionTextRef.value) {
      gsap.fromTo(questionTextRef.value, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, delay: 0.12, ease: 'power2.out' });
    }

    startHesitationTimer();
  } finally {
    isDrawing.value = false;
  }
};

// Send the card in play back to the bottom of the deck.
const returnCardToDeck = async () => {
  if (!currentCard.value || isDrawing.value) return;
  isDrawing.value = true;
  try {
    await flyerRef.value?.returnTo({
      deck: deckRef.value,
      faceEl: playSlotRef.value,
      // Only hide it while it's in the air; removing it would reflow the page
      // mid-flight. It's cleared once it's tucked away.
      onLift: () => { cardFlipped.value = false; },
    });
  } finally {
    // Whatever happened to the animation, the table must end up clear.
    currentCard.value = null;
    cardFlipped.value = false;
    isDrawing.value = false;
  }
};

const handleDrawCard = (evt) => {
  punchScale(evt?.currentTarget);
  drawAndReveal();
};

const handleResetCard = (evt) => {
  if (isDrawing.value || skipsThisPrompt.value >= MAX_SKIPS_PER_PROMPT) return;
  skipsThisPrompt.value++;
  punchScale(evt?.currentTarget);
  resetHesitationTimer();
  returnCardToDeck();
};

const startHesitationTimer = () => {
  resetHesitationTimer();
  hesitationTimer.value = setInterval(() => {
    hesitationTime.value--;
    const pct = (hesitationTime.value / MAX_HESITATION_TIME) * 100;
    gsap.to(hesitationPercent, { value: pct, duration: 0.9, ease: 'linear' });
    tickPulse(timerNumberRef.value, { scale: hesitationTime.value <= 5 ? 1.4 : 1.15 });
    if (hesitationTime.value === 5) {
      shake(timerBlockRef.value);
    }

    if (hesitationTime.value <= 0) {
      clearInterval(hesitationTimer.value);
      gameHistory.value.unshift({
        text: `${currentPlayer.value.name} hesitated! Forced to drink.`,
        type: "penalty",
      });
      applyPenalty();
      nextTurn();
    }
  }, 1000);
};

const resetHesitationTimer = () => {
  clearInterval(hesitationTimer.value);
  hesitationTime.value = MAX_HESITATION_TIME;
  gsap.set(hesitationPercent, { value: 100 });
};

const completeChallenge = () => {
  if (!currentCard.value || isDrawing.value) return;
  clearInterval(hesitationTimer.value);
  gameHistory.value.unshift({
    text: `${currentPlayer.value.name} completed: ${currentCard.value.text}`,
    type: "complete",
  });

  // Increase game level occasionally
  if (Math.random() > 0.7) {
    gameLevel.value = Math.min(gameLevel.value + 1, 5);
  }

  nextTurn();
};

const handleCompleteChallenge = (evt) => {
  celebrateBurst(evt?.currentTarget);
  completeChallenge();
};

const takeDrink = () => {
  if (!currentCard.value || isDrawing.value) return;
  clearInterval(hesitationTimer.value);

  const drinkAmount = currentCard.value.drinkAmount;
  let drinkCount = 1;

  if (drinkAmount.includes("shot")) {
    drinkCount = (parseInt(drinkAmount) || 1) * 2;
  } else if (drinkAmount.includes("sip")) {
    drinkCount = parseInt(drinkAmount) || 1;
  } else if (drinkAmount.includes("glass")) {
    drinkCount = 5;
  }

  // Update drinks count
  const player = players.value[gameStore.currentPlayerIndex];
  if (player) {
    playerDrinks.value[player.id] = (playerDrinks.value[player.id] || 0) + drinkCount;
  }
  gameHistory.value.unshift({
    text: `${currentPlayer.value.name} drank instead: ${drinkAmount}`,
    type: "drink",
  });

  handleElimination();
  nextTurn();
};

const handleTakeDrink = (evt) => {
  punchScale(evt?.currentTarget);
  takeDrink();
};

const applyPenalty = () => {
  if (!currentCard.value || isDrawing.value) return;

  const drinkAmount = currentCard.value.drinkAmount;
  let drinkCount = 2; // Default double penalty

  if (drinkAmount.includes("shot")) {
    drinkCount = (parseInt(drinkAmount) || 1) * 2 * 2;
  } else if (drinkAmount.includes("sip")) {
    drinkCount = (parseInt(drinkAmount) || 1) * 2;
  } else if (drinkAmount.includes("glass")) {
    drinkCount = 10;
  }

  // Update drinks count
  const player = players.value[gameStore.currentPlayerIndex];
  if (player) {
    playerDrinks.value[player.id] = (playerDrinks.value[player.id] || 0) + drinkCount;
  }
  gameHistory.value.unshift({
    text: `${currentPlayer.value.name} takes a penalty of ${drinkCount} sips/drinks`,
    type: "penalty",
  });

  handleElimination();
};

const handleElimination = () => {
  if (gameMode.value === "elimination" && currentPlayer.value?.drinks >= 10) {
    gameHistory.value.unshift({
      text: `${currentPlayer.value.name} is eliminated after 10 drinks!`,
      type: "elimination",
    });
    // Note: Can't directly modify computed, but this is for display only
    // In a real implementation, you'd update the store

    if (players.value.length === 1) {
      gameHistory.value.unshift({
        text: `${players.value[0].name} wins the game!`,
        type: "winner",
      });
    }
  }
};

const nextTurn = () => {
  skipsThisPrompt.value = 0;
  resetHesitationTimer();
  returnCardToDeck();

  if (players.value.length === 0) {
    gameHistory.value.unshift({
      text: "Game over! No players left.",
      type: "game-over",
    });
    return;
  }

  gameStore.nextTurn();
};

// Helper functions
const getLogIcon = (log) => {
  if (typeof log === "object") {
    switch (log.type) {
      case "draw":
        return "mdi:cards";
      case "complete":
        return "mdi:check-circle";
      case "drink":
        return "mdi:glass-cocktail";
      case "penalty":
        return "mdi:alert-circle";
      case "elimination":
        return "mdi:skull";
      case "winner":
        return "mdi:trophy";
      case "game-over":
        return "mdi:flag";
      default:
        return "mdi:information";
    }
  }
  return "mdi:information";
};

const getLogIconColor = (log) => {
  if (typeof log === "object") {
    switch (log.type) {
      case "complete":
        return "text-volt";
      case "drink":
        return "text-hot";
      case "penalty":
        return "text-hot";
      case "elimination":
        return "text-hot";
      case "winner":
        return "text-volt";
      case "game-over":
        return "text-paper/50";
      default:
        return "text-paper/60";
    }
  }
  return "text-paper/60";
};

// Load questions from database
async function loadQuestions() {
  const data = await $fetch('/api/questions/do-or-drink?limit=1000')
    .catch(error => {
      throw new Error(`Failed to fetch questions: ${error.message || 'Unknown error'}`)
    })

  if (!data || !data.questions) {
    throw new Error('Invalid API response structure')
  }

  // Extract questions from response
  const questions = data.questions || []

  if (!Array.isArray(questions)) {
    throw new Error('Questions is not an array')
  }

  if (questions.length === 0) {
    throw new Error('No questions returned from API')
  }

  // Ensure questions are strings (API returns array of strings)
  const questionTexts = questions.map(q => {
    if (typeof q === 'string') {
      return q
    }
    if (q && typeof q === 'object' && q.text) {
      return q.text
    }
    return String(q)
  }).filter(q => q && q.trim().length > 0)

  if (questionTexts.length === 0) {
    throw new Error('No questions found in database')
  }

  // Create tracker with loaded questions
  challengeTracker = useDoOrDrinkTracker(questionTexts)
  challengeTracker.initializeTracker();
}

// Play tracking: counts each card shown and logs how long the game lasted.
const { cardShown } = useCardTracking({ game: "do-or-drink", players: () => players.value.length });
watch(() => (cardFlipped.value && currentCard.value) ? currentCard.value.text : null, (t) => t && cardShown(t));

onMounted(async () => {
  if (typeof window !== "undefined") {
    // Load game state from store
    gameStore.loadFromLocalStorage();

    // Redirect if no players
    if (players.value.length === 0) {
      navigateTo('/setup?game=do-or-drink');
      return;
    }

    await nextTick();
    staggerReveal([headerRowRef.value, titleBlockRef.value, settingsBlockRef.value, turnBlockRef.value]);

    // Load questions from database
    try {
      await loadQuestions()
    } catch (error) {
      console.error('Failed to load questions:', error)
      // Show error to user - don't silently use fallback
      alert('Failed to load questions from database. Please refresh the page or contact support.')
    } finally {
      questionsLoading.value = false;
    }
  }
});

onBeforeUnmount(() => {
  clearInterval(hesitationTimer.value);
});
</script>

<style>
/* Animations */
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

@keyframes slide-down {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
.slide-down-enter-active {
  animation: slide-down 0.3s ease-out;
}
.slide-down-leave-active {
  animation: slide-down 0.3s ease-out reverse;
}

/* Native option lists don't inherit the translucent field surface. */
select.field option {
  background-color: #16131f;
  color: #f7f3ff;
}

/* Scrollbar styling */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}
::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 3px;
}
</style>
