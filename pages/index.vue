<template>
  <div ref="rootRef" class="home min-h-screen bg-nightlife text-paper relative overflow-x-hidden">
    <BackgroundIcons />

    <!-- ============================== NAV ============================== -->
    <header class="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 flex items-center justify-between">
      <NuxtLink to="/" class="nav-logo intro-fade" aria-label="Montoya Games home">
        <img src="/logo-light.png" alt="Montoya Games" width="813" height="192" class="h-9 sm:h-11 w-auto" />
      </NuxtLink>
      <div class="flex items-center gap-2 intro-fade">
        <button v-if="showInstallButton" type="button" class="nav-chip !min-h-[38px] !py-1.5 !text-xs" @click="handleInstallClick">
          <Icon icon="mdi:cellphone-arrow-down" class="w-4 h-4" />
          Install app
        </button>
        <NuxtLink to="/lobby" class="nav-chip !min-h-[38px] !py-1.5 !text-xs">
          <span class="live-dot" />
          Join a room
        </NuxtLink>
      </div>
    </header>

    <!-- ============================== HERO ============================== -->
    <section ref="heroRef" class="hero relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 lg:pt-16 pb-14 lg:pb-24">
      <div class="grid lg:grid-cols-[1.3fr_1fr] gap-12 lg:gap-4 items-center">
        <!-- Copy -->
        <div class="text-center lg:text-left relative z-10">


          <h1 class="hero-title font-display" aria-label="Bad decisions. Dangerous memories.">
            <span class="hero-line" aria-hidden="true"><span class="hero-word">Bad</span> <span class="hero-word">decisions.</span></span>
            <span class="hero-line" aria-hidden="true"><span class="hero-word">Dangerous</span></span>
            <span class="hero-line" aria-hidden="true"><span class="hero-word hero-accent">memories.</span></span>
          </h1>

          <p class="intro-fade hero-sub">
            Truth or dare, drinking games and bluffing games for your phone.
            Pass one phone around the circle — or put everyone in the same room online.
          </p>

          <div class="intro-fade mt-8 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
            <span v-magnetic="0.18" class="block sm:inline-block">
              <NuxtLink to="/setup" class="btn btn-primary is-brand hero-cta" @click="punchScale($event.currentTarget)">
                <Icon icon="mdi:cards-playing" class="w-5 h-5" />
                Start playing
                <span class="hero-cta-tag">1 phone</span>
              </NuxtLink>
            </span>
            <span v-magnetic="0.18" class="block sm:inline-block">
              <NuxtLink to="/lobby" class="btn btn-secondary hero-cta" @click="punchScale($event.currentTarget)">
                <span class="live-dot" />
                Play online
                <Icon icon="mdi:arrow-right" class="w-4 h-4 opacity-60" />
              </NuxtLink>
            </span>
          </div>

          <ul class="intro-fade mt-7 flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-xs sm:text-sm text-paper/55">
            <li v-for="fact in heroFacts" :key="fact.text" class="inline-flex items-center gap-1.5">
              <Icon :icon="fact.icon" class="w-4 h-4" :class="fact.tone" />
              {{ fact.text }}
            </li>
          </ul>
        </div>

        <!-- The table: a live hand of real prompt cards + a real die -->
        <div
          ref="stageRef"
          class="stage"
          aria-hidden="true"
          @pointerenter="cyclePaused = true"
          @pointerleave="cyclePaused = false"
        >
          <div class="stage-glow" />
          <div class="stage-hand">
            <div
              v-for="(card, i) in handCards"
              :key="i"
              class="hand-card"
              :class="card.tone"
            >
              <div class="hand-card-top">
                <span class="hand-card-game">
                  <Icon :icon="card.icon" class="w-3.5 h-3.5" />
                  {{ card.game }}
                </span>
                <span class="hand-card-heat">{{ card.heat }}</span>
              </div>
              <p class="hand-card-text font-display">{{ card.text }}</p>
              <div class="hand-card-foot">
                <span class="font-brand font-extrabold">M</span>
                <span>Montoya</span>
              </div>
            </div>
          </div>

          <div class="stage-die">
            <RollingDie
              ref="heroDieRef"
              :faces="DIE_FACES"
              label="Action"
              tone="volt"
              size="clamp(64px, 15vw, 84px)"
              from="left"
              :sound="false"
              :detail="5"
              @tap="rollHeroDie"
            />
          </div>

          <span class="stage-chip stage-chip-a"><Icon icon="mdi:fire" class="w-4 h-4 text-hot" /> Spicy mode</span>
          <span class="stage-chip stage-chip-b"><Icon icon="mdi:glass-cocktail" class="w-4 h-4 text-volt" /> +2 sips</span>
        </div>
      </div>

      <div ref="bigMarkRef" class="hero-bigmark font-brand" aria-hidden="true">MONTOYA</div>
    </section>
    <!-- ============================== MARQUEE ============================== -->
    <section class="relative z-10 py-6 sm:py-10 select-none" aria-hidden="true">
      <div class="marquee-band -rotate-2">
        <div ref="marqueeARef" class="marquee-track">
          <template v-for="n in 2" :key="n">
            <span v-for="g in games" :key="g.value + n" class="marquee-item">
              {{ g.name }} <span class="marquee-star">✦</span>
            </span>
          </template>
        </div>
      </div>
      <div class="marquee-band marquee-band-alt rotate-1 -mt-2">
        <div ref="marqueeBRef" class="marquee-track">
          <template v-for="n in 2" :key="n">
            <span v-for="w in vibeWords" :key="w + n" class="marquee-item marquee-item-outline">
              {{ w }} <span class="marquee-star">♥</span>
            </span>
          </template>
        </div>
      </div>
    </section>

    <!-- ============================== GAMES ============================== -->
    <section class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div class="text-center mb-10 sm:mb-14">
        <p class="eyebrow justify-center mb-3" data-aos="fade-up">The deck</p>
        <h2 class="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold" data-aos="fade-up" data-aos-delay="80">
          Pick your <span class="text-gradient">poison</span>
        </h2>
        <p class="mt-4 text-paper/55 max-w-lg mx-auto" data-aos="fade-up" data-aos-delay="160">
          {{ games.length }} games, from family-friendly bluffing to the kind you don't tell your mother about.
        </p>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
        <div
          v-for="(game, i) in games"
          :key="game.value"
          data-aos="fade-up"
          :data-aos-delay="(i % 3) * 90"
          :class="{ 'col-span-2 lg:col-span-1': i === 0 }"
        >
        <NuxtLink
          v-tilt="8"
          :to="`/setup?game=${game.value}`"
          class="game-tile group h-full"
          :class="game.family ? 'is-volt' : 'is-hot'"
          @click="trackGameClick(game)"
        >
          <span class="game-tile-glow" aria-hidden="true" />
          <span class="game-tile-num font-display" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="game-tile-icon" :class="game.family ? 'bg-volt text-ink' : 'bg-hot text-white'">
            <Icon :icon="game.icon" class="w-6 h-6 sm:w-7 sm:h-7" />
          </span>
          <span class="game-tile-sample" :class="{ 'is-featured': i === 0 }">
            {{ game.sample }}
          </span>
          <span class="mt-auto block">
            <span class="flex flex-wrap gap-1.5 mb-2.5">
              <span class="tile-chip" :class="game.family ? 'text-volt border-volt/30' : 'text-hot border-hot/30'">
                {{ game.family ? 'Family' : '18+' }}
              </span>
              <span v-if="game.online" class="tile-chip text-aqua border-aqua/30">Online</span>
            </span>
            <span class="block font-display text-lg sm:text-2xl font-extrabold leading-tight text-paper">{{ game.name }}</span>
            <span class="block mt-1 text-xs sm:text-sm text-paper/55 leading-snug">{{ game.tag }}</span>
          </span>
          <span class="game-tile-go" aria-hidden="true">
            <Icon icon="mdi:arrow-top-right" class="w-4 h-4" />
          </span>
        </NuxtLink>
        </div>
      </div>
    </section>

    <!-- ============================== HOW IT WORKS ============================== -->
    <section class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div class="grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16 items-center">
        <div data-aos="fade-right">
          <p class="eyebrow mb-3">How it works</p>
          <h2 class="font-display text-4xl sm:text-5xl font-extrabold leading-[1.02]">
            Thirty seconds<br />from <span class="text-gradient">sober</span><br />to chaos.
          </h2>
          <p class="mt-5 text-paper/55 max-w-sm">No accounts, no downloads, no rulebook. Just names, a game and the nerve to go first.</p>
        </div>
        <ol class="grid gap-3 sm:gap-4">
          <li
            v-for="(step, i) in steps"
            :key="step.title"
            class="card-poster step-row p-5 sm:p-6 flex items-center gap-5"
            data-aos="fade-left"
            :data-aos-delay="i * 120"
          >
            <span class="step-num font-display">{{ i + 1 }}</span>
            <span class="flex-1">
              <span class="block font-display text-lg sm:text-xl font-bold">{{ step.title }}</span>
              <span class="block text-sm text-paper/55 mt-0.5">{{ step.copy }}</span>
            </span>
            <Icon :icon="step.icon" class="w-7 h-7 text-paper/25 flex-shrink-0" />
          </li>
        </ol>
      </div>
    </section>

    <!-- ============================== DRAW A CARD ============================== -->
    <section class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div class="demo-panel grid md:grid-cols-[1.1fr_1fr] gap-10 md:gap-12 items-center p-6 sm:p-10 lg:p-14">
        <div data-aos="fade-up">
          <p class="eyebrow mb-3">Try a card</p>
          <h2 class="font-display text-4xl sm:text-5xl font-extrabold leading-[1.02]">
            Go on.<br /><span class="text-gradient">Draw one.</span>
          </h2>
          <p class="mt-5 text-paper/60 max-w-md">
            A taste of what's in the deck. Hundreds more where these came from, across every game.
          </p>

          <div class="mt-7 inline-flex p-1 rounded-full bg-white/5 border border-white/10" role="radiogroup" aria-label="Heat level">
            <button
              v-for="h in heatLevels"
              :key="h.value"
              type="button"
              role="radio"
              :aria-checked="heat === h.value"
              class="heat-btn"
              :class="{ 'is-on': heat === h.value, 'is-spicy': h.value === 'spicy' }"
              @click="setHeat(h.value)"
            >
              <Icon :icon="h.icon" class="w-4 h-4" />
              {{ h.label }}
            </button>
          </div>

          <div class="mt-6 hidden md:flex gap-3">
            <button type="button" class="btn btn-primary !w-auto" :disabled="drawing" @click="drawCard()">
              <Icon icon="mdi:cards-playing-outline" class="w-5 h-5" />
              {{ drawn ? 'Draw another' : 'Draw a card' }}
            </button>
            <NuxtLink to="/setup" class="btn btn-secondary !w-auto">Play the full deck</NuxtLink>
          </div>
        </div>

        <div class="flex flex-col items-center" data-aos="zoom-in" data-aos-delay="120">
          <button
            ref="demoCardRef"
            type="button"
            class="demo-card"
            :class="[drawn ? 'is-face' : 'is-back', heat === 'spicy' ? 'is-spicy' : 'is-mild']"
            :aria-label="drawn ? `${currentPrompt.game}: ${currentPrompt.text}. Tap to draw another card.` : 'Tap to draw a card'"
            @click="drawCard()"
          >
            <template v-if="drawn">
              <span class="demo-card-top">
                <span class="demo-card-game">
                  <Icon :icon="currentPrompt.icon" class="w-4 h-4" />
                  {{ currentPrompt.game }}
                </span>
                <span class="demo-card-heat">{{ heat === 'spicy' ? '18+' : 'Mild' }}</span>
              </span>
              <span class="demo-card-text font-display">{{ currentPrompt.text }}</span>
              <span class="demo-card-foot">Tap to draw again</span>
            </template>
            <template v-else>
              <span class="playing-card-pattern" />
              <span class="demo-card-back-mark font-brand">M</span>
              <span class="demo-card-foot !text-white/80">Tap to draw</span>
            </template>
          </button>
          <div class="mt-6 flex md:hidden gap-3 w-full max-w-xs">
            <NuxtLink to="/setup" class="btn btn-secondary">Play the full deck</NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- ============================== FINAL CTA ============================== -->
    <section class="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-14 sm:pt-24 pb-10 text-center">
      <h2 class="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold leading-[0.98]" data-aos="blur-up">
        Tonight's about to get
        <span class="text-gradient">interesting.</span>
      </h2>
      <div class="mt-9 flex flex-col sm:flex-row gap-3 justify-center max-w-md sm:max-w-lg mx-auto" data-aos="fade-up" data-aos-delay="150">
        <span v-magnetic="0.15" class="block sm:flex-1">
          <NuxtLink to="/setup" class="btn btn-primary">
            <Icon icon="mdi:cards-playing" class="w-5 h-5" />
            Start a game
          </NuxtLink>
        </span>
        <span v-magnetic="0.15" class="block sm:flex-1">
          <NuxtLink to="/lobby" class="btn btn-secondary">
            <Icon icon="mdi:account-group" class="w-5 h-5" />
            Play online
          </NuxtLink>
        </span>
      </div>
    </section>

    <footer class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-10 pt-8 safe-bottom">
      <div class="h-px bg-gradient-to-r from-transparent via-white/15 to-transparent mb-8" />
      <div class="flex flex-col md:flex-row md:items-start justify-between gap-6 text-center md:text-left">
        <div class="md:max-w-xs">
          <img src="/logo-light.png" alt="Montoya Games" width="813" height="192" class="h-10 w-auto mx-auto md:mx-0" loading="lazy" />
          <p class="mt-2 text-sm text-paper/45">Party games for one phone or everyone's. No sign-up, no rulebook.</p>
        </div>
        <nav class="flex flex-wrap justify-center md:justify-end gap-2" aria-label="Footer">
          <NuxtLink to="/setup" class="nav-chip !min-h-[38px] !py-1.5 !text-xs">Start a game</NuxtLink>
          <NuxtLink to="/lobby" class="nav-chip !min-h-[38px] !py-1.5 !text-xs">Join a room</NuxtLink>
          <button v-if="showInstallButton" type="button" class="nav-chip !min-h-[38px] !py-1.5 !text-xs" @click="handleInstallClick">
            <Icon icon="mdi:cellphone-arrow-down" class="w-4 h-4" />
            Install app
          </button>
        </nav>
      </div>
      <div class="mt-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-paper/35 text-center">
        <span>© {{ year }} Montoya</span>
        <span class="inline-flex items-center gap-1.5">
          <span class="font-display font-bold text-hot border border-hot/40 rounded-full px-1.5 py-px text-[10px]">18+</span>
          Adult games are 18+. Play responsibly, drink responsibly, consent always.
        </span>
      </div>
    </footer>

    <!-- iOS install instructions (no programmatic install prompt exists on iOS Safari) -->
    <BottomSheet v-model="showIosInstructions">
      <div class="text-center">
        <Icon icon="mdi:cellphone-arrow-down" class="w-10 h-10 mx-auto mb-3 text-hot" />
        <h3 class="font-display text-2xl font-extrabold mb-2 text-paper">Install Montoya</h3>
        <p class="text-sm text-paper/70">
          Tap the <Icon icon="mdi:export-variant" class="inline w-4 h-4 -mt-1" /> <strong class="text-paper">Share</strong> icon in Safari's toolbar, then choose
          <strong class="text-paper">"Add to Home Screen."</strong>
        </p>
        <button @click="showIosInstructions = false" class="btn btn-primary mt-6">
          Got it
        </button>
      </div>
    </BottomSheet>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from "vue";
