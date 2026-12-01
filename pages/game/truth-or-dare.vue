<template>
  <div
    class="min-h-screen bg-nightlife text-paper px-3 pt-2 pb-3 sm:p-4 relative overflow-x-clip safe-bottom"
  >
    <!-- Background Icons Pattern -->
    <BackgroundIcons />

    <!-- Main Game Container -->
    <div
      class="max-w-3xl mx-auto p-1 sm:p-2 relative z-10"
    >
      <!-- Header: compact bar on phones, full title on sm+ -->
      <div ref="headerRowRef">
        <GameHeader before="Truth " accent="or" after=" Dare" eyebrow="Pass & play" subtitle="Choose your challenge and answer honestly.">
          <template #meta>
            <span
              class="badge-stamp border"
              :class="
                gameMode === 'free-for-all'
                  ? 'border-hot/40 text-hot bg-hot/10'
                  : gameMode === 'relationship'
                  ? 'border-volt/40 text-volt bg-volt/10'
                  : 'border-iris/40 text-paper bg-iris/10'
              "
            >
              <Icon
                :icon="gameMode === 'free-for-all' ? 'mdi:account-group' : gameMode === 'relationship' ? 'mdi:heart-multiple' : 'mdi:account-multiple'"
                class="w-3.5 h-3.5"
              />
              {{ gameMode === "free-for-all" ? "Free-for-All" : gameMode === "relationship" ? "Paired" : "Teams" }}
            </span>
          </template>
        </GameHeader>
      </div>

      <!-- Current Player -->
      <div ref="turnBlockRef" class="card-poster p-3 sm:p-5 mb-4 sm:mb-6 overflow-hidden">
        <div class="flex items-center justify-center gap-3 sm:gap-4">
          <div class="avatar w-10 h-10 sm:w-14 sm:h-14 text-lg sm:text-2xl">
            {{ currentPlayer?.name?.charAt(0)?.toUpperCase() }}
          </div>
          <div class="text-left min-w-0">
            <div class="eyebrow !text-[10px]">Now playing</div>
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-xl sm:text-3xl font-display font-extrabold text-paper truncate leading-tight">{{ currentPlayer?.name }}</span>
              <span class="text-xl sm:text-2xl flex-shrink-0 text-hot">{{ currentPlayer?.gender === 'male' ? '♂' : '♀' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Intensity. Phones: a slim switch. sm+: two full choice tiles.
           Hidden while a card is in play so the card gets the screen. -->
      <div v-show="!currentCard" ref="toggleBlockRef" class="mb-5 sm:mb-6">
        <div class="pill-toggle sm:!hidden" role="radiogroup" aria-label="Question intensity">
          <button
            type="button"
            role="radio"
            :aria-checked="!isSpicyMode"
            @click="setSpicyMode(false, $event)"
            class="pill-toggle-btn min-h-[44px] flex items-center justify-center gap-2 text-sm"
            :class="{ 'is-active': !isSpicyMode }"
          >
            <Icon icon="mdi:emoticon-happy-outline" class="w-5 h-5" /> Normal
          </button>
          <button
            type="button"
            role="radio"
            :aria-checked="isSpicyMode"
            @click="setSpicyMode(true, $event)"
            class="pill-toggle-btn is-volt min-h-[44px] flex items-center justify-center gap-2 text-sm"
            :class="{ 'is-active': isSpicyMode }"
          >
            <Icon icon="mdi:fire" class="w-5 h-5" /> Spicy
          </button>
        </div>
        <div class="hidden sm:grid grid-cols-2 gap-3">
          <button
            @click="setSpicyMode(false, $event)"
            class="mode-card"
            :class="{ 'is-active': !isSpicyMode }"
          >
            <Icon icon="mdi:emoticon-happy-outline" class="w-7 h-7" />
            <span class="mode-card-title">Normal</span>
            <span class="mode-card-desc">Mild and playful questions</span>
            <Icon icon="mdi:check-circle" class="mode-card-check" />
          </button>
          <button
            @click="setSpicyMode(true, $event)"
            class="mode-card is-volt"
            :class="{ 'is-active': isSpicyMode }"
          >
            <Icon icon="mdi:fire" class="w-7 h-7" />
            <span class="mode-card-title">Spicy</span>
            <span class="mode-card-desc">Hot and steamy questions</span>
            <Icon icon="mdi:check-circle" class="mode-card-check" />
          </button>
        </div>
      </div>
      <!-- Loading State -->
      <div v-if="questionsLoading" class="mb-6 card-poster p-4">
        <div class="flex items-center gap-3">
          <span class="w-10 h-10 rounded-xl bg-hot/15 grid place-items-center shrink-0">
            <Icon icon="svg-spinners:3-dots-fade" class="w-6 h-6 text-hot" />
          </span>
          <span class="font-medium text-paper/80">Loading questions from database...</span>
        </div>
      </div>

      <!-- Error State -->
      <div v-if="questionsError" class="mb-6 card-poster p-4">
        <div class="flex items-start gap-3">
          <span class="w-10 h-10 rounded-xl bg-wine/15 grid place-items-center shrink-0">
            <Icon icon="mdi:alert-circle" class="w-5 h-5 text-wine" />
          </span>
          <div class="min-w-0">
            <p class="font-display font-extrabold text-wine mb-1">Questions not loaded</p>
            <p class="text-sm text-paper/80 mb-2 break-words">{{ questionsError }}</p>
            <p class="text-xs text-paper/50">Using fallback questions. Please seed your database with questions.</p>
          </div>
        </div>
      </div>

      <!-- The table: a Truth deck and a Dare deck. Drawing lifts the top card
           and flies it face-up into the play slot; finishing sends it back to
           the bottom of its deck. -->
      <div ref="flipStageRef" class="mb-6">
        <div class="grid grid-cols-2 gap-5 sm:gap-8 mx-auto transition-[max-width] duration-500" :class="currentCard ? 'max-w-[190px] sm:max-w-[260px]' : 'max-w-[290px] sm:max-w-sm'">
          <div class="text-center">
            <CardDeck
              ref="truthDeckRef"
              tone="hot"
              label="Truth"
              index="T"
              icon="mdi:chat-question"
              :disabled="questionsLoading || isDrawing || !!currentCard"
              :dim="!!currentCard && cardFlipped"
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
              :disabled="questionsLoading || isDrawing || !!currentCard"
              :dim="!!currentCard && cardFlipped"
              @draw="handleDraw('DARE', $event)"
            />
          </div>
        </div>
        <p v-if="!currentCard" class="mt-4 text-center text-sm text-paper/45">
          Tap a deck to draw a card
        </p>

        <!-- Play slot: the real card. Hidden while a FlyingCard is landing on
             it or carrying it away, so the hand-off is seamless. -->
        <div
          v-if="currentCard"
          ref="playSlotRef"
          class="max-w-md mx-auto mt-7"
          :style="{ visibility: cardFlipped ? 'visible' : 'hidden' }"
        >
          <div class="card-face p-8 md:p-10 min-h-[280px] flex items-center justify-center"
            :class="{ 'is-volt': currentCard.type === 'DARE' }">
            <div class="card-index card-index-tl" :class="currentCard.type === 'DARE' ? 'text-volt' : 'text-hot'">
              <Icon :icon="currentCard.type === 'TRUTH' ? 'mdi:chat-question' : 'mdi:fire'" class="w-3.5 h-3.5" />
              {{ currentCard.type === 'TRUTH' ? 'T' : 'D' }}
            </div>
            <div class="card-index card-index-br" :class="currentCard.type === 'DARE' ? 'text-volt' : 'text-hot'">
              <Icon :icon="currentCard.type === 'TRUTH' ? 'mdi:chat-question' : 'mdi:fire'" class="w-3.5 h-3.5" />
              {{ currentCard.type === 'TRUTH' ? 'T' : 'D' }}
            </div>

            <div class="text-center w-full">
              <div class="mb-6 flex justify-center">
                <div ref="typeBadgeRef" class="badge-stamp px-6 py-3 text-lg"
                  :class="currentCard.type === 'TRUTH' ? 'bg-hot text-paper' : 'bg-volt text-ink'">
                  <Icon :icon="currentCard.type === 'TRUTH' ? 'mdi:chat-question' : 'mdi:fire'" class="w-6 h-6" />
                  {{ currentCard.type === 'TRUTH' ? 'TRUTH' : 'DARE' }}
                </div>
              </div>

              <p ref="questionTextRef" class="font-display text-xl md:text-3xl font-extrabold mb-6 leading-snug px-2 text-paper break-words">
                {{ currentCard.text }}
              </p>

              <div v-if="currentCard.target" class="bg-white/5 border border-white/10 rounded-2xl p-4 max-w-sm mx-auto">
                <p class="text-base font-medium flex items-center justify-center gap-2 text-paper">
                  <Icon icon="mdi:account-arrow-right" class="w-5 h-5 text-hot" />
                  To: {{ currentCard.target.name }}
                  <span class="text-xl">{{ currentCard.target.gender === "male" ? "♂" : "♀" }}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <CardFeedback v-if="currentCard && cardFlipped" game="truth-or-dare" :text="currentCard.text" class="-mt-2 mb-4" />
      <FlyingCard ref="flyerRef" />
      <!-- Complete/Reset Buttons -->
      <StickyActionBar v-if="currentCard && cardFlipped" class="mb-6">
        <div class="grid grid-cols-1 gap-3 w-full">
          <button
            ref="completeButtonRef"
            @click="handleCompleteChallenge($event)"
            class="btn btn-primary is-volt"
          >
            <Icon icon="mdi:check-bold" class="w-6 h-6" />
            Challenge completed!
          </button>
          <button
            @click="handleResetCard($event)"
            :disabled="skipsThisPrompt >= MAX_SKIPS_PER_PROMPT"
            :title="skipsThisPrompt >= MAX_SKIPS_PER_PROMPT ? 'No more re-rolls for this turn' : `${MAX_SKIPS_PER_PROMPT - skipsThisPrompt} re-roll${MAX_SKIPS_PER_PROMPT - skipsThisPrompt === 1 ? '' : 's'} left`"
            class="btn btn-secondary"
          >
            <Icon icon="mdi:refresh" class="w-5 h-5" />
            Choose a different card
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
                  icon="mdi:information"
                  class="w-4 h-4 mt-0.5 flex-shrink-0 text-hot"
                />
                <span class="break-words text-paper/80">{{ log }}</span>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch, nextTick } from "vue";
import { Icon } from "@iconify/vue";
import { push } from "notivue";
import gsap from "gsap";
import { useTruthTracker, useDareTracker } from "~/composables/useQuestionTracker";
import { useAnalytics } from "~/composables/useAnalytics";
import { useGameStore } from "~/stores/game";
import { useGameLogic } from "~/composables/useGameLogic";
import { staggerReveal, flipTransition, punchScale, tickPulse, shake, celebrateBurst } from "~/composables/useGameAnimations";
import { navigateTo } from "#app";

// Game Configuration
const MAX_HESITATION_TIME = 15;
const MAX_SKIPS_PER_PROMPT = 2;

// Game Store Integration
const gameStore = useGameStore();
const gameLogic = useGameLogic();

// State
const currentCard = ref(null);
const cardFlipped = ref(false);
const gameHistory = ref([]);
const hesitationTime = ref(MAX_HESITATION_TIME);
const hesitationTimer = ref(null);
// A reactive plain object (not a ref) so GSAP can tween `.value` directly for
// a smooth per-tick animation instead of an instant jump + CSS transition.
const hesitationPercent = reactive({ value: 100 });
const isDrawing = ref(false);
const isSpicyMode = ref(false);
const selectedCardType = ref('');
const skipsThisPrompt = ref(0);
const questionsLoading = ref(false);
const questionsError = ref(null);
const logExpanded = ref(false);

// Animation refs
const headerRowRef = ref(null);
const titleBlockRef = ref(null);
const turnBlockRef = ref(null);
const toggleBlockRef = ref(null);
const flipStageRef = ref(null);
const flipInnerRef = ref(null);
const truthButtonRef = ref(null);
const dareButtonRef = ref(null);
const completeButtonRef = ref(null);
const timerBlockRef = ref(null);
const timerNumberRef = ref(null);
const typeBadgeRef = ref(null);
const questionTextRef = ref(null);
const logBodyRef = ref(null);
// Card table
const truthDeckRef = ref(null);
const dareDeckRef = ref(null);
const playSlotRef = ref(null);
const flyerRef = ref(null);
const deckFor = (type) => (type === 'DARE' ? dareDeckRef.value : truthDeckRef.value);

// Initialize question trackers
let normalTruthTracker = null;
let spicyTruthTracker = null;
let normalDareTracker = null;
let spicyDareTracker = null;

// Initialize analytics
const { trackPageView, updateActivity } = useAnalytics();

// Computed Properties
const gameMode = computed(() => gameStore.gameMode || 'free-for-all');
const players = computed(() => gameStore.players);
const currentPlayer = computed(() => gameStore.currentPlayer);

const setSpicyMode = (value, evt) => {
  if (isSpicyMode.value === value) return;
  punchScale(evt?.currentTarget);
  isSpicyMode.value = value;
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

// Question Selection Logic - Use ONLY database questions, no icebreakers or adaptations
const getRandomQuestion = (type) => {
  let tracker;

  if (type === "TRUTH") {
    tracker = isSpicyMode.value ? spicyTruthTracker : normalTruthTracker;
  } else if (type === "DARE") {
    tracker = isSpicyMode.value ? spicyDareTracker : normalDareTracker;
  } else {
    return 'Invalid question type';
  }

  if (!tracker) {
    return 'Questions are loading... Please try again in a moment.';
  }

  const result = tracker.getNextQuestion();
  let question = result.question;

  if (result.isRepeat) {
    push.info({ title: 'Fresh round!', message: "You've seen every question — shuffling for a new round.", duration: 4000 });
  }

  return question;
};

const getRandomTarget = () => {
  return gameLogic.getTargetPlayer();
};

const drawSpecificCard = async (type) => {
  // One card on the table at a time; ignore taps mid-flight.
  if (isDrawing.value || currentCard.value) {
    return;
  }

  updateActivity();

  isDrawing.value = true;
  selectedCardType.value = type;

  let target = null;
  if (type === "DARE" && players.value.length > 1) {
    target = getRandomTarget();
  }

  const content = getRandomQuestion(type);

  const nextCard = {
    type,
    text: content,
    target,
  };

  gameStore.addPromptToHistory(content);

  // Put the real card in its slot (hidden), then fly the top card of the
  // deck onto it, turning it face-up.
  currentCard.value = nextCard;
  cardFlipped.value = false;
  await nextTick();
  try {
    await flyerRef.value?.reveal({
      deck: deckFor(type),
      faceEl: playSlotRef.value,
      onLand: () => { cardFlipped.value = true; },
    });
  } finally {
    cardFlipped.value = true;
  }

  // Reveal beat: the type badge pops in, then the question text settles in —
  // gives the flip a second, slower "unveil" instead of everything appearing at once.
  await nextTick();
  if (typeBadgeRef.value) {
    gsap.fromTo(typeBadgeRef.value, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2.2)' });
  }
  if (questionTextRef.value) {
    gsap.fromTo(questionTextRef.value, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, delay: 0.12, ease: 'power2.out' });
  }

  startHesitationTimer();
  isDrawing.value = false;
};

const handleDraw = (type, evt) => {
  punchScale(evt?.currentTarget);
  drawSpecificCard(type);
};

const handleCompleteChallenge = (evt) => {
  celebrateBurst(evt?.currentTarget);
  completeChallenge();
};

const handleResetCard = (evt) => {
  punchScale(evt?.currentTarget);
  resetCard();
};

const resetCard = () => {
  if (skipsThisPrompt.value >= MAX_SKIPS_PER_PROMPT) return;
  skipsThisPrompt.value++;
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
      gameHistory.value.unshift(`${currentPlayer.value.name} hesitated too long!`);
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
  if (!currentCard.value) return;
  resetHesitationTimer();
  gameHistory.value.unshift(`${currentPlayer.value?.name} completed: ${currentCard.value.text}`);
  gameLogic.completeRound();
  nextTurn();
};

// Send the card in play back to the bottom of the deck it came from.
const returnCardToDeck = async () => {
  const card = currentCard.value;
  if (!card || isDrawing.value) return;
  isDrawing.value = true;
  try {
    await flyerRef.value?.returnTo({
      deck: deckFor(card.type),
      faceEl: playSlotRef.value,
      // Only hide it while it's in the air; removing it would reflow the page
      // (and move the decks) mid-flight. It's cleared once it's tucked away.
      onLift: () => { cardFlipped.value = false; },
    });
  } finally {
    // Whatever happened to the animation, the table must end up clear.
    currentCard.value = null;
    cardFlipped.value = false;
    selectedCardType.value = '';
    isDrawing.value = false;
  }
};

const nextTurn = () => {
  skipsThisPrompt.value = 0;
  returnCardToDeck();
};

// Load questions from database
async function loadQuestions() {
  questionsLoading.value = true;
  questionsError.value = null;

  try {
    const truthResponse = await $fetch('/api/questions/truth-or-dare?type=TRUTH&limit=1000')
      .catch(error => {
        throw new Error(`Failed to fetch truth questions: ${error.message || 'Unknown error'}`)
      })

    if (!truthResponse || !truthResponse.questions) {
      throw new Error('Invalid truth API response structure')
    }

    const allTruthQuestions = truthResponse.questions || []

    if (!Array.isArray(allTruthQuestions)) {
      throw new Error('Truth questions is not an array')
    }

    if (allTruthQuestions.length === 0) {
      throw new Error('No truth questions returned from API')
    }

    const dareResponse = await $fetch('/api/questions/truth-or-dare?type=DARE&limit=1000')
      .catch(error => {
        throw new Error(`Failed to fetch dare questions: ${error.message || 'Unknown error'}`)
      })

    if (!dareResponse || !dareResponse.questions) {
      throw new Error('Invalid dare API response structure')
    }

    const allDareQuestions = dareResponse.questions || []

    if (!Array.isArray(allDareQuestions)) {
      throw new Error('Dare questions is not an array')
    }

    if (allDareQuestions.length === 0) {
      throw new Error('No dare questions returned from API')
    }

    const normalTruths = allTruthQuestions
      .filter(q => {
        if (!q || typeof q !== 'object') return false;
        const intensity = q.intensity ?? 2;
        return intensity <= 3;
      })
      .map(q => q.text || String(q))

    const spicyTruths = allTruthQuestions
      .filter(q => {
        if (!q || typeof q !== 'object') return false;
        const intensity = q.intensity ?? 2;
        return intensity >= 4;
      })
      .map(q => q.text || String(q))

    const normalDares = allDareQuestions
      .filter(q => {
        if (!q || typeof q !== 'object') return false;
        const intensity = q.intensity ?? 2;
        return intensity <= 3;
      })
      .map(q => q.text || String(q))

    const spicyDares = allDareQuestions
      .filter(q => {
        if (!q || typeof q !== 'object') return false;
        const intensity = q.intensity ?? 2;
        return intensity >= 4;
      })
      .map(q => q.text || String(q))

    if (normalTruths.length === 0 && spicyTruths.length === 0 && normalDares.length === 0 && spicyDares.length === 0) {
      questionsError.value = 'No questions found in database. Please seed your database with questions.';
      throw new Error('No questions found in database')
    }

    if (normalTruths.length === 0 && spicyTruths.length === 0) {
      questionsError.value = 'No truth questions found in database.';
      throw new Error('No truth questions found')
    }

    if (normalDares.length === 0 && spicyDares.length === 0) {
      questionsError.value = 'No dare questions found in database.';
      throw new Error('No dare questions found')
    }

    normalTruthTracker = useTruthTracker(normalTruths.length > 0 ? normalTruths : (spicyTruths.length > 0 ? spicyTruths : []), false);
    spicyTruthTracker = useTruthTracker(spicyTruths.length > 0 ? spicyTruths : (normalTruths.length > 0 ? normalTruths : []), true);
    normalDareTracker = useDareTracker(normalDares.length > 0 ? normalDares : (spicyDares.length > 0 ? spicyDares : []), false);
    spicyDareTracker = useDareTracker(spicyDares.length > 0 ? spicyDares : (normalDares.length > 0 ? normalDares : []), true);

    if (!normalTruthTracker || !spicyTruthTracker || !normalDareTracker || !spicyDareTracker) {
      throw new Error('Failed to create question trackers')
    }

    normalTruthTracker.initializeTracker();
    spicyTruthTracker.initializeTracker();
    normalDareTracker.initializeTracker();
    spicyDareTracker.initializeTracker();

    if (normalTruthTracker.getUsageStats.value.totalQuestions === 0 &&
        spicyTruthTracker.getUsageStats.value.totalQuestions === 0) {
      throw new Error('No truth questions available in trackers')
    }
    if (normalDareTracker.getUsageStats.value.totalQuestions === 0 &&
        spicyDareTracker.getUsageStats.value.totalQuestions === 0) {
      throw new Error('No dare questions available in trackers')
    }
  } catch (error) {
    console.error('❌ Error loading questions from database:', error)
    questionsError.value = error.message || 'Failed to load questions from database. Please refresh the page or contact support.';
  } finally {
    questionsLoading.value = false;
  }
}

// Lifecycle Hooks
// Play tracking: counts each card shown and logs how long the game lasted.
const { cardShown } = useCardTracking({ game: "truth-or-dare", players: () => players.value.length });
watch(() => (cardFlipped.value && currentCard.value) ? currentCard.value.text : null, (t) => t && cardShown(t));

onMounted(async () => {
  if (typeof window !== "undefined") {
    trackPageView('truth-or-dare');

    gameStore.loadFromLocalStorage();

    if (gameStore.players.length === 0) {
      await navigateTo('/setup?game=truth-or-dare');
      return;
    }

    if (!gameStore.selectedGame) {
      gameStore.setSelectedGame('truth-or-dare');
    }

    if (!gameStore.gameMode) {
      await navigateTo('/setup?game=truth-or-dare');
      return;
    }

    await nextTick();
    staggerReveal([headerRowRef.value, titleBlockRef.value, turnBlockRef.value, toggleBlockRef.value]);

    await loadQuestions();
  }
});

onBeforeUnmount(() => {
  clearInterval(hesitationTimer.value);
});
</script>

<style scoped>
.flip-stage {
  perspective: 1400px;
}
.flip-inner {
  transform-style: preserve-3d;
  will-change: transform;
  backface-visibility: hidden;
}
</style>
