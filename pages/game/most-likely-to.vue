<template>
  <div class="min-h-screen bg-nightlife text-paper p-3 sm:p-4 relative overflow-x-hidden overflow-y-auto safe-bottom">
    <!-- Background Icons Pattern -->
    <BackgroundIcons />

    <div class="max-w-4xl mx-auto relative z-10 pt-4 sm:pt-6 md:pt-8">
      <!-- Header with Home Button -->
      <div ref="headerRowRef" class="mb-6 sm:mb-8">
        <div class="flex items-center justify-between gap-2">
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

          <span class="badge-stamp text-[10px] px-3 py-1.5 border border-hot/40 text-hot bg-hot/10 shrink-0">
            <Icon icon="mdi:counter" class="w-3.5 h-3.5" />
            <span>Round {{ roundCount }}</span>
          </span>
        </div>

        <!-- Current turn -->
        <div class="mt-4 flex justify-center">
          <div class="inline-flex items-center gap-3 rounded-full bg-white/5 border border-white/10 pl-1.5 pr-5 py-1.5 max-w-full min-w-0 backdrop-blur-md">
            <span class="avatar w-9 h-9 text-base">{{ (currentPlayer?.name || 'Player').charAt(0).toUpperCase() }}</span>
            <span class="min-w-0 text-left">
              <span class="block text-[10px] font-semibold uppercase tracking-[0.2em] text-paper/45 leading-none mb-1">Now playing</span>
              <span class="flex items-center gap-1.5 min-w-0 font-display font-extrabold text-base sm:text-lg leading-tight">
                <span class="truncate">{{ currentPlayer?.name || 'Player' }}</span>
                <span class="flex-shrink-0 text-hot">{{ currentPlayer?.gender === 'male' ? '♂' : currentPlayer?.gender === 'female' ? '♀' : '' }}</span>
              </span>
            </span>
          </div>
        </div>
      </div>

      <!-- Game Title Card -->
      <div ref="titleBlockRef" class="text-center mb-7 sm:mb-8">
        <p class="eyebrow mb-3">{{ isMultiplayer ? 'Everyone votes' : 'Point & drink' }}</p>
        <h1 class="font-display text-4xl sm:text-6xl font-extrabold leading-[1] mb-3 text-paper">
          Most <span class="text-gradient">likely</span> to
        </h1>
        <p class="text-paper/55 text-sm sm:text-base">Point at someone — majority rules.</p>
      </div>

      <!-- Main Question Card -->
      <div ref="questionCardRef" class="mb-6">
        <div class="card-face p-8 md:p-10 min-h-[280px] flex items-center justify-center">
          <div class="card-index card-index-tl text-hot"><Icon icon="mdi:account-question" class="w-3.5 h-3.5" />M</div>
          <div class="card-index card-index-br text-hot"><Icon icon="mdi:account-question" class="w-3.5 h-3.5" />M</div>

          <div class="text-center relative z-10 w-full">
            <div class="mb-6 flex justify-center">
              <div class="badge-stamp px-5 py-2.5 text-xs sm:text-sm bg-hot text-white shadow-hard-sm">
                <Icon icon="mdi:account-question" class="w-5 h-5" />
                Most likely to
              </div>
            </div>

            <p ref="questionTextRef" class="font-display text-xl md:text-3xl font-extrabold leading-snug px-2 text-paper break-words">
              {{ question?.text || 'Get ready to point fingers...' }}
            </p>
          </div>
        </div>
        <CardFeedback game="most-likely-to" :text="question?.text" />
      </div>

      <!-- Multiplayer Voting (if in multiplayer mode) -->
      <div v-if="isMultiplayer && roomState && roomState.gamePhase === 'playing'" class="mb-6">
        <div class="card-poster p-4 sm:p-6">
          <div class="text-center mb-4">
            <p class="eyebrow">Cast your vote</p>
            <h3 class="font-display text-2xl font-extrabold mt-1">Who's most likely to…</h3>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <button
              v-for="player in availablePlayers"
              :key="player.socketId"
              @click="handleVoteForPlayerClick(player.socketId, $event)"
              :disabled="hasVoted"
              class="vote-chip p-4 rounded-2xl border min-w-0 disabled:opacity-50 disabled:cursor-not-allowed"
              :class="selectedPlayer === player.socketId ? 'is-selected bg-hot/10 border-hot' : 'bg-white/5 border-white/10 hover:border-hot/50 hover:bg-white/[0.08]'"
            >
              <div
                class="avatar w-12 h-12 mx-auto mb-2.5 text-xl"
                :class="selectedPlayer === player.socketId ? '' : 'is-iris'"
              >
                {{ player.nickname.charAt(0).toUpperCase() }}
              </div>
              <div class="text-sm font-display font-bold text-center truncate">{{ player.nickname }}</div>
              <div v-if="player.isHost" class="text-[10px] text-volt text-center mt-1 font-semibold uppercase tracking-[0.16em]">Host</div>
            </button>
          </div>
          <div v-if="hasVoted" class="mt-4 text-center text-paper/60 text-sm font-medium flex items-center justify-center gap-2">
            <Icon icon="mdi:check-circle" class="w-4 h-4 text-volt" />
            <span>Vote submitted! Waiting for other players...</span>
          </div>
        </div>
      </div>

      <!-- Multiplayer Results -->
      <div v-if="isMultiplayer && roomState && roomState.gamePhase === 'results'" class="mb-6">
        <div class="card-poster p-4 sm:p-6">
          <div class="text-center mb-4">
            <p class="eyebrow">The verdict</p>
            <h3 class="font-display text-2xl sm:text-3xl font-extrabold mt-1">Results</h3>
          </div>
          <div class="space-y-3">
            <div
              v-for="(playerVotes, playerId) in voteDistribution"
              :key="playerId"
              class="rounded-2xl p-4 border transition-colors"
              :class="playerId === winnerId ? 'bg-volt/10 border-volt/60 shadow-[var(--glow-volt)]' : 'bg-white/[0.04] border-white/10'"
            >
              <div class="flex items-center justify-between gap-3 mb-2.5">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="avatar w-10 h-10" :class="playerId === winnerId ? 'is-volt' : 'is-iris'">
                    {{ getPlayerName(playerId)?.charAt(0).toUpperCase() }}
                  </div>
                  <div class="min-w-0">
                    <div class="font-display font-bold truncate">{{ getPlayerName(playerId) }}</div>
                    <div v-if="roomState && roomState.answerVisibility === 'public'" class="text-xs text-paper/50 break-words">
                      Voted by: {{ getVoterNames(playerId).join(', ') }}
                    </div>
                  </div>
                </div>
                <div class="text-2xl font-display font-extrabold tabular-nums shrink-0" :class="playerId === winnerId ? 'text-volt' : 'text-paper'">{{ playerVotes.length }}</div>
              </div>
              <div class="h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  class="h-full rounded-full transition-[width] duration-500"
                  :class="playerId === winnerId ? 'bg-volt' : 'bg-hot'"
                  :style="{ width: `${totalVotes ? (playerVotes.length / totalVotes) * 100 : 0}%` }"
                ></div>
              </div>
            </div>
          </div>
          <div v-if="winnerId" class="mt-6 text-center flex items-center justify-center gap-2 min-w-0">
            <Icon icon="mdi:trophy" class="w-6 h-6 text-volt shrink-0" />
            <span class="text-xl font-display font-extrabold text-paper truncate">Winner: <span class="text-volt">{{ getPlayerName(winnerId) }}</span></span>
          </div>
          <div v-if="isHost" class="mt-4">
            <button
              @click="handleNextRoundClick"
              class="btn btn-primary is-volt"
            >
              <Icon icon="mdi:arrow-right" class="w-5 h-5" />
              Next question
            </button>
          </div>
        </div>
      </div>

      <!-- Primary Action Buttons (Single-Device Mode): kept reachable without scrolling -->
      <StickyActionBar v-if="!isMultiplayer">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
          <button
            @click="handleFetchAnotherClick"
            class="btn btn-secondary md:min-h-[54px]"
          >
            <Icon icon="mdi:refresh" class="w-5 h-5" />
            <span>Next question</span>
          </button>

          <button
            @click="handleApplyPenaltyClick"
            class="btn btn-primary"
          >
            <Icon icon="mdi:glass-cocktail" class="w-6 h-6" />
            <span>Drink penalty</span>
          </button>
        </div>
      </StickyActionBar>

      <!-- Penalty Display -->
      <transition name="bounce-in">
        <div v-if="showPenalty" ref="penaltyBlockRef" class="mb-6">
          <div class="card-poster p-5 sm:p-6 text-center">
            <div class="flex items-center justify-center gap-3 mb-2">
              <Icon icon="mdi:alert-circle" class="w-8 h-8 text-hot shrink-0" />
              <p class="font-display font-extrabold text-xl sm:text-2xl text-paper min-w-0 break-words">{{ penaltyMessage }}</p>
              <Icon icon="mdi:alert-circle" class="w-8 h-8 text-hot shrink-0" />
            </div>
            <p class="text-paper/60 text-sm mt-2">Time to pay up!</p>
          </div>
        </div>
      </transition>

      <!-- Game Stats: collapsed by default so it doesn't eat gameplay space -->
      <div class="card-poster overflow-hidden" data-aos="fade-up">
        <button
          type="button"
          @click="toggleStats"
          class="w-full flex items-center justify-between p-4 text-paper/70 hover:text-paper transition-colors"
        >
          <span class="flex items-center gap-2.5">
            <Icon icon="mdi:chart-box" class="w-5 h-5 text-hot" />
            <span class="eyebrow before:!hidden">Game stats</span>
          </span>
          <Icon icon="mdi:chevron-down" class="w-5 h-5 transition-transform duration-200" :class="{ 'rotate-180': statsExpanded }" />
        </button>
        <div ref="statsBodyRef" class="overflow-hidden" style="height: 0">
          <div class="grid grid-cols-2 gap-3 px-4 pb-4">
            <div class="rounded-2xl bg-white/[0.04] border border-white/10 p-4 text-center">
              <span class="w-10 h-10 rounded-xl bg-hot/15 grid place-items-center mx-auto mb-2">
                <Icon icon="mdi:star-circle" class="w-5 h-5 text-hot" />
              </span>
              <p class="text-3xl font-display font-extrabold text-paper tabular-nums">{{ questionCount }}</p>
              <p class="text-paper/50 text-[11px] font-semibold uppercase tracking-[0.14em] mt-1">Questions asked</p>
            </div>

            <div class="rounded-2xl bg-white/[0.04] border border-white/10 p-4 text-center">
              <span class="w-10 h-10 rounded-xl bg-volt/15 grid place-items-center mx-auto mb-2">
                <Icon icon="mdi:glass-cocktail" class="w-5 h-5 text-volt" />
              </span>
              <p class="text-3xl font-display font-extrabold text-paper tabular-nums">{{ penaltyCount }}</p>
              <p class="text-paper/50 text-[11px] font-semibold uppercase tracking-[0.14em] mt-1">Penalties given</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue';
