<template>
  <div
    data-setup-container
    class="fixed inset-0 bg-nightlife text-paper px-4 pt-4 sm:px-6 md:px-8 md:pt-8 overflow-x-hidden overflow-y-auto"
    style="height: 100vh; height: calc(var(--vh, 1vh) * 100);"
  >
    <BackgroundIcons />

    <div class="max-w-3xl mx-auto relative z-10 min-h-full safe-bottom">
      <!-- Top bar -->
      <div ref="headerRef" class="flex items-center justify-between gap-3 mb-6 sm:mb-8">
        <NuxtLink to="/" class="nav-chip" aria-label="Home">
          <Icon icon="mdi:arrow-left" class="w-4 h-4" />
          <span>Home</span>
        </NuxtLink>
        <span
          class="badge-stamp text-[10px] px-3 py-1.5 border"
          :class="isFamilyMode ? 'border-volt/40 text-volt bg-volt/10' : 'border-hot/40 text-hot bg-hot/10'"
        >
          <Icon :icon="isFamilyMode ? 'mdi:human-male-female-child' : 'mdi:fire'" class="w-3.5 h-3.5" />
          {{ isFamilyMode ? 'Family' : 'After dark' }}
        </span>
      </div>

      <!-- Step header + progress -->
      <div class="mb-7 sm:mb-9">
        <div class="flex gap-2 mb-5" role="progressbar" :aria-valuenow="currentStep + 1" :aria-valuemin="1" :aria-valuemax="steps.length">
          <button
            v-for="(step, index) in steps"
            :key="index"
            type="button"
            class="flex-1 text-left group py-3 -my-3"
            :disabled="index > currentStep"
            :aria-label="`Step ${index + 1}: ${step.title}`"
            @click="index < currentStep && goToStep(index)"
          >
            <span class="block h-1.5 rounded-full bg-white/10 overflow-hidden">
              <span
                class="block h-full rounded-full bg-hot transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                :style="{ width: index <= currentStep ? '100%' : '0%' }"
              />
            </span>
            <span
              class="mt-2 hidden sm:flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors"
              :class="index === currentStep ? 'text-paper' : index < currentStep ? 'text-paper/50 group-hover:text-paper/80' : 'text-paper/25'"
            >
              <Icon v-if="index < currentStep" icon="mdi:check" class="w-3.5 h-3.5 text-volt" />
              {{ step.title }}
            </span>
          </button>
        </div>

        <div ref="titleRef">
          <p class="eyebrow mb-2">Step {{ String(currentStep + 1).padStart(2, '0') }} of {{ String(steps.length).padStart(2, '0') }}</p>
          <h1 class="font-display text-4xl sm:text-5xl font-extrabold leading-[1.02]">
            <template v-if="currentStepKey === 'mode'">How are we <span class="text-gradient">playing?</span></template>
            <template v-else-if="currentStepKey === 'players'">Who's <span class="text-gradient">in?</span></template>
            <template v-else>Pick your <span class="text-gradient">game.</span></template>
          </h1>
          <p class="mt-2 text-paper/55 text-sm sm:text-base">
            <template v-if="currentStepKey === 'mode'">Decide who the prompts can target.</template>
            <template v-else-if="currentStepKey === 'players'">At least two. Names only — nobody's checking ID.</template>
            <template v-else>Tap one to select it, then hit start.</template>
          </p>
        </div>
      </div>

      <div ref="stepBodyRef">
        <!-- ======================= Step: Game mode (adult only) ======================= -->
        <div v-if="currentStepKey === 'mode'" class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <button
            v-for="(mode, modeIndex) in gameModes"
            :key="mode.value"
            @click="gameStore.setGameMode(mode.value); punchScale($event.currentTarget)"
            class="mode-card stagger-item !flex-row sm:!flex-col !items-center sm:!items-start !text-left !gap-4 sm:!gap-1 !p-4 sm:!p-6 sm:min-h-[11rem]"
            :class="[modeIndex === 1 ? 'is-volt' : '', { 'is-active': gameStore.gameMode === mode.value }]"
          >
            <!-- Phones: compact row (icon beside text) so both choices fit on
                 screen above the action bar. sm+: a tall tile. -->
            <span
              class="w-12 h-12 shrink-0 rounded-2xl grid place-items-center sm:mb-2"
              :class="modeIndex === 1 ? 'bg-volt text-ink' : 'bg-hot text-white'"
            >
              <Icon :icon="mode.icon" class="w-6 h-6" />
            </span>
            <span class="flex flex-col gap-1 min-w-0 pr-6 sm:pr-0">
              <span class="mode-card-title !text-xl sm:!text-2xl text-paper">{{ mode.label }}</span>
              <span class="mode-card-desc !text-left !text-sm">{{ mode.description }}</span>
            </span>
            <Icon icon="mdi:check-circle" class="mode-card-check !w-6 !h-6 !top-4 !right-4" />
          </button>
        </div>

        <!-- ======================= Step: Players ======================= -->
        <div v-if="currentStepKey === 'players'" class="space-y-4">
          <div class="flex items-center justify-between gap-3 flex-wrap stagger-item">
            <div class="inline-flex items-center gap-2.5 rounded-full bg-white/5 border border-white/10 pl-1.5 pr-4 py-1.5">
              <span class="avatar w-8 h-8 text-sm">{{ tempPlayers.length }}</span>
              <span class="text-sm text-paper/70 font-semibold">player{{ tempPlayers.length !== 1 ? 's' : '' }} at the table</span>
            </div>
            <p v-if="resumedPlayers" class="text-xs text-volt/90 flex items-center gap-1.5">
              <Icon icon="mdi:restore" class="w-4 h-4" />
              Picking up where you left off
            </p>
          </div>

          <!-- Quick start: shown until anyone has been named -->
          <div v-if="tempPlayers.every((p) => !p.name.trim())" class="stagger-item">
            <p class="text-xs uppercase tracking-[0.16em] text-paper/40 font-semibold mb-2.5">Quick start</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="count in [2, 3, 4, 5, 6]"
                :key="count"
                @click="quickAddPlayers(count); punchScale($event.currentTarget)"
                class="quick-chip"
                :class="{ 'is-active': tempPlayers.length === count }"
              >
                <Icon icon="mdi:account-multiple" class="w-4 h-4" />
                {{ count }}
              </button>
            </div>
          </div>

          <!-- Player list -->
          <TransitionGroup tag="div" name="player" class="space-y-2.5 relative">
            <div
              v-for="(player, index) in tempPlayers"
              :key="player.id"
              class="player-row"
            >
              <div class="flex flex-col sm:flex-row sm:items-center gap-3">
                <div class="flex items-center gap-3 flex-1 min-w-0">
                  <span
                    class="avatar w-11 h-11 text-base transition-all"
                    :class="avatarTone(player.gender)"
                  >
                    {{ player.name.trim() ? player.name.trim().charAt(0).toUpperCase() : index + 1 }}
                  </span>
                  <input
                    v-model="tempPlayers[index].name"
                    :placeholder="`Player ${index + 1}`"
                    :aria-label="`Player ${index + 1} name`"
                    type="text"
                    inputmode="text"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    maxlength="24"
                    class="field !min-h-[46px] !py-2.5 flex-1 min-w-0"
                    @keyup.enter="focusNextPlayer(index)"
                  />
                  <button
                    @click="removePlayer(index)"
                    :disabled="tempPlayers.length < 3"
                    class="remove-btn sm:hidden"
                    :title="tempPlayers.length < 3 ? 'Need at least 2 players' : 'Remove player'"
                    :aria-label="`Remove player ${index + 1}`"
                  >
                    <Icon icon="mdi:close" class="w-5 h-5" />
                  </button>
                </div>

                <div class="flex items-center gap-2">
                  <div v-if="!isFamilyMode" class="flex-1 sm:w-64 sm:flex-none">
                    <GenderPicker
                      :model-value="tempPlayers[index].gender"
                      aria-label="Player gender"
                      @update:model-value="tempPlayers[index].gender = $event"
                    />
                  </div>
                  <button
                    @click="removePlayer(index)"
                    :disabled="tempPlayers.length < 3"
                    class="remove-btn hidden sm:grid"
                    :title="tempPlayers.length < 3 ? 'Need at least 2 players' : 'Remove player'"
                    :aria-label="`Remove player ${index + 1}`"
                  >
                    <Icon icon="mdi:close" class="w-5 h-5" />
                  </button>
                </div>
              </div>

              <!-- Pairing (Paired mode only) -->
              <div
                v-if="!isFamilyMode && gameStore.gameMode === 'relationship' && tempPlayers[index].name.trim() !== ''"
                class="mt-3 pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3"
              >
                <span class="text-xs uppercase tracking-[0.14em] font-semibold text-paper/45 flex items-center gap-1.5">
                  <Icon icon="mdi:heart" class="w-4 h-4 text-hot" />
                  Partner
                </span>
                <span v-if="tempPlayers[index].partnerId" class="inline-flex items-center gap-2 rounded-full bg-volt/10 border border-volt/30 pl-3 pr-1 py-1 text-sm font-semibold text-volt">
                  {{ tempPlayers.find(p => p.id === tempPlayers[index].partnerId)?.name || 'Unknown' }}
                  <button
                    @click="unPair(index)"
                    class="w-6 h-6 grid place-items-center rounded-full hover:bg-volt/20 transition-colors"
                    title="Unpair"
                    aria-label="Unpair"
                  >
                    <Icon icon="mdi:close" class="w-3.5 h-3.5" />
                  </button>
                </span>
                <select
                  v-else
                  :value="tempPlayers[index].partnerId || ''"
                  @change="handlePartnerSelect(index, $event.target.value)"
                  class="field !min-h-[40px] !py-1.5 !text-sm max-w-[200px]"
                >
                  <option value="">Choose partner…</option>
                  <option
                    v-for="otherPlayer in tempPlayers.filter((p, i) => i !== index && p.name.trim() !== '' && !p.partnerId)"
                    :key="otherPlayer.id"
                    :value="otherPlayer.id"
                  >
                    {{ otherPlayer.name }}
                  </option>
                </select>
              </div>
            </div>
          </TransitionGroup>

          <!-- Pairing status -->
          <div
            v-if="!isFamilyMode && gameStore.gameMode === 'relationship' && tempPlayers.length >= 2"
            class="card-poster p-4 flex items-center gap-3"
          >
            <span class="w-10 h-10 rounded-xl bg-hot grid place-items-center flex-shrink-0">
              <Icon icon="mdi:heart-multiple" class="w-5 h-5 text-white" />
            </span>
            <p class="text-sm text-paper/70">
              <span class="font-bold text-paper">{{ Math.floor(tempPlayers.filter(p => p.partnerId).length / 2) }} pair(s)</span> formed ·
              {{ tempPlayers.filter(p => !p.partnerId && p.name.trim() !== '').length }} unpaired
            </p>
          </div>

          <button
            @click="addPlayer(); punchScale($event.currentTarget)"
            class="add-player"
          >
            <span class="w-8 h-8 rounded-full bg-hot grid place-items-center">
              <Icon icon="mdi:plus" class="w-5 h-5 text-white" />
            </span>
            Add player
          </button>
        </div>

        <!-- ======================= Step: Game ======================= -->
        <div v-if="currentStepKey === 'game'" class="space-y-8">
          <div v-for="section in gameSections" :key="section.title">
            <h3 class="flex items-center gap-2 mb-3.5 text-xs uppercase tracking-[0.18em] font-bold stagger-item" :class="section.tone === 'volt' ? 'text-volt' : 'text-hot'">
              <Icon :icon="section.icon" class="w-4 h-4" />
              {{ section.title }}
              <span class="flex-1 h-px bg-gradient-to-r from-white/10 to-transparent ml-2" />
            </h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <button
                v-for="game in section.games"
                :key="game.value"
                @click="gameStore.setSelectedGame(game.value); punchScale($event.currentTarget)"
                class="pick-card stagger-item group"
                :class="[section.tone === 'volt' ? 'is-volt' : 'is-hot', { 'is-active': gameStore.selectedGame === game.value }]"
                :aria-pressed="gameStore.selectedGame === game.value"
              >
                <span class="pick-card-icon" :class="section.tone === 'volt' ? 'bg-volt text-ink' : 'bg-hot text-white'">
                  <Icon :icon="game.icon" class="w-6 h-6" />
                </span>
                <span class="font-display font-extrabold text-base sm:text-lg leading-tight text-paper mt-auto">{{ game.name }}</span>
                <span class="text-xs text-paper/50 mt-0.5">{{ game.description }}</span>
                <span class="pick-card-check" aria-hidden="true">
                  <Icon icon="mdi:check-bold" class="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Navigation: sticky so Continue / Start stay reachable -->
      <StickyActionBar>
        <div class="w-full">
          <Transition name="hint">
            <p v-if="proceedHint" class="text-center text-paper/55 text-xs sm:text-sm mb-2.5 flex items-center justify-center gap-1.5">
              <Icon icon="mdi:information-outline" class="w-4 h-4 text-hot" />
              {{ proceedHint }}
            </p>
          </Transition>
          <div class="flex gap-2.5">
            <button
              v-if="currentStep > 0"
              @click="previousStep(); punchScale($event.currentTarget)"
              class="btn btn-secondary !w-auto !px-5"
              aria-label="Back"
            >
              <Icon icon="mdi:arrow-left" class="w-5 h-5" />
            </button>

            <button
              v-if="currentStep < steps.length - 1"
              @click="nextStep(); punchScale($event.currentTarget)"
              :disabled="!canProceed"
              class="btn btn-primary flex-1"
            >
              Continue
              <Icon icon="mdi:arrow-right" class="w-5 h-5" />
            </button>
            <button
              v-else
              @click="handleStartGame($event)"
              :disabled="!gameStore.canStartGame"
              class="btn btn-primary is-brand flex-1"
            >
              <Icon icon="mdi:play" class="w-5 h-5" />
              Start {{ selectedGameName || 'game' }}
            </button>
          </div>
        </div>
      </StickyActionBar>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from "vue";
