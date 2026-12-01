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

        <span class="badge-stamp text-[10px] px-3 py-1.5 bg-white/5 text-paper/80 border border-white/15 whitespace-nowrap w-fit self-center sm:self-auto">
          <Icon icon="mdi:account-group" class="w-3.5 h-3.5" />
          Family mode
        </span>
      </div>

      <!-- Game Title -->
      <div ref="titleBlockRef" class="text-center mb-6 sm:mb-8">
        <div class="eyebrow mb-3">
          <Icon icon="mdi:incognito" class="w-4 h-4 text-hot" />
          Spot the odd one out
        </div>
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold leading-[1] mb-3 text-paper">
          Mr. <span class="text-gradient">White</span>
        </h1>
        <p class="text-paper/55 text-sm font-medium px-2">Find the person with the different word.</p>
      </div>

      <!-- Game Phase: Setup -->
      <div v-if="gamePhase === 'setup'" class="space-y-4 sm:space-y-5 md:space-y-6">
        <div class="card-poster p-5 sm:p-6">
          <div class="eyebrow mb-2">Rules</div>
          <h3 class="font-display font-extrabold text-2xl mb-4">How to play</h3>
          <ol class="space-y-3 text-sm sm:text-base text-paper/80">
            <li class="flex gap-3 items-start">
              <span class="avatar w-7 h-7 text-xs">1</span>
              <span class="pt-0.5">Everyone gets a word, but one person gets a similar word</span>
            </li>
            <li class="flex gap-3 items-start">
              <span class="avatar w-7 h-7 text-xs">2</span>
              <span class="pt-0.5">Tap your card to see your word (others won't see it)</span>
            </li>
            <li class="flex gap-3 items-start">
              <span class="avatar w-7 h-7 text-xs">3</span>
              <span class="pt-0.5">Take turns giving hints about your word</span>
            </li>
            <li class="flex gap-3 items-start">
              <span class="avatar w-7 h-7 text-xs">4</span>
              <span class="pt-0.5">Find the person with the different word!</span>
            </li>
            <li class="flex gap-3 items-start">
              <span class="avatar is-volt w-7 h-7 text-xs">5</span>
              <span class="pt-0.5">Vote to expose Mr. White</span>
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

      <!-- Game Phase: Reveal -->
      <div v-if="gamePhase === 'reveal'" class="space-y-4 sm:space-y-5 md:space-y-6">
        <div class="text-center mb-2">
          <p class="text-sm sm:text-base text-paper/55 max-w-sm mx-auto">
            Pass the device around. Each player taps their card to see their word.
          </p>
        </div>

        <!-- The table: a Words deck. Each player is dealt a card face-down
             (with their name), flips it in place to see their word, then it
             goes back to the bottom of the deck before the phone is passed. -->
        <div class="mb-2">
          <div class="w-[118px] sm:w-[132px] mx-auto">
            <CardDeck
              ref="roleDeckRef"
              tone="volt"
              label="Words"
              index="W"
              icon="mdi:incognito"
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

          <!-- The dealt card (hidden while a FlyingCard lands on it or carries
               it away). Sized to the card so flight shapes match exactly. -->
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
                class="playing-card is-volt w-full"
              >
                <div class="playing-card-pattern"></div>
                <div class="card-index card-index-tl"><Icon icon="mdi:account" class="w-3.5 h-3.5" />P</div>
                <div class="card-index card-index-br"><Icon icon="mdi:account" class="w-3.5 h-3.5" />P</div>
                <div class="playing-card-medallion">
                  <span><Icon icon="mdi:account" class="w-7 h-7" /></span>
                </div>
                <span class="absolute bottom-5 inset-x-0 text-center font-display font-extrabold text-lg px-4 truncate z-[1]">{{ currentReveal.player.name }}</span>
              </button>

              <!-- Revealed word -->
              <div v-else class="card-face is-volt p-6 sm:p-8 md:p-10 min-h-[300px] flex items-center justify-center">
                <div class="card-index card-index-tl text-volt"><Icon icon="mdi:cards" class="w-3.5 h-3.5" />W</div>
                <div class="card-index card-index-br text-volt"><Icon icon="mdi:cards" class="w-3.5 h-3.5" />W</div>

                <div class="text-center w-full space-y-3 sm:space-y-4">
                  <div class="eyebrow !text-[10px] before:!hidden">Your secret word</div>
                  <p class="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold leading-[1] text-gradient break-words py-1">{{ getPlayerWord(currentReveal.player.id) }}</p>
                  <p class="text-xs sm:text-sm text-paper/55 pt-1">Give subtle hints without being obvious!</p>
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
            I've seen my word
          </button>
        </StickyActionBar>
      </div>

      <!-- Game Phase: Playing -->
      <div v-if="gamePhase === 'playing'" class="space-y-4 sm:space-y-5 md:space-y-6">
        <div class="card-poster p-5 sm:p-6 text-center">
          <div class="eyebrow mb-1">Talk it out</div>
          <p class="font-display font-extrabold text-2xl mb-2 sm:mb-3">
            Discussion phase
          </p>
          <p class="text-sm sm:text-base text-paper/70">
            Take turns giving one-word hints about your word. The person with the different word must blend in!
          </p>
        </div>

        <StickyActionBar>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
            <button
              @click="handleVotePhase($event)"
              class="btn btn-primary"
            >
              <Icon icon="mdi:vote" class="w-5 h-5" />
              Start voting
            </button>
            <button
              @click="handleRevealMrWhite($event)"
              class="btn btn-secondary !min-h-[54px]"
            >
              <Icon icon="mdi:eye" class="w-5 h-5" />
              Reveal Mr. White
            </button>
          </div>
        </StickyActionBar>
      </div>

      <!-- Voting Phase -->
      <div v-if="gamePhase === 'voting'" class="space-y-4 sm:space-y-5 md:space-y-6">
        <div class="text-center">
          <div class="eyebrow mb-2">Cast your vote</div>
          <h3 class="font-display text-3xl sm:text-4xl font-extrabold leading-tight">Who is <span class="text-gradient">Mr. White</span>?</h3>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <button
            v-for="player in players"
            :key="player.id"
            @click="handleSelectMrWhite(player, $event)"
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
          <Icon :icon="resultIcon" class="w-12 h-12 sm:w-14 sm:h-14 mx-auto mb-3 sm:mb-4" :class="resultCorrect ? 'text-volt' : 'text-hot'" />
          <p class="font-display text-3xl sm:text-4xl font-extrabold leading-tight mb-5">{{ resultMessage }}</p>
          <div class="eyebrow !text-[10px] before:!hidden mb-3">Mr. White was</div>
          <div class="flex items-center justify-center gap-3 mb-5">
            <span class="avatar w-12 h-12 text-xl">{{ (mrWhitePlayer?.name || '?').charAt(0).toUpperCase() }}</span>
            <p class="font-display text-3xl sm:text-4xl font-extrabold text-gradient truncate">{{ mrWhitePlayer?.name }}</p>
          </div>
          <div class="grid grid-cols-2 gap-3 text-left">
            <div class="rounded-2xl bg-white/5 border border-white/10 p-3 min-w-0">
              <div class="eyebrow !text-[9px] before:!hidden mb-1">Secret word</div>
              <p class="font-display font-extrabold text-lg sm:text-xl text-paper break-words">{{ secretWord }}</p>
            </div>
            <div class="rounded-2xl bg-hot/10 border border-hot/30 p-3 min-w-0">
              <div class="eyebrow !text-[9px] before:!hidden mb-1">Mr. White's word</div>
              <p class="font-display font-extrabold text-lg sm:text-xl text-paper break-words">{{ getPlayerWord(mrWhitePlayer?.id) }}</p>
            </div>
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
import { ref, computed, onMounted, nextTick } from "vue";
import { Icon } from "@iconify/vue";
import { push } from "notivue";
import { useGameStore } from "~/stores/game";
import { useAnalytics } from "~/composables/useAnalytics";
import { staggerReveal, flipTransition, punchScale, celebrateBurst } from "~/composables/useGameAnimations";
import { navigateTo } from "#app";

const gameStore = useGameStore();
// Logs how long the game lasted (no database cards to count in this game).
useCardTracking({ game: "mr-white", players: () => gameStore.players.length });
const { trackPageView } = useAnalytics();

const gamePhase = ref('setup'); // setup, reveal, playing, voting, result
const secretWord = ref("");
const mrWhitePlayer = ref(null);
const revealIndex = ref(0);
const currentReveal = ref(null);
const resultMessage = ref("");
const resultEmoji = ref("");
const resultCorrect = ref(false);
const playerWords = ref({});
const wordRevealed = ref(false);
const selectedPlayerId = ref(null);

// Animation refs
const headerRowRef = ref(null);
const titleBlockRef = ref(null);
const flipStageRef = ref(null);
const flipInnerRef = ref(null);
const revealCardButtonRef = ref(null);
const resultPanelRef = ref(null);

const players = computed(() => gameStore.players);
const resultIcon = computed(() => resultEmoji.value === '🕵️' ? 'mdi:incognito' : (resultCorrect.value ? 'mdi:party-popper' : 'mdi:emoticon-dead'));

// Word pairs with similar characteristics
const wordPairs = [
  { word: "Strawberry", similar: "Apple" },
  { word: "Cat", similar: "Dog" },
  { word: "Pizza", similar: "Burger" },
  { word: "Beach", similar: "Mountain" },
  { word: "Rainbow", similar: "Sunset" },
  { word: "Music", similar: "Dance" },
  { word: "Book", similar: "Movie" },
  { word: "Phone", similar: "Computer" },
  { word: "Camera", similar: "Painting" },
  { word: "Birthday", similar: "Wedding" },
  { word: "Holiday", similar: "Vacation" },
  { word: "School", similar: "University" },
  { word: "Garden", similar: "Forest" },
  { word: "Ocean", similar: "Lake" },
  { word: "Desert", similar: "Beach" },
  { word: "River", similar: "Stream" },
  { word: "Bridge", similar: "Tunnel" },
  { word: "Castle", similar: "Palace" },
  { word: "Museum", similar: "Library" },
  { word: "Park", similar: "Garden" },
  { word: "Zoo", similar: "Farm" },
  { word: "Circus", similar: "Theater" },
  { word: "Concert", similar: "Festival" },
  { word: "Party", similar: "Celebration" },
  { word: "Picnic", similar: "Barbecue" },
  { word: "Camping", similar: "Hiking" },
  { word: "Car", similar: "Bike" },
  { word: "Train", similar: "Bus" },
  { word: "Plane", similar: "Helicopter" },
  { word: "Boat", similar: "Ship" }
];

function getPlayerWord(playerId) {
  return playerWords.value[playerId] || '';
}

// Tracks which word pairs have already been used this session so the same
// pair doesn't turn up again until every pair has been seen once.
const usedWordPairIndices = ref(new Set());

function pickWordPair() {
  const availableIndices = wordPairs
    .map((_, index) => index)
    .filter((index) => !usedWordPairIndices.value.has(index));

  let isRepeat = false;
  let indices = availableIndices;
  if (indices.length === 0) {
    isRepeat = true;
    usedWordPairIndices.value = new Set();
    indices = wordPairs.map((_, index) => index);
  }

  const chosenIndex = indices[Math.floor(Math.random() * indices.length)];
  usedWordPairIndices.value.add(chosenIndex);

  if (isRepeat) {
    push.info({ title: 'Fresh round!', message: "You've seen every word pair — shuffling for a new round.", duration: 4000 });
  }

  return wordPairs[chosenIndex];
}

function startGame() {
  // Select random word pair
  const randomPair = pickWordPair();
  secretWord.value = randomPair.word;

  // Select random Mr. White
  const randomIndex = Math.floor(Math.random() * players.value.length);
  mrWhitePlayer.value = players.value[randomIndex];

  // Assign words to all players
  playerWords.value = {};
  players.value.forEach(player => {
    if (player.id === mrWhitePlayer.value.id) {
      // Mr. White gets the similar word
      playerWords.value[player.id] = randomPair.similar;
    } else {
      // Everyone else gets the secret word
      playerWords.value[player.id] = randomPair.word;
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
    currentReveal.value = {
      player,
      isMrWhite: player.id === mrWhitePlayer.value.id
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

function votePhase() {
  selectedPlayerId.value = null;
  gamePhase.value = 'voting';
}

function selectMrWhite(player) {
  if (player.id === mrWhitePlayer.value.id) {
    resultMessage.value = "Correct! You found Mr. White!";
    resultEmoji.value = "🎉";
    resultCorrect.value = true;
  } else {
    resultMessage.value = "Wrong! Mr. White escaped!";
    resultEmoji.value = "😱";
    resultCorrect.value = false;
  }
  gamePhase.value = 'result';
}

function revealMrWhite() {
  resultMessage.value = "Mr. White Revealed!";
  resultEmoji.value = "🕵️";
  resultCorrect.value = false;
  gamePhase.value = 'result';
}

function playAgain() {
  gamePhase.value = 'setup';
  secretWord.value = "";
  mrWhitePlayer.value = null;
  revealIndex.value = 0;
  currentReveal.value = null;
  playerWords.value = {};
  wordRevealed.value = false;
  selectedPlayerId.value = null;
  gameStore.nextTurn();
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

function handleVotePhase(evt) {
  punchScale(evt?.currentTarget);
  votePhase();
}

function handleRevealMrWhite(evt) {
  punchScale(evt?.currentTarget);
  revealMrWhite();
}

function handleSelectMrWhite(player, evt) {
  if (selectedPlayerId.value !== null) return;
  punchScale(evt?.currentTarget);
  // Show the selected state briefly before advancing to results, so the
  // "voted for" highlight is actually perceivable (selectMrWhite() below
  // switches gamePhase synchronously, which would otherwise skip the paint).
  selectedPlayerId.value = player.id;
  setTimeout(() => {
    selectMrWhite(player);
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
  trackPageView('mr-white');

  gameStore.loadFromLocalStorage();

  if (players.value.length < 3) {
    alert('Mr. White requires at least 3 players!');
    navigateTo('/setup?game=mr-white');
    return;
  }

  nextTick(() => {
    staggerReveal([headerRowRef.value, titleBlockRef.value]);
  });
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