import { Icon } from '@iconify/vue';
import { push } from 'notivue';
import gsap from 'gsap';
import { useAnalytics } from '~/composables/useAnalytics';
import { useGameStore } from '~/stores/game';
// Questions are now loaded from database via API
import { useMostLikelyToTracker } from '~/composables/useQuestionTracker';
import { useMultiplayer } from '~/composables/useMultiplayer';
import { staggerReveal, punchScale, shake } from '~/composables/useGameAnimations';

// Multiplayer room state lives in a process-wide singleton (see useMultiplayer.ts),
// not per-request — rendering it during SSR could leak one user's live room into
// another user's server-rendered HTML, so this page is client-only.
definePageMeta({ ssr: false });

const gameStore = useGameStore();
const currentPlayer = computed(() => gameStore.currentPlayer);

// Multiplayer integration
const route = useRoute();
const isMultiplayer = computed(() => route.query.multiplayer === 'true');
const multiplayer = useMultiplayer();
const { roomState, votes, isHost, myPlayer, submitVote, showResults, nextRound, connect } = multiplayer;

const question = ref<{ text: string } | null>(null);

// Initialize question tracker
let questionTracker: any = null;
const showPenalty = ref(false);
const penaltyMessage = ref('');
const statsExpanded = ref(false);

// Game statistics
const roundCount = ref(0);
const questionCount = ref(0);
const penaltyCount = ref(0);