import { Icon } from "@iconify/vue";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { useAnalytics } from "~/composables/useAnalytics";
import { useGameStore } from "~/stores/game";
import { punchScale } from "~/composables/useGameAnimations";
import { ACTIONS } from "~/utils/diceOfDesire";

const { trackPageView, trackGameSelection } = useAnalytics();
const gameStore = useGameStore();

const rootRef = ref(null);
const heroRef = ref(null);
const stageRef = ref(null);
const bigMarkRef = ref(null);
const heroDieRef = ref(null);
const marqueeARef = ref(null);
const marqueeBRef = ref(null);
const demoCardRef = ref(null);

// Same games (and icons) as setup.vue's picker. `online` = also available
// in multiplayer rooms (lobby.vue's list).
const games = [
  { value: "truth-or-dare", name: "Truth or Dare", tag: "Spill a secret or take the dare.", icon: "mdi:cards-heart", family: false, online: true, sample: "Truth: who here have you secretly had a crush on?" },
  { value: "do-or-drink", name: "Do or Drink", tag: "Do the challenge — or take the sip.", icon: "mdi:glass-cocktail", family: false, online: true, sample: "Let the group read your last three texts — or take two sips." },
  { value: "dice-of-desire", name: "Dice of Desire", tag: "Roll it, read it, do it.", icon: "mdi:dice-6", family: false, online: true, sample: "Two dice. One action, one target. No re-rolls." },
  { value: "never-have-i-ever", name: "Never Have I Ever", tag: "Confessions, one finger at a time.", icon: "mdi:hand-back-right", family: false, online: true, sample: "Never have I ever faked being sick to skip plans." },
  { value: "most-likely-to", name: "Most Likely To", tag: "Point fingers. Vote. No take-backs.", icon: "mdi:account-group-outline", family: false, online: true, sample: "Most likely to cry at a wedding they weren't invited to." },
  { value: "would-you-rather", name: "Would You Rather", tag: "Two bad options. Defend yours.", icon: "mdi:help-circle", family: false, online: true, sample: "Would you rather know when you'll die, or how?" },
  { value: "imposter", name: "Imposter", tag: "Someone's faking it. Find them.", icon: "mdi:account-question", family: true, online: false, sample: "Everyone gets the secret word… except one of you." },
  { value: "mr-white", name: "Mr. White", tag: "Blend in without knowing the word.", icon: "mdi:incognito", family: true, online: false, sample: "You don't know the word. Describe it anyway." },
  { value: "charades", name: "Charades", tag: "No words. Just questionable acting.", icon: "mdi:human-handsup", family: true, online: false, sample: "Act out “a cat on its first day at work.” Go." },
];