import { Icon } from "@iconify/vue";
import gsap from "gsap";
import { useGameStore } from "~/stores/game";
import { useAnalytics } from "~/composables/useAnalytics";
import { navigateTo } from "#app";
import { punchScale, celebrateBurst } from "~/composables/useGameAnimations";

const gameStore = useGameStore();
const { trackGameSelection, trackPageView } = useAnalytics();

const route = useRoute();
const isFamilyMode = computed(() => route.query.mode === 'family');

const currentStep = ref(0);
const tempPlayers = ref([
  { id: generateId(), name: "", gender: "male" },
  { id: generateId(), name: "", gender: "female" },
]);
const resumedPlayers = ref(false);

// Animation refs
const headerRef = ref(null);
const titleRef = ref(null);
const stepBodyRef = ref(null);

const steps = computed(() => {
  if (isFamilyMode.value) {
    return [
      { key: "players", title: "Players" },
      { key: "game", title: "Game" },
    ];
  }
  return [
    { key: "mode", title: "Mode" },
    { key: "players", title: "Players" },
    { key: "game", title: "Game" },
  ];
});

const currentStepKey = computed(() => steps.value[currentStep.value]?.key);

const gameModes = [
  {
    value: "free-for-all",
    label: "Free For All",
    icon: "mdi:account-group",
    description: "Anyone can be targeted by anyone. Pure chaos.",
  },
  {
    value: "relationship",
    label: "Paired Mode",
    icon: "mdi:heart",
    description: "Prompts only target your partner. For couples nights.",
  },
];