// Multiplayer state
const hasVoted = ref(false);
const selectedPlayer = ref<string | null>(null);

// Initialize analytics
const { trackPageView, updateActivity } = useAnalytics();

// Animation refs
const headerRowRef = ref(null);
const titleBlockRef = ref(null);
const questionCardRef = ref(null);
const questionTextRef = ref(null);
const penaltyBlockRef = ref(null);
const statsBodyRef = ref<HTMLElement | null>(null);

// Collapsed by default so the stats grid doesn't permanently eat gameplay
// space — animate the height open/closed rather than a plain v-if (same
// disclosure pattern as the Game Log accordion in truth-or-dare.vue /
// do-or-drink.vue).
const toggleStats = () => {
  statsExpanded.value = !statsExpanded.value;
  nextTick(() => {
    if (!statsBodyRef.value) return;
    if (statsExpanded.value) {
      const targetHeight = statsBodyRef.value.scrollHeight;
      gsap.fromTo(
        statsBodyRef.value,
        { height: 0 },
        { height: targetHeight, duration: 0.35, ease: 'power2.out', onComplete: () => { gsap.set(statsBodyRef.value, { height: 'auto' }); } }
      );
    } else {
      gsap.fromTo(
        statsBodyRef.value,
        { height: statsBodyRef.value.scrollHeight },
        { height: 0, duration: 0.28, ease: 'power2.in' }
      );
    }
  });
};