const vibeWords = ["No rules", "Spicy mode", "Couples mode", "Bad decisions", "Group chaos", "Zero chill", "Main character energy"];

const steps = [
  { title: "Add the crew", copy: "Type everyone's name. Pair up couples if you dare.", icon: "mdi:account-multiple-plus" },
  { title: "Pick a game", copy: "Nine of them. Keep it friendly or turn up the heat.", icon: "mdi:cards-playing-outline" },
  { title: "Pass the phone", copy: "The app deals, times and keeps score. You just play.", icon: "mdi:cellphone-arrow-down" },
];

const config = useRuntimeConfig();
const year = new Date().getFullYear();

const heroFacts = [
  { icon: "mdi:cards-outline", text: `${games.length} games`, tone: "text-hot" },
  { icon: "mdi:account-off-outline", text: "No sign-up", tone: "text-aqua" },
  { icon: "mdi:cellphone", text: "Pass & play is free", tone: "text-volt" },
  {
    icon: "mdi:earth",
    text: `Online rooms from KES ${config.public.multiplayerPassAmount}/${config.public.multiplayerPassHours}h`,
    tone: "text-iris",
  },
];

// ---------------------------------------------------------------- draw-a-card demo
const heatLevels = [
  { value: "mild", label: "Mild", icon: "mdi:emoticon-wink-outline" },
  { value: "spicy", label: "Spicy", icon: "mdi:fire" },
];
const samplePrompts = {
  mild: [
    { game: "Truth or Dare", icon: "mdi:cards-heart", text: "What's the most embarrassing song on your playlist?" },
    { game: "Do or Drink", icon: "mdi:glass-cocktail", text: "Show everyone the last photo in your camera roll — or take a sip." },
    { game: "Most Likely To", icon: "mdi:account-group-outline", text: "Who's most likely to survive a zombie apocalypse?" },
    { game: "Never Have I Ever", icon: "mdi:hand-back-right", text: "Never have I ever sent a text to the wrong person." },
    { game: "Would You Rather", icon: "mdi:help-circle", text: "Would you rather lose your phone or your wallet for a week?" },
    { game: "Truth or Dare", icon: "mdi:cards-heart", text: "Dare: do your best impression of someone in this room." },
  ],
  spicy: [
    { game: "Truth or Dare", icon: "mdi:cards-heart", text: "Who in this room would you most want to be stuck in a lift with?" },
    { game: "Do or Drink", icon: "mdi:glass-cocktail", text: "Read your last DM out loud — or finish your drink." },
    { game: "Never Have I Ever", icon: "mdi:hand-back-right", text: "Never have I ever kissed someone in this room." },
    { game: "Most Likely To", icon: "mdi:account-group-outline", text: "Who's most likely to text their ex tonight?" },
    { game: "Would You Rather", icon: "mdi:help-circle", text: "Would you rather your parents see your search history or your DMs?" },
    { game: "Truth or Dare", icon: "mdi:cards-heart", text: "Truth: what's the boldest thing you've done on a first date?" },
  ],
};
const heat = ref("mild");
const drawn = ref(false);
const drawing = ref(false);
const promptIndex = ref(0);
const currentPrompt = computed(() => samplePrompts[heat.value][promptIndex.value]);