const availableGames = computed(() => {
  const allGames = [
    // Family-friendly games
    { value: "charades", name: "Charades", description: "Act it out!", icon: "mdi:human-handsup", familyFriendly: true },
    { value: "imposter", name: "Imposter", description: "Find the fake", icon: "mdi:account-question", familyFriendly: true },
    { value: "mr-white", name: "Mr. White", description: "Blend in or be found", icon: "mdi:incognito", familyFriendly: true },
    // Adult games
    { value: "truth-or-dare", name: "Truth or Dare", description: "Reveal or risk", icon: "mdi:cards-heart", familyFriendly: false },
    { value: "dice-of-desire", name: "Dice of Desire", description: "Roll for desires", icon: "mdi:dice-6", familyFriendly: false },
    { value: "do-or-drink", name: "Do or Drink", description: "Do or dodge", icon: "mdi:glass-cocktail", familyFriendly: false },
    { value: "never-have-i-ever", name: "Never Have I Ever", description: "Confess all", icon: "mdi:hand-back-right", familyFriendly: false },
    { value: "most-likely-to", name: "Most Likely To", description: "Who fits this?", icon: "mdi:account-group-outline", familyFriendly: false },
    { value: "would-you-rather", name: "Would You Rather", description: "Defend your choice", icon: "mdi:help-circle", familyFriendly: false },
  ];

  if (isFamilyMode.value) {
    return allGames.filter(game => game.familyFriendly);
  }
  const adultGames = allGames.filter(game => !game.familyFriendly);
  const familyGames = allGames.filter(game => game.familyFriendly);
  return [...adultGames, ...familyGames];
});

