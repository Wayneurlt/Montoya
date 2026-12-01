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
      <div ref="headerRowRef" class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 mb-6">
        <div class="flex gap-2 w-full sm:w-auto">
          <NuxtLink to="/" class="nav-chip flex-1 sm:flex-initial justify-center">
            <Icon icon="mdi:home" class="w-4 h-4" />
            <span>Home</span>
          </NuxtLink>
          <NuxtLink to="/setup?step=game-selection" class="nav-chip flex-1 sm:flex-initial justify-center">
            <Icon icon="mdi:arrow-left" class="w-4 h-4" />
            <span>Back</span>
          </NuxtLink>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-end">
          <span class="badge-stamp text-[10px] px-3 py-1.5 bg-white/5 text-paper/80 border border-white/15 whitespace-nowrap">
            <Icon icon="mdi:account-group" class="w-3.5 h-3.5" />
            Family
          </span>
          <span class="badge-stamp text-[10px] px-3 py-1.5 bg-hot/10 text-hot border border-hot/30 whitespace-nowrap">
            Round {{ roundCount }}
          </span>
        </div>
      </div>

      <!-- Game Title -->
      <div ref="titleBlockRef" class="text-center mb-6 sm:mb-8">
        <div class="eyebrow mb-3">
          <Icon icon="mdi:drama-masks" class="w-4 h-4 text-hot" />
          No talking allowed
        </div>
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold leading-[1] mb-3 text-paper">
          <span class="text-gradient">Charades</span>
        </h1>
        <p class="text-paper/55 text-sm font-medium px-2 max-w-md mx-auto">Act it out without speaking. Your team has to guess what you're acting.</p>
      </div>

      <!-- Current Actor -->
      <div ref="turnBlockRef" class="card-poster p-4 sm:p-5 mb-6">
        <div class="flex items-center justify-center gap-4">
          <div class="avatar w-12 h-12 sm:w-14 sm:h-14 text-xl sm:text-2xl">
            {{ (currentPlayer?.name || '?').charAt(0).toUpperCase() }}
          </div>
          <div class="text-left min-w-0">
            <div class="eyebrow !text-[10px]">Now acting</div>
            <div class="text-2xl sm:text-3xl font-display font-extrabold text-paper truncate leading-tight">{{ currentPlayer?.name }}</div>
          </div>
        </div>
      </div>

      <!-- Timer -->
      <div v-if="timerActive" ref="timerBlockRef" class="card-poster p-4 sm:p-5 mb-6">
        <div class="flex justify-between items-center mb-3">
          <div class="flex items-center gap-2">
            <Icon icon="mdi:timer-outline" class="w-5 h-5 text-hot" />
            <span class="eyebrow !text-[10px] before:!hidden">Time remaining</span>
          </div>
          <span
            ref="timerNumberRef"
            class="font-extrabold font-display text-2xl tabular-nums"
            :class="timeLeft <= 10 ? 'text-hot' : 'text-volt'"
          >
            {{ timeLeft }}s
          </span>
        </div>
        <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
          <div
            class="h-full bg-hot transition-[width] duration-1000 ease-linear"
            :style="{ width: timePercent + '%' }"
          ></div>
        </div>
      </div>

      <!-- Draw Card -->
      <div v-if="!currentPrompt && !timerActive" class="text-center py-8 sm:py-10 md:py-12">
        <button
          @click="handleDrawPrompt($event)"
          class="btn btn-primary !w-auto px-10 text-lg"
        >
          <Icon icon="mdi:cards" class="w-6 h-6" />
          Draw a card
        </button>
      </div>

      <!-- Show Prompt (Hidden from others) -->
      <div v-else class="space-y-4 sm:space-y-5 md:space-y-6 mb-6">
        <div class="max-w-md mx-auto">
          <div ref="promptCardRef" class="card-face is-volt p-6 sm:p-8 md:p-10 min-h-[260px] flex items-center justify-center">
            <div class="card-index card-index-tl text-volt"><Icon icon="mdi:drama-masks" class="w-3.5 h-3.5" />C</div>
            <div class="card-index card-index-br text-volt"><Icon icon="mdi:drama-masks" class="w-3.5 h-3.5" />C</div>
            <div class="text-center w-full">
              <div class="mb-5 flex justify-center">
                <div class="badge-stamp px-4 py-1.5 text-[11px] bg-volt/10 text-volt border border-volt/35">
                  <Icon icon="mdi:tag" class="w-4 h-4" />
                  {{ currentCategory }}
                </div>
              </div>
              <div class="eyebrow !text-[10px] mb-2 before:!hidden">Act out</div>
              <p class="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1.05] text-paper break-words">{{ currentPrompt }}</p>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <StickyActionBar>
          <div class="grid grid-cols-2 gap-3 sm:gap-4 w-full">
            <button
              @click="handleCorrectGuess($event)"
              class="btn btn-primary is-volt !px-4"
            >
              <Icon icon="mdi:check-circle" class="w-5 h-5" />
              Correct!
            </button>
            <button
              @click="handleSkipPrompt($event)"
              class="btn btn-secondary !min-h-[54px] !px-4"
            >
              <Icon icon="mdi:skip-next" class="w-5 h-5" />
              Skip
            </button>
          </div>
        </StickyActionBar>
      </div>

      <!-- Score Board: collapsed by default so it doesn't eat gameplay space -->
      <div class="card-poster overflow-hidden" data-aos="fade-up">
        <button
          type="button"
          @click="toggleScoreboard"
          class="w-full flex items-center justify-between p-4 font-display font-bold text-sm text-paper/75 hover:text-paper transition-colors"
        >
          <span class="flex items-center gap-2">
            <Icon icon="mdi:trophy" class="w-5 h-5 text-volt" />
            <span>Scoreboard</span>
          </span>
          <Icon icon="mdi:chevron-down" class="w-5 h-5 transition-transform duration-200" :class="{ 'rotate-180': scoreboardExpanded }" />
        </button>
        <div ref="scoreboardBodyRef" class="overflow-hidden" style="height: 0">
          <div class="space-y-2 sm:space-y-3 px-4 pb-4 sm:pb-5 md:pb-6">
            <div
              v-for="player in players"
              :key="player.id"
              class="flex justify-between items-center gap-3 p-2.5 sm:p-3 rounded-2xl border"
              :class="player.id === currentPlayer?.id ? 'bg-hot/10 border-hot/40' : 'bg-white/5 border-white/10'"
            >
              <span class="flex items-center gap-3 min-w-0">
                <span class="avatar w-8 h-8 text-sm" :class="player.id === currentPlayer?.id ? '' : 'is-iris'">{{ (player.name || '?').charAt(0).toUpperCase() }}</span>
                <span class="font-semibold text-sm sm:text-base truncate">{{ player.name }}</span>
              </span>
              <span class="font-extrabold font-display text-xl sm:text-2xl text-volt">{{ scores[player.id] || 0 }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue";
import { Icon } from "@iconify/vue";
import { push } from "notivue";
import gsap from "gsap";
import { useGameStore } from "~/stores/game";
import { useAnalytics } from "~/composables/useAnalytics";
import { staggerReveal, punchScale, tickPulse, shake } from "~/composables/useGameAnimations";
import { navigateTo } from "#app";

const gameStore = useGameStore();
// Logs how long the game lasted (no database cards to count in this game).
useCardTracking({ game: "charades", players: () => gameStore.players.length });
const { trackPageView } = useAnalytics();

const MAX_TIME = 120; // 2 minutes
const timeLeft = ref(MAX_TIME);
const timerActive = ref(false);
const timerInterval = ref(null);
const currentPrompt = ref("");
const currentCategory = ref("");
const roundCount = ref(1);
const scores = ref({});
const scoreboardExpanded = ref(false);

// Animation refs
const headerRowRef = ref(null);
const titleBlockRef = ref(null);
const turnBlockRef = ref(null);
const timerBlockRef = ref(null);
const timerNumberRef = ref(null);
const promptCardRef = ref(null);
const scoreboardBodyRef = ref(null);

const players = computed(() => gameStore.players);
const currentPlayer = computed(() => gameStore.currentPlayer);

const timePercent = computed(() => (timeLeft.value / MAX_TIME) * 100);

const categories = {
  "Movies & TV": [
    "Harry Potter",
    "Frozen",
    "The Lion King",
    "Star Wars",
    "SpongeBob",
    "Finding Nemo",
    "Toy Story",
    "Shrek",
    "The Avengers",
    "Jurassic Park"
  ],
  "Animals": [
    "Elephant",
    "Kangaroo",
    "Penguin",
    "Monkey",
    "Giraffe",
    "Dolphin",
    "Butterfly",
    "Snake",
    "Eagle",
    "Lion"
  ],
  "Actions": [
    "Brushing teeth",
    "Playing guitar",
    "Swimming",
    "Cooking",
    "Dancing",
    "Reading a book",
    "Playing soccer",
    "Sleeping",
    "Riding a bike",
    "Taking a photo"
  ],
  "Professions": [
    "Doctor",
    "Teacher",
    "Chef",
    "Firefighter",
    "Police Officer",
    "Astronaut",
    "Pilot",
    "Artist",
    "Dancer",
    "Musician"
  ],
  "Objects": [
    "Umbrella",
    "Phone",
    "Camera",
    "Guitar",
    "Basketball",
    "Balloon",
    "Clock",
    "Book",
    "Sunglasses",
    "Backpack"
  ]
};

// Tracked per category — a flat cross-category list meant one exhausted
// category (only 10 prompts each) would wipe every other category's used-state
// too, causing far more repeats than the 50-prompt total pool suggests.
const usedPromptsByCategory = ref({});

function drawPrompt() {
  // Start timer only if not already active
  if (!timerActive.value) {
    startTimer();
  }

  const categoryNames = Object.keys(categories);
  const randomCategory = categoryNames[Math.floor(Math.random() * categoryNames.length)];
  const usedInCategory = usedPromptsByCategory.value[randomCategory] || [];
  let availablePrompts = categories[randomCategory].filter(p => !usedInCategory.includes(p));

  let isRepeat = false;
  if (availablePrompts.length === 0) {
    isRepeat = true;
    availablePrompts = categories[randomCategory];
    usedPromptsByCategory.value[randomCategory] = [];
  }

  const randomPrompt = availablePrompts[Math.floor(Math.random() * availablePrompts.length)];

  currentPrompt.value = randomPrompt;
  currentCategory.value = randomCategory;
  usedPromptsByCategory.value[randomCategory] = [...(usedPromptsByCategory.value[randomCategory] || []), randomPrompt];

  if (isRepeat) {
    push.info({ title: 'Fresh round!', message: `You've acted out every "${randomCategory}" prompt — shuffling that category.`, duration: 4000 });
  }

  // Quick punch-in reveal for the new prompt — a full card flip is too slow
  // for a fast, timer-driven prompt cadence.
  nextTick(() => punchScale(promptCardRef.value));
}

// Button handlers: add tactile feedback without altering the underlying game logic.
function handleDrawPrompt(evt) {
  punchScale(evt?.currentTarget);
  drawPrompt();
}

function handleCorrectGuess(evt) {
  punchScale(evt?.currentTarget);
  correctGuess();
}

function handleSkipPrompt(evt) {
  punchScale(evt?.currentTarget);
  skipPrompt();
}

// Collapsed by default so the scoreboard doesn't permanently eat gameplay
// space — mirrors the Game Log accordion pattern used in truth-or-dare.vue
// and do-or-drink.vue (animate the height open/closed rather than a plain v-if).
function toggleScoreboard() {
  scoreboardExpanded.value = !scoreboardExpanded.value;
  nextTick(() => {
    if (!scoreboardBodyRef.value) return;
    if (scoreboardExpanded.value) {
      const targetHeight = scoreboardBodyRef.value.scrollHeight;
      gsap.fromTo(
        scoreboardBodyRef.value,
        { height: 0 },
        { height: targetHeight, duration: 0.35, ease: 'power2.out', onComplete: () => gsap.set(scoreboardBodyRef.value, { height: 'auto' }) }
      );
    } else {
      gsap.fromTo(
        scoreboardBodyRef.value,
        { height: scoreboardBodyRef.value.scrollHeight },
        { height: 0, duration: 0.28, ease: 'power2.in' }
      );
    }
  });
}

function startTimer() {
  if (timerActive.value) return; // Don't restart if already running

  timerActive.value = true;
  timeLeft.value = MAX_TIME;

  timerInterval.value = setInterval(() => {
    timeLeft.value--;
    tickPulse(timerNumberRef.value, { scale: timeLeft.value <= 10 ? 1.4 : 1.15 });
    if (timeLeft.value === 10) {
      shake(timerBlockRef.value);
    }

    if (timeLeft.value <= 0) {
      stopTimer();
      // Time's up - move to next player
      nextTurn();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval.value);
  timerActive.value = false;
}

function correctGuess() {
  // Award point
  if (!scores.value[currentPlayer.value.id]) {
    scores.value[currentPlayer.value.id] = 0;
  }
  scores.value[currentPlayer.value.id]++;

  // Automatically draw next prompt (timer continues)
  drawPrompt();
}

function skipPrompt() {
  // Automatically draw next prompt (timer continues)
  drawPrompt();
}

function nextTurn() {
  stopTimer();
  currentPrompt.value = "";
  currentCategory.value = "";
  // Deliberately NOT resetting usedPromptsByCategory here — tracking needs to
  // persist across turns/players for prompts to actually stop repeating over
  // the course of a full game, not just within one player's turn.
  gameStore.nextTurn();
  roundCount.value++;
}

onMounted(() => {
  trackPageView('charades');

  // Load game state
  gameStore.loadFromLocalStorage();

  // Initialize scores
  players.value.forEach(player => {
    if (!scores.value[player.id]) {
      scores.value[player.id] = 0;
    }
  });

  // Redirect if no players
  if (players.value.length === 0) {
    navigateTo('/setup?game=charades');
    return;
  }

  nextTick(() => {
    staggerReveal([headerRowRef.value, titleBlockRef.value, turnBlockRef.value]);
  });
});

onBeforeUnmount(() => {
  stopTimer();
});
</script>

<style scoped>
/* Add any additional styles here */
</style>