// ---------------------------------------------------------------- hero table
// A live hand of three real prompt cards. Every few seconds the front card is
// flicked to the back of the hand (the same "back to the bottom of the deck"
// idea as the games), and picks up the next prompt while it's hidden.
const DIE_FACES = ACTIONS;
// Alternate mild / spicy so the hand never shows two of the same heat in a row.
const heroPool = samplePrompts.mild.flatMap((p, i) => [
  { ...p, heat: "Mild" },
  ...(samplePrompts.spicy[i] ? [{ ...samplePrompts.spicy[i], heat: "Spicy" }] : []),
]);
const toneFor = (p) => (p.heat === "Spicy" ? "is-hot" : "is-volt");
let poolCursor = 3;
const handCards = ref(heroPool.slice(0, 3).map((p) => ({ ...p, tone: toneFor(p) })));
const cyclePaused = ref(false);

function nextIndex() {
  const n = samplePrompts[heat.value].length;
  let i = Math.floor(Math.random() * n);
  if (i === promptIndex.value) i = (i + 1) % n; // never repeat the same card
  return i;
}

// `nextHeat` switches the deck while the card is edge-on, so the old face
// never shows a prompt from the other heat level.
async function drawCard(nextHeat) {
  if (drawing.value) return;
  const card = demoCardRef.value;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!card || reduce) {
    if (typeof nextHeat === "string") heat.value = nextHeat;
    promptIndex.value = nextIndex();
    drawn.value = true;
    return;
  }
  drawing.value = true;
  // Flip edge-on, swap the face while it's invisible, flip back.
  await gsap.to(card, { rotateY: 90, scale: 0.96, duration: 0.22, ease: "power2.in" });
  if (typeof nextHeat === "string") heat.value = nextHeat;
  promptIndex.value = nextIndex();
  drawn.value = true;
  await nextTick();
  await gsap.fromTo(card, { rotateY: -90 }, { rotateY: 0, scale: 1, duration: 0.45, ease: "back.out(1.6)" });
  drawing.value = false;
}

function setHeat(value) {
  if (heat.value === value || drawing.value) return;
  if (drawn.value) drawCard(value);
  else heat.value = value;
}

useSeoMeta({
  title: "Montoya — the after-dark party deck",
  description: `${games.length} party games for your phone: Truth or Dare, Do or Drink, Never Have I Ever and more. Pass one phone around or play together online. No sign-up.`,
  ogTitle: "Montoya — the after-dark party deck",
  ogDescription: "Where bad decisions make dangerous memories. Party games for one phone or everyone's.",
  ogImage: "/pwa-512x512.png",
  ogType: "website",
  twitterCard: "summary",
});

function trackGameClick(game) {
  trackGameSelection(game.name);
}