const gameSections = computed(() => {
  if (isFamilyMode.value) {
    return [{ title: "Family games", tone: "volt", icon: "mdi:human-male-female-child", games: availableGames.value }];
  }
  return [
    { title: "After dark", tone: "hot", icon: "mdi:fire", games: availableGames.value.filter(g => !g.familyFriendly) },
    { title: "Friendly", tone: "volt", icon: "mdi:heart-multiple", games: availableGames.value.filter(g => g.familyFriendly) },
  ];
});

const selectedGameName = computed(
  () => availableGames.value.find((g) => g.value === gameStore.selectedGame)?.name
);

function avatarTone(gender) {
  if (isFamilyMode.value) return "is-iris";
  if (gender === "female") return "is-volt";
  if (gender === "other") return "is-iris";
  return "";
}

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

function quickAddPlayers(count) {
  tempPlayers.value = Array.from({ length: count }, (_, i) => ({
    id: generateId(),
    name: "",
    gender: i % 2 === 0 ? "male" : "female",
  }));
}

function addPlayer() {
  tempPlayers.value.push({
    id: generateId(),
    name: "",
    gender: "male",
  });
}

function selectPartner(playerIndex, partnerIndex) {
  const player = tempPlayers.value[playerIndex];
  const partner = tempPlayers.value[partnerIndex];

  // If already paired with someone else, unlink them
  if (player.partnerId) {
    const oldPartner = tempPlayers.value.find(p => p.id === player.partnerId);
    if (oldPartner) {
      oldPartner.partnerId = null;
    }
  }

  // If partner is already paired, unlink them
  if (partner.partnerId) {
    const oldPartnerOfPartner = tempPlayers.value.find(p => p.id === partner.partnerId);
    if (oldPartnerOfPartner) {
      oldPartnerOfPartner.partnerId = null;
    }
  }

  // Create new pairing
  player.partnerId = partner.id;
  partner.partnerId = player.id;
}