// Reveal beat: whenever the displayed question changes, settle the text in
// with a quick fade/rise instead of an instant swap — mirrors how
// truth-or-dare.vue reveals `questionTextRef` after a draw.
watch(question, (_val, oldVal) => {
  // Skip the very first population: questionCardRef (this element's parent) is
  // already fading in via staggerReveal() on mount, and animating both at once
  // compounds their opacity multiplicatively, leaving the card nearly invisible
  // for far longer than either animation's own duration.
  if (!oldVal) return;
  nextTick(() => {
    if (!questionTextRef.value) return;
    gsap.fromTo(questionTextRef.value, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' });
  });
});

// Shared across every call site that pulls a question from the tracker: once the
// whole pool has been shown, the tracker resets and picks a repeat — tell the
// player that's happening instead of silently repeating a question.
const notifyIfRepeat = (result: { isRepeat: boolean } | null | undefined) => {
  if (result?.isRepeat) {
    push.info({ title: 'Fresh round!', message: "You've seen every question — shuffling for a new round.", duration: 4000 });
  }
};

// Available players (excluding self)
const availablePlayers = computed(() => {
  if (!isMultiplayer.value || !myPlayer.value) return []
  return roomState.value.players.filter(p => p.socketId !== myPlayer.value?.socketId)
})

// Vote distribution
const voteDistribution = computed(() => {
  const distribution: Record<string, any[]> = {}
  votes.value.forEach(vote => {
    const targetPlayerId = vote.vote
    if (!distribution[targetPlayerId]) {
      distribution[targetPlayerId] = []
    }
    distribution[targetPlayerId].push(vote)
  })
  return distribution
})

// Total votes
const totalVotes = computed(() => {
  return votes.value.length
})

// Winner (player with most votes)
const winnerId = computed(() => {
  if (totalVotes.value === 0) return null
  let maxVotes = 0
  let winner: string | null = null
  Object.entries(voteDistribution.value).forEach(([playerId, playerVotes]) => {
    if (playerVotes.length > maxVotes) {
      maxVotes = playerVotes.length
      winner = playerId
    }
  })
  return winner
})

// Helper functions
const getPlayerName = (socketId: string) => {
  return roomState.value.players.find(p => p.socketId === socketId)?.nickname || 'Unknown'
}

const getVoterNames = (playerId: string) => {
  return voteDistribution.value[playerId]?.map(v => v.nickname).filter(Boolean) || []
}

const fetchAnother = () => {
  showPenalty.value = false;

  // Track user activity
  updateActivity();

  if (!questionTracker) {
    question.value = { text: 'Questions are loading... Please wait.' };
    return;
  }

  const result = questionTracker.getNextQuestion();
  notifyIfRepeat(result);

  // Log usage stats for debugging
  const stats = questionTracker.getUsageStats.value;
  console.log(`Most Likely To - Used: ${stats.usedCount}/${stats.totalQuestions} (${stats.usagePercentage}%)`);

  question.value = { text: result.question };
  roundCount.value++;
  questionCount.value++;
};

// Multiplayer vote for player
const handleVoteForPlayer = (playerId: string) => {
  if (hasVoted.value || !isMultiplayer.value) return;

  selectedPlayer.value = playerId
  submitVote(playerId)
  hasVoted.value = true
  updateActivity()
}

// Handle next round (host only)
const handleNextRound = () => {
  if (!isHost.value || !isMultiplayer.value) return;

  const result = questionTracker?.getNextQuestion();
  if (result) {
    notifyIfRepeat(result);
    nextRound({ prompt: { text: result.question } });
    hasVoted.value = false;
    selectedPlayer.value = null;
    question.value = { text: result.question };
    questionCount.value++;
    roundCount.value++;
  }
};

// Thin click wrappers that add the shared tactile "punch" feedback around the
// existing, untouched game logic — same pattern as truth-or-dare.vue's
// handleDraw/handleCompleteChallenge/handleResetCard.
const handleFetchAnotherClick = (evt?: Event) => {
  punchScale((evt?.currentTarget as Element) ?? null);
  fetchAnother();
};

const handleApplyPenaltyClick = (evt?: Event) => {
  punchScale((evt?.currentTarget as Element) ?? null);
  applyPenalty();
  nextTick(() => shake(penaltyBlockRef.value));
};

const handleVoteForPlayerClick = (playerId: string, evt?: Event) => {
  punchScale((evt?.currentTarget as Element) ?? null);
  handleVoteForPlayer(playerId);
};

const handleNextRoundClick = (evt?: Event) => {
  punchScale((evt?.currentTarget as Element) ?? null);
  handleNextRound();
};

// Watch for game state updates in multiplayer
watch(() => roomState.value.gamePhase, (newPhase) => {
  if (newPhase === 'playing') {
    hasVoted.value = false;
    selectedPlayer.value = null;

    // If host, fetch next question
    if (isHost.value && questionTracker) {
      const result = questionTracker.getNextQuestion();
      notifyIfRepeat(result);
      question.value = { text: result.question };
      questionCount.value++;
      roundCount.value++;
    } else if (roomState.value.currentPrompt) {
      question.value = roomState.value.currentPrompt;
    }
  }
});

// Watch for vote updates
watch(() => votes.value, (newVotes) => {
  // Check if all players have voted (host can show results)
  if (isHost.value && newVotes.length >= roomState.value.players.length) {
    // Auto-show results after a short delay
    setTimeout(() => {
      if (roomState.value.gamePhase === 'playing') {
        showResults();
      }
    }, 2000);
  }
});

const applyPenalty = () => {
  const penalties = [
    'Take 2 sips as penalty!',
    'Take a shot as penalty!',
    'Drink for 3 seconds straight!',
    'Take a large gulp as penalty!',
    'Finish your current drink!',
    'Down that drink!',
    'Take 3 big sips!',
    'Chug for 5 seconds!'
  ];
  penaltyMessage.value = penalties[Math.floor(Math.random() * penalties.length)];
  showPenalty.value = true;
  penaltyCount.value++;

  // Track activity
  updateActivity();

  // Auto-hide penalty message after 5 seconds
  setTimeout(() => {
    showPenalty.value = false;
  }, 5000);
};

// Load questions from database
async function loadQuestions() {
  try {
    console.log('🔄 Loading Most Likely To questions from database...')
    const response = await $fetch('/api/questions/group-game?gameType=MOST_LIKELY_TO&limit=1000')
      .catch(error => {
        console.error('❌ API call failed:', error)
        throw new Error(`Failed to fetch questions: ${error.message || 'Unknown error'}`)
      })

    console.log('Most Likely To API response:', response)

    if (!response || !response.questions) {
      console.error('❌ Invalid API response structure:', response)
      throw new Error('Invalid API response structure')
    }

    const questions = response.questions || []

    if (!Array.isArray(questions)) {
      throw new Error('Questions is not an array')
    }

    if (questions.length === 0) {
      throw new Error('No questions returned from API')
    }

    console.log(`✅ Successfully received ${questions.length} questions from API`)

    // Create tracker with loaded questions
    questionTracker = useMostLikelyToTracker(questions.map(q => q.text || q))
    questionTracker.initializeTracker();

    console.log(`✅ Loaded ${questions.length} Most Likely To questions`)
  } catch (error: any) {
    console.error('❌ Error loading Most Likely To questions:', error)
    console.error('Error details:', error.message, error.stack)
    // Don't use fallback - throw error so user knows
    throw error
  }
}

// Play tracking: counts each card shown and logs how long the game lasted.
// In online rooms only the host counts plays, or every phone would count the same card.
const { cardShown } = useCardTracking({
  game: 'most-likely-to',
  countPlays: () => !isMultiplayer.value || !!isHost.value,
  players: () => (isMultiplayer.value ? roomState.value?.players?.length ?? 0 : gameStore.players.length),
  mode: isMultiplayer.value ? 'online' : 'local',
});
watch(() => question.value?.text, (t) => t && cardShown(t));

onMounted(async () => {
  if (typeof window !== "undefined") {
    // Track page view
    trackPageView('most-likely-to');

    // Initialize multiplayer if in multiplayer mode
    if (isMultiplayer.value) {
      connect();

      // Check if we have room info
      const roomInfo = localStorage.getItem('multiplayer_room');
      if (roomInfo) {
        try {
          const info = JSON.parse(roomInfo);
          console.log('Multiplayer room info:', info);
        } catch (e) {
          console.error('Failed to parse room info:', e);
        }
      }
    }

    // Load game state
    gameStore.loadFromLocalStorage();

    await nextTick();
    staggerReveal([headerRowRef.value, titleBlockRef.value, questionCardRef.value]);

    // Load questions from database
    try {
      await loadQuestions()

      // In multiplayer, wait for host to start game
      if (isMultiplayer.value) {
        if (isHost.value && roomState.value.gamePhase === 'playing') {
          const result = questionTracker.getNextQuestion();
          notifyIfRepeat(result);
          question.value = { text: result.question };
          questionCount.value++;
          roundCount.value++;
        } else if (roomState.value.currentPrompt) {
          question.value = roomState.value.currentPrompt;
        }
      } else {
        fetchAnother();
      }
    } catch (error) {
      console.error('Failed to load questions:', error)
      question.value = { text: 'Error loading questions. Please refresh the page or contact support.' }
    }
  }
});
</script>

<style scoped>
/* Vote chips get punchScale()d by GSAP (transform), so hover lifts via the
   independent `translate` property instead of a transform transition. */
.vote-chip {
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
  transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.3s ease, translate 0.3s var(--ease-spring);
}
.vote-chip:not(:disabled):hover {
  translate: 0 -2px;
}
.vote-chip.is-selected {
  box-shadow: var(--glow-hot);
}

/* Bounce in animation (penalty reveal) */
.bounce-in-enter-active {
  animation: bounce-in 0.5s cubic-bezier(0.68, -0.55, 0.27, 1.55);
}

.bounce-in-leave-active {
  animation: bounce-out 0.3s ease-in;
}

@keyframes bounce-in {
  0% {
    transform: scale(0) translateY(-50px);
    opacity: 0;
  }
  50% {
    transform: scale(1.1) translateY(0);
  }
  100% {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
}

@keyframes bounce-out {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  100% {
    transform: scale(0.8);
    opacity: 0;
  }
}
</style>