// --- PWA install button ---
// Chromium (desktop Chrome/Edge, Android) exposes a `beforeinstallprompt` event that
// @vite-pwa/nuxt's usePWA() wraps as `showInstallPrompt` / `install()`. iOS Safari has
// no such event or API at all — the only way to install there is manually via the
// Share sheet, so we detect iOS and show instructions instead of a broken button.
const pwa = import.meta.client ? usePWA() : undefined;
const isIOS = ref(false);
const isStandalone = ref(false);
const showIosInstructions = ref(false);

const showInstallButton = computed(() => {
  if (isStandalone.value || pwa?.isPWAInstalled) return false;
  return Boolean(pwa?.showInstallPrompt || isIOS.value);
});

async function handleInstallClick() {
  if (pwa?.showInstallPrompt) {
    await pwa.install();
    return;
  }
  if (isIOS.value) {
    showIosInstructions.value = true;
  }
}

// ---------------------------------------------------------------- motion
let ctx = null;
let onPointer = null;

// Resting positions in the hand: front, middle, back.
const SLOTS = [
  { x: 0, y: 0, rotation: -3, scale: 1, zIndex: 3 },
  { x: -36, y: -18, rotation: -13, scale: 0.95, zIndex: 2 },
  { x: 32, y: -30, rotation: 9, scale: 0.9, zIndex: 1 },
];
let handOrder = [0, 1, 2]; // DOM index of the card in each slot
let cycleCall = null;
let cycling = false;
let heroInView = true;

function handEls() {
  return stageRef.value ? Array.from(stageRef.value.querySelectorAll(".hand-card")) : [];
}

function placeHand() {
  const els = handEls();
  handOrder.forEach((domIndex, slot) => els[domIndex] && gsap.set(els[domIndex], { ...SLOTS[slot], opacity: 1 }));
}

function runIntro(reduceMotion) {
  const root = rootRef.value;
  const words = root.querySelectorAll(".hero-word");
  const fades = root.querySelectorAll(".intro-fade");
  const chips = root.querySelectorAll(".stage-chip");
  const cards = handEls();

  if (reduceMotion) {
    gsap.set([words, fades, chips], { opacity: 1, y: 0, yPercent: 0, rotateX: 0, scale: 1 });
    placeHand();
    return;
  }

  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.fromTo(
    words,
    { yPercent: 110, rotateX: -55, opacity: 0 },
    { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.1, stagger: 0.09 },
    0.1
  )
    .fromTo(fades, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 }, 0.45);

  // Deal the hand in from off-table, back card first.
  [...handOrder].reverse().forEach((domIndex, k) => {
    const slot = SLOTS[handOrder.indexOf(domIndex)];
    tl.fromTo(
      cards[domIndex],
      { x: 260, y: 180, rotation: 38, scale: 0.85, opacity: 0, zIndex: slot.zIndex },
      { ...slot, opacity: 1, duration: 1.05, ease: "power4.out" },
      0.35 + k * 0.13
    );
  });

  tl.fromTo(chips, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7, ease: "back.out(2.2)", stagger: 0.12 }, 1.15)
    .add(() => rollHeroDie(), 0.9)
    // Registered with the gsap context so the idle loops are reverted on unmount.
    .add(() => (ctx ? ctx.add(startIdle) : startIdle()), 1.6);
}

function rollHeroDie() {
  const die = heroDieRef.value;
  if (!die || die.isRolling?.()) return;
  die.roll(DIE_FACES[Math.floor(Math.random() * DIE_FACES.length)]);
}

/** Flick the front card to the back of the hand; the others move up. */
function cycleHand() {
  const els = handEls();
  if (cycling || els.length !== 3) return;
  cycling = true;
  const [front, mid, back] = handOrder;
  const frontEl = els[front];
  gsap
    .timeline({ onComplete: () => (cycling = false) })
    // Front card is flicked off to the side…
    .to(frontEl, { x: 230, y: -50, rotation: 26, scale: 0.92, duration: 0.42, ease: "power2.in" }, 0)
    // …picks up the next prompt while it's out of view, and slides in at the back.
    .add(() => {
      const next = heroPool[poolCursor++ % heroPool.length];
      handCards.value[front] = { ...next, tone: toneFor(next) };
      gsap.set(frontEl, { zIndex: SLOTS[2].zIndex });
    }, 0.42)
    .to(frontEl, { ...SLOTS[2], duration: 0.6, ease: "power3.out" }, 0.42)
    // The other two step forward.
    .add(() => {
      gsap.set(els[mid], { zIndex: SLOTS[0].zIndex });
      gsap.set(els[back], { zIndex: SLOTS[1].zIndex });
    }, 0.18)
    .to(els[mid], { ...SLOTS[0], zIndex: SLOTS[0].zIndex, duration: 0.6, ease: "power3.out" }, 0.18)
    .to(els[back], { ...SLOTS[1], zIndex: SLOTS[1].zIndex, duration: 0.6, ease: "power3.out" }, 0.26);
  handOrder = [mid, back, front];
}

function scheduleCycle() {
  cycleCall?.kill();
  cycleCall = gsap.delayedCall(4.2, () => {
    // Skip a beat (but keep the rhythm) while hovered, off-screen or hidden.
    if (!cyclePaused.value && heroInView && !document.hidden) cycleHand();
    scheduleCycle();
  });
}