function handlePartnerSelect(playerIndex, selectedPartnerId) {
  if (selectedPartnerId) {
    const partnerIndex = tempPlayers.value.findIndex(p => p.id === selectedPartnerId);
    if (partnerIndex !== -1) {
      selectPartner(playerIndex, partnerIndex);
    }
  } else {
    unPair(playerIndex);
  }
}

function unPair(playerIndex) {
  const player = tempPlayers.value[playerIndex];
  if (player.partnerId) {
    const partner = tempPlayers.value.find(p => p.id === player.partnerId);
    if (partner) {
      partner.partnerId = null;
    }
    player.partnerId = null;
  }
}

const removePlayer = (index) => {
  if (tempPlayers.value.length > 2) {
    tempPlayers.value.splice(index, 1);
  }
};

function focusNextPlayer(currentIndex) {
  if (currentIndex < tempPlayers.value.length - 1) {
    const nextInput = document.querySelectorAll('input[placeholder*="Player"]')[currentIndex + 1];
    if (nextInput) {
      nextInput.focus();
    }
  } else {
    // If last player, add a new one
    addPlayer();
    setTimeout(() => {
      const inputs = document.querySelectorAll('input[placeholder*="Player"]');
      if (inputs[inputs.length - 1]) {
        inputs[inputs.length - 1].focus();
      }
    }, 100);
  }
}

