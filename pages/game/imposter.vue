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
      <!-- Home Button -->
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
            Round {{ gameStore.currentRound + 1 }}
          </span>
        </div>
      </div>

      <!-- Game Title -->
      <div ref="titleBlockRef" class="text-center mb-6 sm:mb-8">
        <div class="eyebrow mb-3">
          <Icon icon="mdi:drama-masks" class="w-4 h-4 text-hot" />
          Trust no one
        </div>
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold leading-[1] mb-3 text-paper">
          The <span class="text-gradient">Imposter</span>
        </h1>
        <p class="text-paper/55 text-sm font-medium px-2">Find the person with the different task.</p>
      </div>

      <!-- Game Phase: Setup -->
      <div v-if="gamePhase === 'setup'" class="space-y-4 sm:space-y-5 md:space-y-6">
        <div class="card-poster p-5 sm:p-6">
          <div class="eyebrow mb-2">Rules</div>
          <h3 class="font-display font-extrabold text-2xl mb-4">How to play</h3>
          <ol class="space-y-3 text-sm sm:text-base text-paper/80">
            <li class="flex gap-3 items-start">
              <span class="avatar w-7 h-7 text-xs">1</span>
              <span class="pt-0.5">Everyone gets a task, but one person gets a similar task</span>
            </li>
            <li class="flex gap-3 items-start">
              <span class="avatar w-7 h-7 text-xs">2</span>
              <span class="pt-0.5">Tap your card to see your task (others won't see it)</span>
            </li>
            <li class="flex gap-3 items-start">
              <span class="avatar w-7 h-7 text-xs">3</span>
              <span class="pt-0.5">Crew members describe their tasks, Imposter must fake it</span>
            </li>
            <li class="flex gap-3 items-start">
              <span class="avatar w-7 h-7 text-xs">4</span>
              <span class="pt-0.5">Discuss and vote on who you think the Imposter is</span>
            </li>
            <li class="flex gap-3 items-start">
              <span class="avatar is-volt w-7 h-7 text-xs">5</span>
              <span class="pt-0.5">Imposter wins if they blend in successfully!</span>
            </li>
          </ol>
        </div>

        <button
          @click="handleStartGame($event)"
          class="btn btn-primary text-lg"
        >
          <Icon icon="mdi:play" class="w-6 h-6" />
          Start game
        </button>
      </div>

      <!-- Game Phase: Role Reveal -->
      <div v-if="gamePhase === 'reveal'" class="space-y-4 sm:space-y-5 md:space-y-6">
        <div class="text-center mb-2">
          <p class="text-sm sm:text-base text-paper/55 max-w-sm mx-auto">
            Pass the device around. Each player taps their card to see their task.
          </p>
        </div>

        <!-- The table: a Roles deck. Each player is dealt a card face-down
             (with their name), flips it in place to see their task, then it
             goes back to the bottom of the deck before the phone is passed. -->
        <div class="mb-2">
          <div class="w-[118px] sm:w-[132px] mx-auto">
            <CardDeck
              ref="roleDeckRef"
              tone="hot"
              label="Roles"
              index="?"
              icon="mdi:drama-masks"
              :disabled="cardBusy || !!currentReveal"
              :dim="!!currentReveal && cardShown"
              @draw="handleRevealNext"
            />
          </div>

          <!-- Between players: who gets dealt next -->
          <div v-if="!currentReveal" class="text-center pt-6 pb-2">
            <p class="text-paper/55 text-sm mb-1">{{ revealIndex === 0 ? 'First up' : 'Pass the phone to' }}</p>
            <p class="font-display text-3xl font-extrabold text-paper mb-5 truncate px-4">{{ nextRevealName }}</p>
            <button
              @click="handleRevealNext"
              :disabled="cardBusy"
              class="btn btn-primary !w-auto px-10 text-lg"
            >
              <Icon icon="mdi:cards-playing-outline" class="w-6 h-6" />
              Deal {{ nextRevealName }}'s card
            </button>
          </div>

          <!-- The dealt card (hidden while a FlyingCard is landing on it or
               carrying it away). Sized to the card itself so the flight's
               start/end shapes match exactly. -->
          <div
            v-else
            ref="roleSlotRef"
            class="flip-stage mx-auto mt-7"
            :class="wordRevealed ? 'max-w-md w-full' : 'w-[230px]'"
            :style="{ visibility: cardShown ? 'visible' : 'hidden' }"
          >
            <div ref="flipInnerRef" class="flip-inner">
              <!-- Face-down: whose card this is -->
              <button
                v-if="!wordRevealed"
                ref="revealCardButtonRef"
                @click="handleRevealWord($event)"
                class="playing-card is-hot w-full"
              >
                <div class="playing-card-pattern"></div>
                <div class="card-index card-index-tl"><Icon icon="mdi:account" class="w-3.5 h-3.5" />P</div>
                <div class="card-index card-index-br"><Icon icon="mdi:account" class="w-3.5 h-3.5" />P</div>
                <div class="playing-card-medallion">
                  <span><Icon icon="mdi:account" class="w-7 h-7" /></span>
                </div>
                <span class="absolute bottom-5 inset-x-0 text-center font-display font-extrabold text-lg px-4 truncate z-[1]">{{ currentReveal.player.name }}</span>
              </button>

              <!-- Revealed task -->
              <div v-else class="card-face p-6 sm:p-8 md:p-10 min-h-[320px] flex items-center justify-center" :class="{ 'is-volt': !currentReveal.isImposter }">
                <div class="card-index card-index-tl" :class="currentReveal.isImposter ? 'text-hot' : 'text-volt'">
                  <Icon :icon="currentReveal.isImposter ? 'mdi:drama-masks' : 'mdi:account-check'" class="w-3.5 h-3.5" />
                  {{ currentReveal.isImposter ? 'I' : 'C' }}
                </div>
                <div class="card-index card-index-br" :class="currentReveal.isImposter ? 'text-hot' : 'text-volt'">
                  <Icon :icon="currentReveal.isImposter ? 'mdi:drama-masks' : 'mdi:account-check'" class="w-3.5 h-3.5" />
                  {{ currentReveal.isImposter ? 'I' : 'C' }}
                </div>

                <div class="text-center w-full">
                  <div v-if="currentReveal.isImposter" class="space-y-3 sm:space-y-4">
                    <div class="mb-2 flex justify-center">
                      <div class="badge-stamp px-4 py-1.5 text-[11px] bg-hot/10 text-hot border border-hot/35">
                        <Icon icon="mdi:drama-masks" class="w-4 h-4" />
                        Imposter
                      </div>
                    </div>
                    <div class="eyebrow !text-[10px] before:!hidden">Your similar task</div>
                    <p class="font-display text-3xl sm:text-4xl font-extrabold leading-[1.05] text-paper break-words">{{ getPlayerWord(currentReveal.player.id) }}</p>
                    <p class="text-sm sm:text-base text-paper/60 pt-1">Pretend to do tasks. Don't get caught!</p>
                    <div class="bg-hot/10 border border-hot/30 rounded-2xl p-3">
                      <p class="text-xs sm:text-sm font-display font-bold text-hot">Goal: blend in and avoid detection</p>
                    </div>
                  </div>

                  <div v-else class="space-y-3 sm:space-y-4">
                    <div class="mb-2 flex justify-center">
                      <div class="badge-stamp px-4 py-1.5 text-[11px] bg-volt/10 text-volt border border-volt/35">
                        <Icon icon="mdi:account-check" class="w-4 h-4" />
                        Crew member
                      </div>
                    </div>
                    <div class="eyebrow !text-[10px] before:!hidden">Your task</div>
                    <p class="font-display text-3xl sm:text-4xl font-extrabold leading-[1.05] text-paper break-words">{{ getPlayerWord(currentReveal.player.id) }}</p>
                    <p class="text-xs sm:text-sm text-paper/55 pt-1">Describe this task to others. Find the imposter!</p>
                  </div>
                </div>
                </div>
            </div>
          </div>
          <p v-if="currentReveal && !wordRevealed && cardShown" class="text-center mt-4"><span class="eyebrow !text-[10px] before:!hidden">{{ currentReveal.player.name }}, tap your card</span></p>
        </div>
        <FlyingCard ref="flyerRef" />
        <StickyActionBar v-if="currentReveal && wordRevealed && cardShown">
          <button
            @click="handleConfirmReveal($event)"
            class="btn btn-primary is-volt"
          >
            <Icon icon="mdi:check-circle" class="w-5 h-5" />
            I've seen my task
          </button>
        </StickyActionBar>
      </div>

      <!-- Game Phase: Playing/Discussion -->
      <div v-if="gamePhase === 'playing'" class="space-y-4 sm:space-y-5 md:space-y-6">
        <div class="card-poster p-5 sm:p-6">
          <div class="text-center mb-4">
            <div class="eyebrow mb-1">Talk it out</div>
            <h3 class="font-display font-extrabold text-2xl">Discussion phase</h3>
          </div>
          <div class="space-y-3 text-sm sm:text-base text-paper/80">
            <p class="flex items-start gap-3"><Icon icon="mdi:account-voice" class="w-5 h-5 text-volt flex-shrink-0 mt-0.5" /><span><strong class="font-display font-bold text-paper">Crew members:</strong> Describe your tasks in detail</span></p>
            <p class="flex items-start gap-3"><Icon icon="mdi:drama-masks" class="w-5 h-5 text-hot flex-shrink-0 mt-0.5" /><span><strong class="font-display font-bold text-paper">Imposter:</strong> Try to blend in without giving yourself away</span></p>
            <p class="flex items-start gap-3"><Icon icon="mdi:magnify" class="w-5 h-5 text-iris flex-shrink-0 mt-0.5" /><span><strong class="font-display font-bold text-paper">Everyone:</strong> Listen carefully and watch for suspicious behavior</span></p>
          </div>
        </div>

        <!-- Timer -->
        <div v-if="timerActive" ref="timerBlockRef" class="card-poster p-4 sm:p-5">
          <div class="flex justify-between items-center mb-3">
            <div class="flex items-center gap-2">
              <Icon icon="mdi:timer-outline" class="w-5 h-5 text-hot" />
              <span class="eyebrow !text-[10px] before:!hidden">Discussion time</span>
            </div>
            <span ref="timerNumberRef" class="font-extrabold font-display text-2xl tabular-nums text-volt">
              {{ timeLeft }}s
            </span>
          </div>
          <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              class="h-full bg-hot rounded-full transition-[width] duration-1000 ease-linear"
              :style="{ width: timePercent + '%' }"
            ></div>
          </div>
        </div>

        <StickyActionBar>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
            <button
              v-if="!timerActive"
              @click="handleStartTimer($event)"
              class="btn btn-secondary !min-h-[54px]"
            >
              <Icon icon="mdi:timer-outline" class="w-5 h-5" />
              Start timer (60s)
            </button>
            <button
              @click="handleStartVoting($event)"
              class="btn btn-primary"
            >
              <Icon icon="mdi:vote" class="w-5 h-5" />
              Start voting
            </button>
          </div>
        </StickyActionBar>
      </div>

      <!-- Voting Phase -->
      <div v-if="gamePhase === 'voting'" class="space-y-4 sm:space-y-5 md:space-y-6">
        <div class="text-center">
          <div class="eyebrow mb-2">Cast your vote</div>
          <h3 class="font-display text-3xl sm:text-4xl font-extrabold leading-tight">Who is the <span class="text-gradient">imposter</span>?</h3>
          <p class="text-sm sm:text-base text-paper/55 mt-2">Vote for the player you think is the imposter</p>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <button
            v-for="player in players"
            :key="player.id"
            @click="handleVoteForPlayer(player, $event)"
            :disabled="selectedPlayerId !== null"
            class="vote-chip rounded-2xl p-4 sm:p-5 text-center border flex flex-col items-center gap-2 min-w-0 disabled:cursor-not-allowed"
            :class="selectedPlayerId === player.id
              ? 'is-selected bg-hot/10 border-hot'
              : 'bg-white/5 border-white/10 hover:border-hot/50 disabled:opacity-50'"
          >
            <span class="avatar is-iris w-10 h-10 text-base">{{ (player.name || '?').charAt(0).toUpperCase() }}</span>
            <p class="font-display font-extrabold text-sm sm:text-base md:text-lg truncate max-w-full">{{ player.name }}</p>
          </button>
        </div>
      </div>

      <!-- Result Phase -->
      <div v-if="gamePhase === 'result'" class="space-y-4 sm:space-y-5 md:space-y-6 text-center">
        <div ref="resultPanelRef" class="card-face p-6 sm:p-8 md:p-10" :class="{ 'is-volt': resultCorrect }">
          <Icon :icon="resultCorrect ? 'mdi:party-popper' : 'mdi:emoticon-dead'" class="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 sm:mb-5" :class="resultCorrect ? 'text-volt' : 'text-hot'" />
          <p class="font-display text-3xl sm:text-4xl font-extrabold leading-tight mb-5">{{ resultMessage }}</p>
          <div class="eyebrow !text-[10px] before:!hidden mb-3">The imposter was</div>
          <div class="flex items-center justify-center gap-3">
            <span class="avatar w-12 h-12 text-xl">{{ (imposterPlayer?.name || '?').charAt(0).toUpperCase() }}</span>
            <p class="font-display text-3xl sm:text-4xl font-extrabold text-gradient truncate">{{ imposterPlayer?.name }}</p>
          </div>
        </div>

        <StickyActionBar>
          <button
            @click="handlePlayAgain($event)"
            class="btn btn-primary is-volt"
          >
            <Icon icon="mdi:refresh" class="w-5 h-5" />
            Play again
          </button>
        </StickyActionBar>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue";
import { Icon } from "@iconify/vue";
import { push } from "notivue";
import { useGameStore } from "~/stores/game";
import { useAnalytics } from "~/composables/useAnalytics";
import { staggerReveal, flipTransition, punchScale, tickPulse, shake, celebrateBurst } from "~/composables/useGameAnimations";
import { navigateTo } from "#app";

const gameStore = useGameStore();
// Logs how long the game lasted (no database cards to count in this game).
useCardTracking({ game: "imposter", players: () => gameStore.players.length });
const { trackPageView } = useAnalytics();

const gamePhase = ref('setup'); // setup, reveal, playing, voting, result
const imposterPlayer = ref(null);
const revealIndex = ref(0);
const currentReveal = ref(null);
const resultMessage = ref("");
const resultEmoji = ref("");
const resultCorrect = ref(false);
const playerTasks = ref({});
const timerActive = ref(false);
const timeLeft = ref(60);
const timerInterval = ref(null);
const playerWords = ref({});
const wordRevealed = ref(false);
const selectedPlayerId = ref(null);

// Animation refs
const headerRowRef = ref(null);
const titleBlockRef = ref(null);
const flipStageRef = ref(null);
const flipInnerRef = ref(null);
const revealCardButtonRef = ref(null);
const timerBlockRef = ref(null);
const timerNumberRef = ref(null);
const resultPanelRef = ref(null);

const players = computed(() => gameStore.players);
const timePercent = computed(() => (timeLeft.value / 60) * 100);

// Task pairs with similar characteristics
const taskPairs = [
  { task: "Download data from the computer", similar: "Upload files to the server" },
  { task: "Empty the trash into space", similar: "Dispose of waste materials" },
  { task: "Water the plants in the garden", similar: "Feed the animals in the farm" },
  { task: "Fix the wires in electrical", similar: "Repair the circuits in engineering" },
  { task: "Clean the air filters", similar: "Replace the oxygen tanks" },
  { task: "Submit a scan at medbay", similar: "Complete a health checkup" },
  { task: "Align the telescope", similar: "Calibrate the radar system" },
  { task: "Chart the course", similar: "Plot the navigation route" },
  { task: "Inspect the samples", similar: "Analyze the test results" },
  { task: "Prime the shields", similar: "Activate the defense systems" },
  { task: "Fuel the engines", similar: "Charge the power cells" },
  { task: "Calibrate the distributor", similar: "Adjust the power grid" },
  { task: "Unlock the manifolds", similar: "Open the access panels" },
  { task: "Stabilize the steering", similar: "Balance the control systems" },
  { task: "Divert power to weapons", similar: "Redirect energy to defenses" }
];

function getPlayerWord(playerId) {
  return playerWords.value[playerId] || '';
}

// Tracks which task pairs have already been used this session so the same
// pair doesn't turn up again until every pair has been seen once.
const usedTaskPairIndices = ref(new Set());

function pickTaskPair() {
  const availableIndices = taskPairs
    .map((_, index) => index)
    .filter((index) => !usedTaskPairIndices.value.has(index));

  let isRepeat = false;
  let indices = availableIndices;
  if (indices.length === 0) {
    isRepeat = true;
    usedTaskPairIndices.value = new Set();
    indices = taskPairs.map((_, index) => index);
  }

  const chosenIndex = indices[Math.floor(Math.random() * indices.length)];
  usedTaskPairIndices.value.add(chosenIndex);

  if (isRepeat) {
    push.info({ title: 'Fresh round!', message: "You've seen every task pair — shuffling for a new round.", duration: 4000 });
  }

  return taskPairs[chosenIndex];
}

function startGame() {
  // Select random task pair
  const randomPair = pickTaskPair();

  // Select random imposter
  const randomIndex = Math.floor(Math.random() * players.value.length);
  imposterPlayer.value = players.value[randomIndex];

  // Assign words to all players
  playerWords.value = {};
  players.value.forEach(player => {
    if (player.id === imposterPlayer.value.id) {
      // Imposter gets the similar task
      playerWords.value[player.id] = randomPair.similar;
    } else {
      // Everyone else gets the secret task
      playerWords.value[player.id] = randomPair.task;
    }
  });

  gamePhase.value = 'reveal';
  revealIndex.value = 0;
  currentReveal.value = null;
  wordRevealed.value = false;
}

function revealNext() {
  if (revealIndex.value < players.value.length) {
    const player = players.value[revealIndex.value];
    const isImposter = player.id === imposterPlayer.value.id;

    currentReveal.value = {
      player,
      isImposter,
      task: !isImposter ? playerTasks.value[player.id] : null
    };
    wordRevealed.value = false; // Reset word reveal for new player
  }
}

function confirmReveal() {
  if (!wordRevealed.value) {
    // If word not revealed yet, reveal it first
    wordRevealed.value = true;
    return;
  }

  // Word already revealed, move to next player
  currentReveal.value = null;
  revealIndex.value++;
  wordRevealed.value = false;

  if (revealIndex.value >= players.value.length) {
    gamePhase.value = 'playing';
  }
}

function startTimer() {
  timerActive.value = true;
  timeLeft.value = 60;

  timerInterval.value = setInterval(() => {
    timeLeft.value--;
    tickPulse(timerNumberRef.value, { scale: timeLeft.value <= 10 ? 1.4 : 1.15 });
    if (timeLeft.value === 10) {
      shake(timerBlockRef.value);
    }

    if (timeLeft.value <= 0) {
      stopTimer();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval.value);
  timerActive.value = false;
}

function startVoting() {
  stopTimer();
  selectedPlayerId.value = null;
  gamePhase.value = 'voting';
}

function voteForPlayer(player) {
  if (player.id === imposterPlayer.value.id) {
    resultMessage.value = "Correct! You found the Imposter!";
    resultEmoji.value = "🎉";
    resultCorrect.value = true;
  } else {
    resultMessage.value = "Wrong! The Imposter escaped!";
    resultEmoji.value = "😱";
    resultCorrect.value = false;
  }
  gamePhase.value = 'result';
}

function playAgain() {
  gamePhase.value = 'setup';
  imposterPlayer.value = null;
  revealIndex.value = 0;
  currentReveal.value = null;
  playerTasks.value = {};
  playerWords.value = {};
  wordRevealed.value = false;
  selectedPlayerId.value = null;
  gameStore.nextTurn();
  stopTimer();
}

// --- Handlers: wrap game-logic functions with the shared GSAP feedback,
// mirroring truth-or-dare.vue's pattern of a thin handler around the
// underlying action rather than baking animation into the logic itself.

function handleStartGame(evt) {
  punchScale(evt?.currentTarget);
  startGame();
}

// --- Card table: deal → flip in place → return to the bottom of the deck.
// `cardBusy` serialises every card movement so taps mid-flight are ignored.
const roleDeckRef = ref(null);
const roleSlotRef = ref(null);
const flyerRef = ref(null);
const cardBusy = ref(false);
const cardShown = ref(false);
const nextRevealName = computed(() => players.value[revealIndex.value]?.name || 'the next player');

async function handleRevealNext(evt) {
  if (cardBusy.value || currentReveal.value || revealIndex.value >= players.value.length) return;
  if (evt?.currentTarget?.tagName === 'BUTTON' && !evt.currentTarget.classList.contains('deck')) punchScale(evt.currentTarget);
  cardBusy.value = true;
  try {
    // Deal face-down: the card lands showing only the player's name.
    revealNext();
    cardShown.value = false;
    await nextTick();
    await flyerRef.value?.reveal({
      deck: roleDeckRef.value,
      faceEl: roleSlotRef.value,
      onLand: () => { cardShown.value = true; },
    });
  } finally {
    cardShown.value = true;
    cardBusy.value = false;
  }
}

async function handleRevealWord(evt) {
  if (cardBusy.value || wordRevealed.value) return;
  punchScale(evt?.currentTarget);
  cardBusy.value = true;
  try {
    // Turn the dealt card over where it lies.
    await flipTransition(flipInnerRef.value, () => {
      wordRevealed.value = true;
    });
  } finally {
    cardBusy.value = false;
  }
}

async function handleConfirmReveal(evt) {
  if (cardBusy.value || !currentReveal.value) return;
  punchScale(evt?.currentTarget);
  cardBusy.value = true;
  try {
    // Flip it face-down as it's picked up (nobody else sees it), then
    // tuck it under the deck before the phone is passed on.
    await flyerRef.value?.returnTo({
      deck: roleDeckRef.value,
      faceEl: roleSlotRef.value,
      onLift: () => { cardShown.value = false; },
    });
  } finally {
    confirmReveal();
    cardShown.value = false;
    cardBusy.value = false;
  }
}

function handleStartTimer(evt) {
  punchScale(evt?.currentTarget);
  startTimer();
}

function handleStartVoting(evt) {
  punchScale(evt?.currentTarget);
  startVoting();
}

function handleVoteForPlayer(player, evt) {
  if (selectedPlayerId.value !== null) return;
  punchScale(evt?.currentTarget);
  // Show the selected state briefly before advancing to results, so the
  // "voted for" highlight is actually perceivable (voteForPlayer() below
  // switches gamePhase synchronously, which would otherwise skip the paint).
  selectedPlayerId.value = player.id;
  setTimeout(() => {
    voteForPlayer(player);
    nextTick(() => {
      if (resultCorrect.value) {
        celebrateBurst(resultPanelRef.value);
      }
    });
  }, 450);
}

function handlePlayAgain(evt) {
  punchScale(evt?.currentTarget);
  playAgain();
}

onMounted(() => {
  trackPageView('imposter');

  gameStore.loadFromLocalStorage();

  if (players.value.length < 3) {
    alert('Imposter requires at least 3 players!');
    navigateTo('/setup?game=imposter');
    return;
  }

  nextTick(() => {
    staggerReveal([headerRowRef.value, titleBlockRef.value]);
  });
});

onBeforeUnmount(() => {
  stopTimer();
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
/* Vote chips: hover lift uses the `translate` property (not transform) so it
   never fights GSAP's punchScale, which animates transform. */
.vote-chip {
  transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.25s ease, translate 0.25s var(--ease-spring), opacity 0.2s ease;
}
.vote-chip:not(:disabled):hover {
  translate: 0 -2px;
}
.vote-chip.is-selected {
  box-shadow: var(--glow-hot);
}
</style>