function startIdle() {
  // Gentle float on the chips and the whole hand.
  rootRef.value.querySelectorAll(".stage-chip").forEach((chip, i) => {
    gsap.to(chip, { y: i ? 10 : -10, duration: 2.6 + i * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
  });
  const hand = stageRef.value?.querySelector(".stage-hand");
  if (hand) gsap.to(hand, { y: -8, rotation: 0.8, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });

  // Hand leans toward the pointer on desktop.
  if (window.matchMedia("(pointer: fine)").matches && hand) {
    const rx = gsap.quickTo(hand, "rotationY", { duration: 1, ease: "power3.out" });
    const ry = gsap.quickTo(hand, "rotationX", { duration: 1, ease: "power3.out" });
    gsap.set(hand, { transformPerspective: 1100 });
    onPointer = (e) => {
      rx((e.clientX / window.innerWidth - 0.5) * 14);
      ry((0.5 - e.clientY / window.innerHeight) * 10);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
  }

  scheduleCycle();
}
const speed = { value: 1 };
let speedDecay = null;

function startMarquees(reduceMotion) {
  if (reduceMotion) return;
  const loops = [
    gsap.to(marqueeARef.value, { xPercent: -50, duration: 38, ease: "none", repeat: -1 }),
    gsap.fromTo(marqueeBRef.value, { xPercent: -50 }, { xPercent: 0, duration: 44, ease: "none", repeat: -1 }),
  ];
  // Scroll velocity briefly speeds the bands up — the page "feels" the scroll.
  ScrollTrigger.create({
    trigger: rootRef.value,
    start: "top top",
    end: "bottom bottom",
    onUpdate(self) {
      // Kick the bands' speed up, then let ONE tween ease it back to normal
      // (creating new tweens on every scroll event was a measurable cost on phones).
      const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 250, 6);
      if (boost <= speed.value) return;
      speed.value = boost;
      speedDecay?.kill();
      speedDecay = gsap.to(speed, {
        value: 1,
        duration: 1.4,
        ease: "power2.out",
        onUpdate: () => loops.forEach((loop) => loop.timeScale(speed.value)),
      });
      loops.forEach((loop) => loop.timeScale(boost));
    },
  });
}

function startScrollEffects(reduceMotion) {
  if (!heroRef.value) return;
  // Pause the hand when the hero is off-screen.
  ScrollTrigger.create({
    trigger: heroRef.value,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => (heroInView = self.isActive),
  });
  // Parallax only on desktop (mouse) — on phones it forces the whole table to
  // re-composite on every scroll frame for an effect nobody notices there.
  if (reduceMotion || !window.matchMedia("(pointer: fine)").matches) return;
  // Parallax: the table lifts away, the giant wordmark slides.
  gsap.to(stageRef.value, {
    y: -70,
    ease: "none",
    scrollTrigger: { trigger: heroRef.value, start: "top top", end: "bottom top", scrub: true },
  });
  gsap.fromTo(
    bigMarkRef.value,
    { xPercent: 4 },
    { xPercent: -14, ease: "none", scrollTrigger: { trigger: heroRef.value, start: "top top", end: "bottom top", scrub: true } }
  );
}
onMounted(() => {
  isIOS.value = /iphone|ipad|ipod/i.test(navigator.userAgent) && !("MSStream" in window);
  isStandalone.value =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  trackPageView("home");

  // Clear one-device (pass-and-play) state when returning home so next time
  // they play they get a fresh setup with no previous player names or game details
  gameStore.resetSetup();
  localStorage.removeItem("montoya_game_state");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  ctx = gsap.context(() => {
    runIntro(reduceMotion);
    startMarquees(reduceMotion);
    startScrollEffects(reduceMotion);
  }, rootRef.value);
});

onBeforeUnmount(() => {
  cycleCall?.kill();
  if (rootRef.value) gsap.killTweensOf(rootRef.value.querySelectorAll(".hand-card, .stage-chip, .stage-hand"));
  ctx?.revert();
  if (onPointer) window.removeEventListener("pointermove", onPointer);
});
</script>

<style scoped>
/* Hide intro targets until GSAP plays them (avoids a flash of the final
   state on first paint). Reduced-motion users never get them hidden. */
@media (prefers-reduced-motion: no-preference) {
  .hero-word,
  .intro-fade,
  .hand-card,
  .stage-chip {
    opacity: 0;
    /* Failsafe: if JS is slow or fails, reveal anyway. The GSAP intro has
       finished (~2s) before this fires, so it never fights the animation. */
    animation: intro-failsafe 0.6s ease 3s forwards;
  }
}
@keyframes intro-failsafe {
  to {
    opacity: 1;
  }
}

.logo-chip {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background-image: var(--grad-brand);
  color: #fff;
  box-shadow: 0 8px 24px -8px rgba(255, 45, 111, 0.7);
}

/* ---------- hero copy ---------- */
.hero-title {
  margin-top: 0;
  font-size: clamp(3rem, 11.5vw, 5.6rem);
  font-weight: 800;
  line-height: 0.95;
  letter-spacing: -0.045em;
  perspective: 700px;
}
.hero-line {
  display: block;
  overflow: hidden;
  padding: 0.04em 0.02em 0.1em;
  margin-bottom: -0.1em;
}
.hero-word {
  display: inline-block;
  transform-origin: 50% 100%;
  will-change: transform;
}
/* The editorial accent: a light italic serif against the heavy grotesque. */
.hero-accent {
  font-family: "Instrument Serif", Georgia, "Times New Roman", serif;
  font-style: italic;
  font-weight: 400;
  letter-spacing: -0.02em;
  font-size: 1.14em;
  padding-right: 0.08em;
  background: var(--grad-brand);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.hero-sub {
  margin: 1.4rem auto 0;
  max-width: 34rem;
  font-size: clamp(1rem, 2.4vw, 1.15rem);
  line-height: 1.6;
  color: rgba(247, 243, 255, 0.6);
}
@media (min-width: 1024px) {
  .hero-sub {
    margin-left: 0;
  }
}
.hero-cta {
  width: auto;
  min-width: 13rem;
  padding-inline: 1.6rem;
}
@media (max-width: 639px) {
  .hero-cta {
    width: 100%;
  }
}
.hero-cta-tag {
  margin-left: 0.15rem;
  padding: 0.12rem 0.5rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.22);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}

/* ---------- the table ---------- */
.stage {
  position: relative;
  height: clamp(380px, 98vw, 540px);
  max-width: 520px;
  margin: 0 auto;
  width: 100%;
}
.stage-glow {
  position: absolute;
  inset: 8% 6% 4%;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, rgba(255, 45, 111, 0.35), transparent 70%),
    radial-gradient(closest-side at 70% 70%, rgba(139, 92, 246, 0.3), transparent 70%);
  filter: blur(30px);
  pointer-events: none;
}
.stage-hand {
  position: absolute;
  left: 50%;
  top: 50%;
  width: clamp(212px, 58vw, 292px);
  aspect-ratio: 3 / 4.1;
  translate: -50% -48%;
}
.hand-card {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: clamp(1rem, 4vw, 1.4rem);
  border-radius: 22px;
  background:
    radial-gradient(120% 70% at 50% 0%, rgba(255, 45, 111, 0.2), transparent 60%),
    linear-gradient(170deg, #201b2e 0%, #100e17 100%);
  border: 1px solid rgba(255, 45, 111, 0.4);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 30px 60px -24px rgba(0, 0, 0, 0.85),
    0 18px 50px -26px rgba(255, 45, 111, 0.55);
  will-change: transform;
}
.hand-card.is-volt {
  background:
    radial-gradient(120% 70% at 50% 0%, rgba(255, 181, 71, 0.18), transparent 60%),
    linear-gradient(170deg, #211c2b 0%, #100e17 100%);
  border-color: rgba(255, 181, 71, 0.42);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.1),
    0 30px 60px -24px rgba(0, 0, 0, 0.85),
    0 18px 50px -26px rgba(255, 181, 71, 0.45);
}
.hand-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.hand-card-game {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #fff;
  background-image: var(--grad-hot);
}
.is-volt .hand-card-game {
  background-image: var(--grad-volt);
  color: var(--color-ink);
}
.hand-card-heat {
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(247, 243, 255, 0.45);
}
.hand-card-text {
  margin: auto 0;
  font-size: clamp(1.15rem, 4.6vw, 1.5rem);
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.015em;
  color: var(--color-paper);
}
.hand-card-foot {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(247, 243, 255, 0.35);
}
.hand-card-foot .font-brand {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background-image: var(--grad-brand);
  color: #fff;
  letter-spacing: 0;
  font-size: 0.72rem;
}
.stage-die {
  position: absolute;
  left: 2%;
  bottom: 4%;
  z-index: 5;
}
.stage-chip {
  position: absolute;
  z-index: 6;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.85rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--color-paper);
  background: rgba(22, 19, 33, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.12);
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
  box-shadow: 0 14px 30px -14px rgba(0, 0, 0, 0.8);
  white-space: nowrap;
}
.stage-chip-a {
  top: 6%;
  right: 2%;
}
.stage-chip-b {
  bottom: 14%;
  right: 0;
}

/* Giant outlined wordmark behind the hero. */
.hero-bigmark {
  position: absolute;
  left: 50%;
  bottom: -0.12em;
  z-index: -1;
  translate: -50% 0;
  font-size: clamp(6rem, 26vw, 21rem);
  font-weight: 800;
  line-height: 0.8;
  letter-spacing: -0.06em;
  white-space: nowrap;
  color: transparent;
  -webkit-text-stroke: 1px rgba(247, 243, 255, 0.07);
  pointer-events: none;
  user-select: none;
}
.scroll-line {
  position: relative;
  width: 1px;
  height: 42px;
  background: rgba(255, 255, 255, 0.12);
  overflow: hidden;
}
.scroll-line::after {
  content: "";
  position: absolute;
  left: 0;
  top: -50%;
  width: 1px;
  height: 50%;
  background: var(--grad-brand);
  animation: scroll-drip 1.8s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}
@keyframes scroll-drip {
  to {
    top: 110%;
  }
}

/* ---------- marquee ---------- */
.marquee-band {
  position: relative;
  width: 110%;
  margin-left: -5%;
  padding: 0.9rem 0;
  overflow: hidden;
  background-image: var(--grad-brand);
  box-shadow: 0 20px 60px -20px rgba(255, 45, 111, 0.5);
}
.marquee-band-alt {
  background: rgba(14, 12, 21, 0.92);
  border-block: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: none;
}
.marquee-track {
  display: flex;
  width: max-content;
  will-change: transform;
}
.marquee-item {
  display: inline-flex;
  align-items: center;
  gap: 1.5rem;
  padding-right: 1.5rem;
  font-family: var(--font-display);
  font-size: clamp(1.25rem, 3.5vw, 2.25rem);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: -0.01em;
  white-space: nowrap;
  color: #fff;
}
.marquee-item-outline {
  color: transparent;
  -webkit-text-stroke: 1px rgba(247, 243, 255, 0.55);
}
.marquee-star {
  font-size: 0.6em;
  color: rgba(255, 255, 255, 0.7);
  -webkit-text-stroke: 0;
}
.marquee-band-alt .marquee-star {
  color: var(--color-hot);
}

/* ---------- game tiles ---------- */
.game-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 220px;
  padding: 1.1rem;
  border-radius: 24px;
  background:
    linear-gradient(170deg, rgba(255, 255, 255, 0.07), rgba(255, 255, 255, 0.01) 55%),
    rgba(20, 17, 30, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden;
  isolation: isolate;
  transition: border-color 0.35s ease, box-shadow 0.4s ease;
}
@media (min-width: 640px) {
  .game-tile {
    min-height: 290px;
    padding: 1.5rem;
  }
}
.game-tile.is-hot:hover {
  border-color: rgba(255, 45, 111, 0.55);
  box-shadow: 0 30px 70px -30px rgba(255, 45, 111, 0.65);
}
.game-tile.is-volt:hover {
  border-color: rgba(255, 181, 71, 0.55);
  box-shadow: 0 30px 70px -30px rgba(255, 181, 71, 0.55);
}
.game-tile-glow {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: radial-gradient(320px circle at var(--mx, 80%) var(--my, 0%), rgba(255, 45, 111, 0.22), transparent 55%);
  opacity: 0.55;
  transition: opacity 0.4s ease;
}
.game-tile.is-volt .game-tile-glow {
  background: radial-gradient(320px circle at var(--mx, 80%) var(--my, 0%), rgba(255, 181, 71, 0.2), transparent 55%);
}
.game-tile:hover .game-tile-glow {
  opacity: 1;
}
.game-tile-num {
  position: absolute;
  top: 0.6rem;
  right: 1rem;
  font-size: clamp(2.5rem, 7vw, 4.5rem);
  font-weight: 800;
  line-height: 1;
  color: transparent;
  -webkit-text-stroke: 1px rgba(255, 255, 255, 0.1);
  transition: -webkit-text-stroke-color 0.3s ease, transform 0.5s var(--ease-spring);
}
.game-tile:hover .game-tile-num {
  -webkit-text-stroke-color: rgba(255, 255, 255, 0.25);
  transform: translateY(-3px);
}
.game-tile-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 16px;
  box-shadow: 0 10px 28px -10px rgba(0, 0, 0, 0.6);
  transition: transform 0.5s var(--ease-spring);
}
@media (min-width: 640px) {
  .game-tile-icon {
    width: 58px;
    height: 58px;
    border-radius: 18px;
  }
}
.game-tile:hover .game-tile-icon {
  transform: rotate(-10deg) scale(1.08);
}
.tile-chip {
  display: inline-flex;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  border-width: 1px;
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.game-tile-go {
  position: absolute;
  right: 1rem;
  bottom: 1rem;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  opacity: 0;
  transform: translate(-6px, 6px) scale(0.8);
  transition: opacity 0.3s ease, transform 0.45s var(--ease-spring);
}
.game-tile:hover .game-tile-go {
  opacity: 1;
  transform: translate(0, 0) scale(1);
}

/* ---------- steps ---------- */
.step-num {
  display: grid;
  place-items: center;
  width: 3.25rem;
  height: 3.25rem;
  flex-shrink: 0;
  border-radius: 18px;
  font-size: 1.6rem;
  font-weight: 800;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  background-image: var(--grad-brand);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
/* keep AOS's opacity/transform transition, and also ease the hover nudge */
.step-row[data-aos] {
  transition-property: opacity, transform, translate;
}
.step-row:hover {
  translate: 6px 0;
}

/* ---------- game tile sample prompt ---------- */
.game-tile-sample {
  position: relative;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: 1rem 0 0.9rem;
  padding-left: 0.75rem;
  border-left: 2px solid rgba(255, 255, 255, 0.12);
  font-size: 0.72rem;
  line-height: 1.4;
  font-style: italic;
  color: rgba(247, 243, 255, 0.5);
  transition: color 0.3s ease, border-color 0.3s ease;
}
.game-tile.is-volt .game-tile-sample { border-left-color: rgba(255, 181, 71, 0.18); }
.game-tile.is-hot .game-tile-sample { border-left-color: rgba(255, 45, 111, 0.22); }
.game-tile:hover .game-tile-sample { color: rgba(247, 243, 255, 0.8); }
.game-tile-sample.is-featured {
  font-size: 0.85rem;
  max-width: 85%;
}
@media (min-width: 640px) {
  .game-tile-sample,
  .game-tile-sample.is-featured {
    font-size: 0.85rem;
    max-width: none;
    margin-top: 1.25rem;
  }
}

/* ---------- draw-a-card demo ---------- */
.demo-panel {
  position: relative;
  border-radius: 32px;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(60% 80% at 100% 50%, rgba(255, 45, 111, 0.16), transparent 70%),
    radial-gradient(50% 60% at 0% 100%, rgba(139, 92, 246, 0.14), transparent 70%),
    linear-gradient(165deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.01) 55%),
    rgba(18, 15, 27, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.09);
}
.heat-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1.1rem;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 700;
  color: rgba(247, 243, 255, 0.55);
  transition: background 0.25s ease, color 0.25s ease, box-shadow 0.25s ease;
}
.heat-btn:hover { color: var(--color-paper); }
.heat-btn.is-on {
  background: var(--color-paper);
  color: var(--color-ink);
}
.heat-btn.is-on.is-spicy {
  background-image: var(--grad-hot);
  color: #fff;
  box-shadow: 0 8px 24px -8px rgba(255, 45, 111, 0.8);
}