const allPlayersHaveNames = computed(() => {
  return tempPlayers.value.length >= 2 && tempPlayers.value.every((p) => p.name.trim() !== "");
});

const canProceed = computed(() => {
  if (currentStepKey.value === "mode") return gameStore.gameMode !== null;
  if (currentStepKey.value === "players") return allPlayersHaveNames.value;
  if (currentStepKey.value === "game") return gameStore.selectedGame !== null;
  return false;
});

// Short reason Continue/Start Game is disabled, shown right above the
// sticky nav bar (not just near the player list, which can scroll away).
const proceedHint = computed(() => {
  if (canProceed.value) return null;
  if (currentStepKey.value === "mode") return "Choose a game mode to continue";
  if (currentStepKey.value === "players") {
    return tempPlayers.value.length < 2 ? "Add at least 2 players" : "Every player needs a name";
  }
  if (currentStepKey.value === "game") return "Pick a game to continue";
  return null;
});

function savePlayersIfLeavingPlayerStep() {
  if (currentStepKey.value === "players") {
    gameStore.setPlayers(tempPlayers.value);
    if (isFamilyMode.value) {
      gameStore.setGameMode('free-for-all');
    }
  }
}

function nextStep() {
  if (!canProceed.value) return;
  savePlayersIfLeavingPlayerStep();
  if (currentStep.value < steps.value.length - 1) {
    currentStep.value++;
  }
  animateStepBody(1);
}

function previousStep() {
  if (currentStep.value > 0) {
    currentStep.value--;
  }
  animateStepBody(-1);
}

function goToStep(index) {
  if (index >= currentStep.value) return;
  currentStep.value = index;
  animateStepBody(-1);
}

// Direction-aware step change: the new step slides in from the side you're
// heading toward, then its pieces cascade in.
function animateStepBody(direction = 1) {
  nextTick(() => {
    const body = stepBodyRef.value;
    const title = titleRef.value;
    if (!body) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      title,
      { x: 30 * direction, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.55, ease: 'expo.out', clearProps: 'transform' }
    );
    gsap.fromTo(
      body,
      { x: 50 * direction, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.6, ease: 'expo.out', clearProps: 'transform' }
    );
    const items = body.querySelectorAll('.stagger-item');
    if (items.length) {
      gsap.fromTo(
        items,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.04, delay: 0.08, clearProps: 'transform' }
      );
    }
  });
}

const startGame = async () => {
  if (tempPlayers.value.length > 0) {
    gameStore.setPlayers(tempPlayers.value);
  }

  gameStore.saveToLocalStorage();

  const gameName = selectedGameName.value || gameStore.selectedGame;
  trackGameSelection(gameName);

  navigateTo(`/game/${gameStore.selectedGame}`);
};

const handleStartGame = (evt) => {
  celebrateBurst(evt?.currentTarget);
  startGame();
};

onMounted(() => {
  trackPageView("setup");

  gameStore.loadFromLocalStorage();

  if (gameStore.players.length > 0) {
    resumedPlayers.value = true;
    tempPlayers.value = gameStore.players.map((p) => ({
      ...p,
      gender: p.gender || 'male'
    }));
  }

  if (typeof window !== 'undefined') {
    const urlParams = new URLSearchParams(window.location.search);
    const modeParam = urlParams.get('mode');

    gameStore.setFamilyMode(modeParam === 'family');

    const gameParam = urlParams.get('game');
    const stepParam = urlParams.get('step');

    if (gameParam) {
      gameStore.setSelectedGame(gameParam);
    }

    const gameStepIndex = steps.value.findIndex((s) => s.key === 'game');
    if (stepParam === 'game-selection') {
      currentStep.value = gameStepIndex;
    } else if (gameParam) {
      if (isFamilyMode.value) {
        if (gameStore.players.length >= 2) currentStep.value = gameStepIndex;
      } else if (gameStore.players.length >= 2 && gameStore.gameMode) {
        currentStep.value = gameStepIndex;
      }
    }

    // Prevent viewport resize on mobile when keyboard appears
    const setViewportHeight = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
    };

    setViewportHeight();
    window.addEventListener('resize', setViewportHeight);
    window.addEventListener('orientationchange', setViewportHeight);

    let viewportHandler = null;
    if (window.visualViewport) {
      viewportHandler = () => {
        const container = document.querySelector('[data-setup-container]');
        if (container) {
          container.style.height = `${window.visualViewport.height}px`;
        }
      };

      window.visualViewport.addEventListener('resize', viewportHandler);
      window.visualViewport.addEventListener('scroll', viewportHandler);
    }

    onBeforeUnmount(() => {
      window.removeEventListener('resize', setViewportHeight);
      window.removeEventListener('orientationchange', setViewportHeight);
      if (window.visualViewport && viewportHandler) {
        window.visualViewport.removeEventListener('resize', viewportHandler);
        window.visualViewport.removeEventListener('scroll', viewportHandler);
      }
    });
  }

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.fromTo(headerRef.value, { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', clearProps: 'transform' });
  }
  animateStepBody(1);
});
</script>

<style scoped>
.quick-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 40px;
  padding: 0.4rem 1rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-family: var(--font-display);
  font-weight: 800;
  color: rgba(247, 243, 255, 0.75);
  transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
}
.quick-chip:hover,
.quick-chip.is-active {
  border-color: rgba(255, 45, 111, 0.55);
  background: rgba(255, 45, 111, 0.12);
  color: var(--color-paper);
}

.player-row {
  padding: 0.85rem;
  border-radius: 22px;
  background:
    linear-gradient(165deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.01) 55%),
    var(--color-card);
  border: 1px solid rgba(255, 255, 255, 0.08);
  transition: border-color 0.3s ease;
}
.player-row:focus-within {
  border-color: rgba(255, 45, 111, 0.4);
}
.remove-btn {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  color: rgba(247, 243, 255, 0.45);
  background: rgba(255, 255, 255, 0.04);
  transition: color 0.2s ease, background-color 0.2s ease;
}
.remove-btn:not(:disabled):hover {
  color: var(--color-wine);
  background: rgba(255, 92, 108, 0.12);
}
.remove-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.add-player {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.7rem;
  width: 100%;
  min-height: 58px;
  border-radius: 22px;
  border: 1.5px dashed rgba(255, 255, 255, 0.16);
  font-family: var(--font-display);
  font-weight: 800;
  color: rgba(247, 243, 255, 0.75);
  transition: border-color 0.25s ease, background-color 0.25s ease, color 0.25s ease;
}
.add-player:hover {
  border-color: rgba(255, 45, 111, 0.6);
  background: rgba(255, 45, 111, 0.06);
  color: var(--color-paper);
}