.demo-card {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(82%, 300px);
  aspect-ratio: 3 / 4;
  padding: 1.4rem;
  border-radius: 26px;
  text-align: left;
  overflow: hidden;
  isolation: isolate;
  transform-style: preserve-3d;
  cursor: pointer;
  rotate: -3deg;
  transition: rotate 0.5s var(--ease-spring), translate 0.5s var(--ease-spring), box-shadow 0.4s ease;
  -webkit-tap-highlight-color: transparent;
}
.demo-card:hover { rotate: 0deg; translate: 0 -6px; }
@media (min-width: 768px) {
  .demo-card { width: min(100%, 300px); }
}
.demo-card:focus-visible { outline: 2px solid var(--color-hot); outline-offset: 6px; }
/* printed inner frame */
.demo-card::before {
  content: "";
  position: absolute;
  inset: 9px;
  border-radius: 19px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  pointer-events: none;
}
.demo-card.is-back {
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(120% 90% at 20% 0%, #ff7aa8 0%, transparent 55%),
    linear-gradient(155deg, #ff4f8b 0%, #ff2d6f 40%, #8a0f4a 100%);
  box-shadow: 0 40px 80px -30px rgba(255, 45, 111, 0.75);
}
.demo-card-back-mark {
  font-size: 6rem;
  font-weight: 800;
  line-height: 1;
  color: rgba(255, 255, 255, 0.92);
  text-shadow: 0 10px 30px rgba(138, 15, 74, 0.6);
}
.demo-card.is-face.is-mild {
  background:
    radial-gradient(120% 70% at 0% 0%, #ffffff 0%, transparent 60%),
    linear-gradient(160deg, #f7f3ff 0%, #eae3f7 100%);
  color: var(--color-ink);
  box-shadow: 0 40px 80px -30px rgba(139, 92, 246, 0.55);
}
.demo-card.is-face.is-mild::before { border-color: rgba(7, 6, 12, 0.1); }
.demo-card.is-face.is-spicy {
  background:
    radial-gradient(100% 70% at 100% 0%, rgba(255, 122, 168, 0.55), transparent 60%),
    linear-gradient(160deg, #2a0d1e 0%, #14070f 100%);
  color: #fff;
  border: 1px solid rgba(255, 45, 111, 0.45);
  box-shadow: 0 40px 80px -30px rgba(255, 45, 111, 0.7);
}
.demo-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.demo-card-game {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-hot);
}
.demo-card-heat {
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  border: 1px solid currentColor;
  opacity: 0.55;
}
.demo-card-text {
  margin: auto 0;
  font-size: clamp(1.3rem, 5.4vw, 1.6rem);
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.01em;
}
.demo-card-foot {
  position: relative;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.45;
}
.demo-card.is-back .demo-card-foot {
  position: absolute;
  bottom: 1.4rem;
  opacity: 1;
}
</style>