/* Player add/remove choreography */
.player-enter-active {
  transition: opacity 0.4s ease, transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.player-leave-active {
  transition: opacity 0.25s ease, transform 0.3s ease;
  position: absolute;
  left: 0;
  right: 0;
}
.player-enter-from {
  opacity: 0;
  transform: translateY(16px) scale(0.96);
}
.player-leave-to {
  opacity: 0;
  transform: translateX(40px) scale(0.96);
}
.player-move {
  transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
}

/* Game picker card */
.pick-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-height: 150px;
  padding: 1rem;
  border-radius: 22px;
  text-align: left;
  background:
    linear-gradient(165deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.01) 55%),
    var(--color-card);
  border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden;
  transition: border-color 0.3s ease, box-shadow 0.35s ease, translate 0.35s var(--ease-spring);
}
.pick-card::after {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(140% 90% at 0% 0%, rgba(255, 45, 111, 0.25), transparent 55%);
  opacity: 0;
  transition: opacity 0.35s ease;
  pointer-events: none;
}
.pick-card.is-volt::after {
  background: radial-gradient(140% 90% at 0% 0%, rgba(255, 181, 71, 0.22), transparent 55%);
}
.pick-card:hover {
  translate: 0 -3px;
  border-color: rgba(255, 255, 255, 0.18);
}
.pick-card.is-active::after {
  opacity: 1;
}
.pick-card.is-hot.is-active {
  border-color: rgba(255, 45, 111, 0.75);
  box-shadow: var(--glow-hot);
}
.pick-card.is-volt.is-active {
  border-color: rgba(255, 181, 71, 0.75);
  box-shadow: var(--glow-volt);
}
.pick-card > * {
  position: relative;
  z-index: 1;
}
.pick-card-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-bottom: 1rem;
  border-radius: 14px;
  transition: rotate 0.5s var(--ease-spring), scale 0.5s var(--ease-spring);
}
.pick-card:hover .pick-card-icon,
.pick-card.is-active .pick-card-icon {
  rotate: -8deg;
  scale: 1.08;
}
.pick-card-check {
  position: absolute !important;
  top: 0.8rem;
  right: 0.8rem;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background-image: var(--grad-hot);
  color: #fff;
  opacity: 0;
  scale: 0.3;
  transition: opacity 0.25s ease, scale 0.45s var(--ease-spring);
}
.pick-card.is-volt .pick-card-check {
  background-image: var(--grad-volt);
  color: var(--color-ink);
}
.pick-card.is-active .pick-card-check {
  opacity: 1;
  scale: 1;
}

.hint-enter-active,
.hint-leave-active {
  transition: opacity 0.25s ease, transform 0.3s ease;
}
.hint-enter-from,
.hint-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>

<style>
/* Prevent viewport expansion on mobile */
@media (max-width: 768px) {
  [data-setup-container] {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    overflow: hidden !important;
    background-color: #07060c !important;
  }

  /* Inner content scroller (the aurora is fixed, so this only affects the content wrapper) */
  [data-setup-container] > div:not(.aurora) {
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    height: 100% !important;
    max-height: 100vh !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
  }

  [data-setup-container] input:focus {
    transform: translateZ(0);
    -webkit-transform: translateZ(0);
  }

  @supports (height: 100dvh) {
    [data-setup-container] {
      height: 100dvh !important;
    }
    [data-setup-container] > div:not(.aurora) {
      max-height: 100dvh !important;
    }
  }
  /* Do NOT set html/body overflow:hidden here – it breaks scroll on lobby/index on iPhone */
}
</style>
