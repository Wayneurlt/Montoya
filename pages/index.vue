<template>
  <div ref="rootRef" class="home min-h-screen bg-nightlife text-paper relative overflow-x-hidden">
    <div class="page-grain" aria-hidden="true" />

    <!-- ============================== NAV ============================== -->
    <header class="relative z-20 max-w-6xl mx-auto px-5 sm:px-6 pt-5 sm:pt-7 flex items-center justify-between">
      <NuxtLink to="/" class="nav-logo intro-fade" aria-label="Montoya Games home">
        <img src="/logo-light.png" alt="Montoya Games" width="813" height="192" class="h-8 sm:h-10 w-auto" />
      </NuxtLink>
      <nav class="flex items-center gap-5 sm:gap-7 intro-fade" aria-label="Main">
        <button v-if="showInstallButton" type="button" class="nav-text hidden sm:inline-flex" @click="handleInstallClick">
          Install app
        </button>
        <NuxtLink to="/lobby" class="nav-text">Join a room <span aria-hidden="true" class="nav-arrow">→</span></NuxtLink>
      </nav>
    </header>

    <!-- ============================== HERO ============================== -->
    <!-- One idea: the hero is a real card from the deck. Tap it, get another. -->
    <section ref="heroRef" class="hero" :style="{ '--accent': heroCard.glow }">
      <div class="relative max-w-6xl mx-auto px-5 sm:px-6 grid lg:grid-cols-[1.3fr_0.7fr] gap-14 lg:gap-6 items-center">
        <div class="text-left min-w-0">
          <h1 class="hero-title font-display" aria-label="Bad decisions. Dangerous memories.">
            <span class="hero-line" aria-hidden="true"><span class="hero-reveal">Bad decisions<span class="hero-dot">.</span></span></span>
            <span class="hero-line" aria-hidden="true"><span class="hero-reveal">Dangerous</span></span>
            <span class="hero-line" aria-hidden="true"><span class="hero-reveal">memories<span class="hero-dot">.</span></span></span>
          </h1>

          <p class="hero-sub intro-fade">
            Party games for one phone or a whole room. Truths you'll regret,
            dares you'll retell, and a drink for anyone who bails.
          </p>

          <div class="hero-actions intro-fade">
            <NuxtLink to="/setup" class="hero-btn" @click="punchScale($event.currentTarget)">
              Start a game
              <span aria-hidden="true" class="hero-btn-arrow">→</span>
            </NuxtLink>
            <NuxtLink to="/lobby" class="hero-link">or play together on everyone's phone</NuxtLink>
          </div>

          <p class="hero-fine intro-fade">
            <span class="whitespace-nowrap">Free on one phone</span> <span class="sep">/</span> <span class="whitespace-nowrap">No sign-up</span> <span class="sep">/</span> <span class="whitespace-nowrap">Online rooms KES {{ config.public.multiplayerPassAmount }} for {{ config.public.multiplayerPassHours }}h</span> <span class="sep">/</span> <span>18+</span>
          </p>
        </div>

        <div class="deck-wrap intro-card min-w-0">
          <!-- Coloured light from the card on top of the deck -->
          <div class="deck-light" aria-hidden="true" />
          <div
            ref="deckRef"
            class="deck"
            role="group"
            aria-roledescription="card deck"
            :aria-label="`Sample deck, one card from each of ${heroPool.length} games`"
            @pointerenter="heroHover = true"
            @pointerleave="heroHover = false"
          >
            <!-- Every card stays mounted; its slot (top, fanned left, fanned right,
                 hidden) comes from the deck order, so moves animate smoothly. -->
            <div
              v-for="(c, i) in heroPool"
              :key="c.game"
              class="paper"
              :class="slotClass(i)"
              :data-card="i"
              :style="cardStyle(c)"
              :role="slotOf(i) < 3 ? 'button' : undefined"
              :tabindex="slotOf(i) === 0 ? 0 : -1"
              :aria-hidden="slotOf(i) < 3 ? undefined : 'true'"
              :aria-label="slotOf(i) === 0
                ? `${c.game}: ${c.text}. Swipe or tap to deal the next card.`
                : slotOf(i) < 3 ? `Bring ${c.game} to the front` : undefined"
              @pointerdown="onCardDown($event, i)"
              @pointermove="onCardMove($event)"
              @pointerup="onCardUp($event, i)"
              @pointercancel="onCardCancel()"
              @keydown.enter.prevent="slotOf(i) === 0 && throwCard(1, -0.3)"
              @keydown.space.prevent="slotOf(i) === 0 && throwCard(1, -0.3)"
            >
              <Icon :icon="c.icon" class="paper-emblem" />
              <span class="paper-corner paper-tl"><b>{{ c.code }}</b><i>{{ c.suit }}</i></span>
              <span class="paper-corner paper-tr"><b>{{ c.code }}</b><i>{{ c.suit }}</i></span>
              <span class="paper-corner paper-br"><b>{{ c.code }}</b><i>{{ c.suit }}</i></span>
              <span class="paper-game">
                <span class="paper-game-icon"><Icon :icon="c.icon" /></span>
                {{ c.game }}
              </span>
              <span class="paper-text">{{ c.text }}</span>
              <span class="paper-foot">
                <span class="font-brand">Montoya</span>
                <span>{{ c.family ? 'Family' : '18+' }}</span>
              </span>
            </div>
          </div>

          <!-- Dice of Desire is played with dice, so its dice sit on the table in front of the deck. -->
          <div class="table-dice">
            <button
              type="button"
              class="table-dice-pair"
              :aria-label="`Dice of Desire: ${diceText}. Roll the dice.`"
              @click="onDiceTap"
            >
              <RollingDie
                ref="bodyDieRef"
                :faces="HERO_BODY"
                :value="diceRoll.body"
                label="Where"
                tone="hot"
                size="clamp(46px, 11vw, 62px)"
                from="left"
                :sound="false"
                :detail="5"
              />
              <RollingDie
                ref="actionDieRef"
                :faces="HERO_ACTIONS"
                :value="diceRoll.action"
                label="Do"
                tone="volt"
                size="clamp(46px, 11vw, 62px)"
                from="right"
                :sound="false"
                :detail="5"
              />
            </button>
            <div class="table-dice-copy">
              <span class="table-dice-game">Dice of Desire</span>
              <span class="table-dice-result" aria-live="polite">{{ diceText }}</span>
              <span class="table-dice-hint">{{ canShake ? 'Shake your phone or tap to roll' : 'Tap the dice to roll' }}</span>
            </div>
          </div>

          <p class="deck-caption intro-fade" aria-live="polite">
            <em>{{ heroCard.game }}</em>
            <NuxtLink :to="`/setup?game=${heroCard.slug}`" class="deck-play" :aria-label="`Play ${heroCard.game}`">
              Play it <span aria-hidden="true">→</span>
            </NuxtLink>
          </p>
        </div>
      </div>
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
import { describeRoll } from "~/utils/diceOfDesire";

const { trackPageView, trackGameSelection } = useAnalytics();
const gameStore = useGameStore();

const rootRef = ref(null);
const heroRef = ref(null);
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

// ---------------------------------------------------------------- hero card
// One card from each of the nine games, dealt in an order that mixes the
// party games with the family ones. Red suits = 18+, black = family.
const heroPool = [
  { game: "Truth or Dare", slug: "truth-or-dare", code: "TD", suit: "♥", icon: "mdi:cards-heart", bg: "#ff3d71", fg: "#ffffff", text: "Truth: who here have you secretly had a crush on?" },
  { game: "Imposter", slug: "imposter", code: "IM", suit: "♠", icon: "mdi:account-question", bg: "#1f1b29", fg: "#f3ede2", glow: "#8f7bff", family: true, text: "Everyone got the word “beach”. One of you didn't. Who's bluffing?" },
  { game: "Do or Drink", slug: "do-or-drink", code: "DD", suit: "♦", icon: "mdi:glass-cocktail", bg: "#ffb547", fg: "#1a1208", text: "Read your last DM out loud — or finish your drink." },
  { game: "Charades", slug: "charades", code: "CH", suit: "♣", icon: "mdi:human-handsup", bg: "#33c4b3", fg: "#08201d", family: true, text: "Act out: a cat on its first day at work. No words." },
  { game: "Never Have I Ever", slug: "never-have-i-ever", code: "NH", suit: "♥", icon: "mdi:hand-back-right", bg: "#7c4dff", fg: "#ffffff", text: "Never have I ever kissed someone in this room." },
  { game: "Mr. White", slug: "mr-white", code: "MW", suit: "♠", icon: "mdi:incognito", bg: "#f6f3ec", fg: "#15121b", glow: "#c9c2ff", family: true, text: "Everyone knows the word except you. Describe it anyway." },
  { game: "Most Likely To", slug: "most-likely-to", code: "ML", suit: "♦", icon: "mdi:account-group-outline", bg: "#ff7444", fg: "#1c0d06", text: "Who's most likely to text their ex tonight?" },
  { game: "Would You Rather", slug: "would-you-rather", code: "WR", suit: "♦", icon: "mdi:scale-balance", bg: "#2f6bff", fg: "#ffffff", text: "Would you rather your parents see your search history or your DMs?" },
].map((c) => ({ ...c, glow: c.glow ?? c.bg }));
/** Each game is printed on its own colour of card stock. */
const cardStyle = (c) => ({ "--card-bg": c.bg, "--card-fg": c.fg });
// The deck is an order of pool indexes; position 0 is the top card.
const deckOrder = ref(heroPool.map((_, i) => i));
const heroCard = computed(() => heroPool[deckOrder.value[0]]);
const slotOf = (cardIndex) => deckOrder.value.indexOf(cardIndex);
const slotClass = (cardIndex) => {
  const slot = slotOf(cardIndex);
  return slot < 3 ? [`slot-${slot}`, { "is-top": slot === 0 }] : ["slot-hidden"];
};
const heroHover = ref(false);
const deckRef = ref(null);
const cardEl = (cardIndex) => deckRef.value?.querySelector(`[data-card="${cardIndex}"]`);

// Dice of Desire: a gentle subset of the real dice for the public landing page.
const HERO_BODY = ["Lips", "Neck", "Ear", "Hips", "Thighs", "Your Choice"];
const HERO_ACTIONS = ["Kiss", "Nibble", "Whisper to", "Caress", "Blow On", "Tease"];
const diceRoll = ref({ body: "Neck", action: "Kiss" });
const diceText = computed(() => describeRoll(diceRoll.value.action, diceRoll.value.body));
const bodyDieRef = ref(null);
const actionDieRef = ref(null);
const canShake = ref(false);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
let diceRolling = false;

function rollHeroDice() {
  if (diceRolling) return;
  const next = { body: pick(HERO_BODY), action: pick(HERO_ACTIONS) };
  const body = bodyDieRef.value;
  const action = actionDieRef.value;
  if (!body?.roll || !action?.roll || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    diceRoll.value = next;
    return;
  }
  diceRolling = true;
  navigator.vibrate?.(30);
  // Update the sentence once both dice have landed.
  Promise.all([body.roll(next.body), action.roll(next.action, { delay: 0.08 })]).then(() => {
    diceRoll.value = next;
    diceRolling = false;
  });
}

// ---- shake to roll (phones)
let motionOn = false;
let lastShake = 0;
let lastAccel = null;
function onMotion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  if (lastAccel) {
    // A sharp change in acceleration on any axis = a shake.
    const jolt = Math.abs(a.x - lastAccel.x) + Math.abs(a.y - lastAccel.y) + Math.abs(a.z - lastAccel.z);
    const now = Date.now();
    if (jolt > 28 && now - lastShake > 1300 && heroInView && !document.hidden) {
      lastShake = now;
      rollHeroDice();
    }
  }
  lastAccel = { x: a.x, y: a.y, z: a.z };
}
function startShake() {
  if (motionOn) return;
  motionOn = true;
  window.addEventListener("devicemotion", onMotion);
}
/** iOS only shares motion after the user grants it, and only from a tap. */
async function enableShakeFromTap() {
  const DME = window.DeviceMotionEvent;
  if (motionOn || !DME || typeof DME.requestPermission !== "function") return;
  try {
    if ((await DME.requestPermission()) === "granted") startShake();
  } catch {
    /* declined: tapping still rolls */
  }
}
function onDiceTap() {
  markTouched();
  enableShakeFromTap();
  rollHeroDice();
}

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

let heroInView = true;
let heroTimer = null;

let throwing = false;
let drag = null;
let touchedDeck = false; // once someone has played with the deck, stop hinting
let nudgeTimer = null;

/** The top card slides out a little and springs back: "go on, deal me". */
function nudgeDeck() {
  if (touchedDeck || throwing || drag || reduceMotionNow() || !heroInView || document.hidden) return;
  const el = cardEl(deckOrder.value[0]);
  if (!el) return;
  gsap
    .timeline()
    .to(el, { x: 54, y: -10, rotation: 6, duration: 0.42, ease: "power2.out" })
    .to(el, { x: 0, y: 0, rotation: 0, duration: 0.9, ease: "elastic.out(1, 0.45)" });
}
function markTouched() {
  touchedDeck = true;
  clearTimeout(nudgeTimer);
}
const reduceMotionNow = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Throw the top card off the deck in direction (dx, dy); it goes to the bottom and the next card rises. */
async function throwCard(dx, dy) {
  if (throwing) return;
  scheduleDeal(); // any deal resets the auto-deal clock
  const topIndex = deckOrder.value[0];
  const el = cardEl(topIndex);
  const toBottom = () => (deckOrder.value = [...deckOrder.value.slice(1), topIndex]);
  if (!el || reduceMotionNow()) {
    toBottom();
    return;
  }
  throwing = true;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len;
  const ny = dy / len;
  await gsap.to(el, {
    x: `+=${nx * 620}`,
    y: `+=${ny * 520 - 60}`,
    rotation: `+=${nx * 38 + (Math.random() * 10 - 5)}`,
    opacity: 0,
    duration: 0.5,
    ease: "power2.in",
  });
  toBottom();
  await nextTick();
  // Back in the pile (hidden), ready to come round again.
  gsap.set(el, { clearProps: "x,y,rotation,opacity" });
  throwing = false;
}

/** Pull a card from behind and put it on top of the deck. */
function bringToFront(cardIndex) {
  if (throwing || slotOf(cardIndex) <= 0) return;
  scheduleDeal();
  deckOrder.value = [cardIndex, ...deckOrder.value.filter((i) => i !== cardIndex)];
  const el = cardEl(cardIndex);
  // A little lift, as if it's slid out of the fan and dropped on top.
  if (el && !reduceMotionNow()) gsap.fromTo(el, { y: -34 }, { y: 0, duration: 0.55, ease: "back.out(1.8)" });
}

function onCardDown(e, cardIndex) {
  markTouched();
  if (throwing || e.button > 0 || slotOf(cardIndex) !== 0) return;
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0, dy: 0 };
  e.currentTarget.setPointerCapture(e.pointerId);
  gsap.killTweensOf(e.currentTarget);
}
function onCardMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  drag.dx = e.clientX - drag.x0;
  drag.dy = e.clientY - drag.y0;
  // The card follows the finger and leans the way it's pulled, like holding a real card by its edge.
  gsap.set(e.currentTarget, { x: drag.dx, y: drag.dy, rotation: drag.dx * 0.07 });
}
function onCardUp(e, cardIndex) {
  const slot = slotOf(cardIndex);
  if (slot > 0) {
    // Clicked a card fanned out behind: bring it to the front.
    if (slot < 3) bringToFront(cardIndex);
    return;
  }
  if (!drag || e.pointerId !== drag.id) return;
  const { dx, dy, t0 } = drag;
  drag = null;
  const dist = Math.hypot(dx, dy);
  const speed = dist / Math.max(performance.now() - t0, 1); // px per ms
  if (dist < 8) throwCard(1, -0.35); // a tap deals the next card
  else if (dist > 90 || speed > 0.55) throwCard(dx, dy);
  else springBack(e.currentTarget);
}
function onCardCancel() {
  const el = cardEl(deckOrder.value[0]);
  if (el) springBack(el);
  drag = null;
}
function springBack(el) {
  gsap.to(el, { x: 0, y: 0, rotation: 0, duration: 0.7, ease: "elastic.out(1, 0.55)" });
}

let dealDirection = 1;
function scheduleDeal() {
  clearTimeout(heroTimer);
  heroTimer = setTimeout(() => {
    // Skip a beat while hovered, dragged, off-screen or in a background tab.
    if (!heroHover.value && !drag && heroInView && !document.hidden) {
      dealDirection *= -1;
      throwCard(dealDirection, -0.45);
    } else {
      scheduleDeal();
    }
  }, 7000);
}

function runIntro(reduceMotion) {
  const root = rootRef.value;
  const lines = root.querySelectorAll(".hero-reveal");
  const fades = root.querySelectorAll(".intro-fade");
  const card = root.querySelector(".intro-card");

  if (reduceMotion) {
    gsap.set([lines, fades, card], { opacity: 1, yPercent: 0, y: 0, rotation: 0 });
    return;
  }

  gsap
    .timeline({ defaults: { ease: "expo.out" } })
    .fromTo(lines, { yPercent: 105, opacity: 1 }, { yPercent: 0, duration: 1.1, stagger: 0.1 }, 0.1)
    .fromTo(card, { y: 120, rotation: 14, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.2, ease: "power4.out" }, 0.35)
    .fromTo(fades, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.07 }, 0.55)
    .add(() => scheduleDeal(), 1.2)
    // Show it's a real deck: nudge once after the intro, and once more if nobody has tried it.
    .add(() => {
      nudgeDeck();
      nudgeTimer = setTimeout(nudgeDeck, 4500);
    }, 1.9);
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

function startScrollEffects() {
  if (!heroRef.value) return;
  // Stop auto-flipping the hero card once it's scrolled away.
  ScrollTrigger.create({
    trigger: heroRef.value,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => (heroInView = self.isActive),
  });
}
onMounted(() => {
  isIOS.value = /iphone|ipad|ipod/i.test(navigator.userAgent) && !("MSStream" in window);
  // Shake-to-roll on phones. Android allows it straight away; iOS asks on the first dice tap.
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  canShake.value = coarse && "DeviceMotionEvent" in window;
  if (canShake.value && typeof window.DeviceMotionEvent.requestPermission !== "function") startShake();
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
    startScrollEffects();
  }, rootRef.value);
});

onBeforeUnmount(() => {
  clearTimeout(heroTimer);
  clearTimeout(nudgeTimer);
  window.removeEventListener("devicemotion", onMotion);
  ctx?.revert();
});
</script>

<style scoped>
/* Hide intro targets until GSAP plays them (avoids a flash of the final
   state on first paint). Reduced-motion users never get them hidden. */
@media (prefers-reduced-motion: no-preference) {
  .intro-fade,
  .intro-card {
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

/* ---------- nav ---------- */
.nav-text {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: rgba(247, 243, 255, 0.72);
  transition: color 0.2s ease;
}
.nav-text:hover { color: var(--color-paper); }
.nav-arrow { transition: translate 0.3s var(--ease-spring); }
.nav-text:hover .nav-arrow { translate: 3px 0; }

/* ---------- hero ---------- */
.hero {
  --ink: #15121b;
  --paper: #f3ede2;
  --pink: #ff2d6f;
  position: relative;
  z-index: 10;
  padding: clamp(2.5rem, 7vw, 5.5rem) 0 clamp(3.5rem, 8vw, 6.5rem);
  /* One light source: a warm lamp over the table where the card sits. */
  background: radial-gradient(60% 55% at 74% 52%, rgba(255, 45, 111, 0.09), transparent 70%);
}
.page-grain {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  opacity: 0.045;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
}

.hero-title {
  font-size: clamp(2.9rem, 12.4vw, 5.9rem);
  font-weight: 800;
  line-height: 0.88;
  letter-spacing: -0.055em;
  color: var(--color-paper);
}
.hero-line {
  display: block;
  overflow: hidden;
  /* room for descenders inside the reveal mask */
  padding-bottom: 0.06em;
  margin-bottom: -0.06em;
}
.hero-reveal {
  display: inline-block;
  will-change: transform;
}
.hero-dot { color: var(--pink); }
@media (min-width: 1024px) {
  .hero-title { font-size: min(6.3vw, 6rem); }
  .hero-line { white-space: nowrap; }
}

.hero-sub {
  margin-top: clamp(1.4rem, 3vw, 2rem);
  max-width: 30rem;
  font-size: clamp(1.02rem, 1.6vw, 1.2rem);
  line-height: 1.55;
  color: rgba(247, 243, 255, 0.66);
}

.hero-actions {
  margin-top: 2.25rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem 1.75rem;
}
.hero-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 3.5rem;
  padding: 0 1.75rem;
  border-radius: 999px;
  background: var(--pink);
  color: #fff;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.25) inset, 0 14px 30px -14px rgba(255, 45, 111, 0.9);
  transition: background-color 0.2s ease, translate 0.3s var(--ease-spring), box-shadow 0.3s ease;
}
.hero-btn:hover {
  background: #ff4a83;
  translate: 0 -2px;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.25) inset, 0 20px 36px -14px rgba(255, 45, 111, 1);
}
.hero-btn:active { translate: 0 1px; }
.hero-btn-arrow { transition: translate 0.3s var(--ease-spring); }
.hero-btn:hover .hero-btn-arrow { translate: 4px 0; }
.hero-link {
  font-weight: 600;
  color: rgba(247, 243, 255, 0.75);
  text-decoration: underline;
  text-decoration-color: rgba(247, 243, 255, 0.25);
  text-underline-offset: 6px;
  text-decoration-thickness: 1px;
  transition: color 0.2s ease, text-decoration-color 0.2s ease;
}
.hero-link:hover {
  color: var(--color-paper);
  text-decoration-color: var(--pink);
}
@media (max-width: 639.98px) {
  .hero-actions { flex-direction: column; align-items: stretch; text-align: center; }
  .hero-btn { justify-content: center; }
}

.hero-fine {
  margin-top: 2rem;
  font-size: 0.78rem;
  line-height: 1.7;
  letter-spacing: 0.01em;
  color: rgba(247, 243, 255, 0.42);
}
.hero-fine .sep {
  margin: 0 0.2rem;
  color: rgba(247, 243, 255, 0.2);
}

/* ---------- the card ---------- */
.deck-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.deck {
  position: relative;
  z-index: 1;
  /* Phones: modest, so the card doesn't take over the first screen. */
  width: min(54vw, 220px);
  aspect-ratio: 5 / 7;
  -webkit-tap-highlight-color: transparent;
}
@media (min-width: 640px) {
  .deck { width: min(66vw, 340px); }
}
/* Where the deck meets the table. */
.deck::after {
  content: "";
  position: absolute;
  z-index: 0;
  left: 6%;
  right: 6%;
  bottom: -7%;
  height: 12%;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(0, 0, 0, 0.7), transparent);
  filter: blur(6px);
  pointer-events: none;
}
/* A glint of light runs across each card as it lands on top, like glossy card stock. */
.paper::after {
  content: "";
  position: absolute;
  inset: -20%;
  z-index: 2;
  pointer-events: none;
  background: linear-gradient(110deg, transparent 38%, rgba(255, 255, 255, 0.32) 50%, transparent 62%);
  translate: -110% 0;
}
@media (prefers-reduced-motion: no-preference) {
  .paper.slot-0::after { animation: card-glint 1.1s cubic-bezier(0.4, 0, 0.2, 1) 0.2s 1 both; }
}
@keyframes card-glint {
  from { translate: -110% 0; }
  to { translate: 110% 0; }
}

/* Coloured light spilling from the top card onto the table. */
.deck-light {
  position: absolute;
  z-index: 0;
  left: 50%;
  top: 46%;
  width: min(120vw, 620px);
  aspect-ratio: 1;
  translate: -50% -50%;
  border-radius: 50%;
  background: var(--accent, var(--pink));
  opacity: 0.2;
  filter: blur(90px);
  transition: background-color 0.9s ease;
  pointer-events: none;
}
.deck-wrap { position: relative; }

/* Slots: 0 = top card, 1 = fanned left behind it, 2 = fanned right. Uses the
   individual rotate/translate/scale properties so GSAP's drag transform on the
   top card composes with them instead of fighting them. */
.paper {
  transform-origin: 50% 100%;
  transition:
    rotate 0.55s var(--ease-spring),
    translate 0.55s var(--ease-spring),
    scale 0.55s var(--ease-spring),
    box-shadow 0.4s ease;
}
.paper.slot-0 {
  z-index: 3;
  rotate: -2deg;
  cursor: grab;
  touch-action: pan-y; /* horizontal swipes deal cards; vertical still scrolls the page */
  user-select: none;
}
.paper.slot-0:active { cursor: grabbing; }
.paper.slot-0:focus-visible { outline: 2px solid var(--color-paper); outline-offset: 8px; }
.paper.slot-1 { z-index: 2; rotate: -11deg; translate: -4% 2%; scale: 0.98; }
.paper.slot-2 { z-index: 1; rotate: 9deg; translate: 4% 3%; scale: 0.96; }
.deck:hover .paper.slot-0 { rotate: 0deg; translate: 0 -6px; }
.deck:hover .paper.slot-1 { rotate: -15deg; translate: -7% 1%; }
.deck:hover .paper.slot-2 { rotate: 13deg; translate: 7% 2%; }
/* Back cards only show their outer corner. */
.paper.slot-1 .paper-tr,
.paper.slot-2 .paper-tl,
.paper.slot-0 .paper-tr { display: none; }
.paper.slot-1 .paper-emblem,
.paper.slot-2 .paper-emblem { opacity: 0.2; }

/* Cards waiting in the pile: tucked behind, out of sight. */
.paper.slot-hidden {
  z-index: 0;
  opacity: 0;
  scale: 0.88;
  translate: 0 4%;
  pointer-events: none;
  transition: opacity 0.35s ease, rotate 0.55s var(--ease-spring), translate 0.55s var(--ease-spring), scale 0.55s var(--ease-spring);
}
/* Fanned cards behind the top one are clickable (brings them to the front)
   and only show their outer corner; the face fades in when they reach the top. */
.paper.slot-1,
.paper.slot-2 { cursor: pointer; }
.paper .paper-game,
.paper .paper-text,
.paper .paper-foot,
.paper .paper-br { transition: opacity 0.3s ease; }
.paper:not(.slot-0) .paper-game,
.paper:not(.slot-0) .paper-text,
.paper:not(.slot-0) .paper-foot,
.paper:not(.slot-0) .paper-br { opacity: 0; }
.deck:hover .paper.slot-1:hover { translate: -10% -1%; }
.deck:hover .paper.slot-2:hover { translate: 10% 0; }

/* Dice of Desire: its dice lie on the table in front of the deck. */
.table-dice {
  position: relative;
  z-index: 4;
  margin-top: 2.2rem;
  max-width: 100%;
  display: flex;
  align-items: center;
  gap: 1rem;
}
.table-dice-pair {
  display: flex;
  gap: 0.35rem;
  -webkit-tap-highlight-color: transparent;
}
.table-dice-pair:focus-visible { outline: 2px solid var(--accent, var(--pink)); outline-offset: 4px; border-radius: 12px; }
.table-dice-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}
.table-dice-game {
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #ff5c8a;
}
.table-dice-result {
  font-family: "Instrument Serif", Georgia, serif;
  font-size: 1.2rem;
  color: var(--color-paper);
}
.table-dice-hint {
  font-size: 0.68rem;
  color: rgba(247, 243, 255, 0.45);
}

.deck-play {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-paper);
  text-decoration: underline;
  text-decoration-color: var(--accent, var(--pink));
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
  transition: text-decoration-color 0.9s ease;
}
.deck-play span { display: inline-block; transition: translate 0.3s var(--ease-spring); }
.deck-play:hover span { translate: 3px 0; }

/* Headline full stops pick up the colour of the card on top. */
.hero .hero-dot {
  color: var(--accent, var(--pink));
  transition: color 0.9s ease;
}

.paper {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  padding: 2.1rem 1.8rem 1.4rem;
  border-radius: 20px;
  color: var(--card-fg, var(--ink));
  text-align: left;
  overflow: hidden;
  background:
    radial-gradient(120% 80% at 15% 0%, rgba(255, 255, 255, 0.28), transparent 55%),
    url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='p'><feTurbulence type='fractalNoise' baseFrequency='1.2' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0.09 0'/></filter><rect width='100%' height='100%' filter='url(%23p)'/></svg>"),
    var(--card-bg, var(--paper));
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.35) inset,
    0 0 0 1px rgba(21, 18, 27, 0.06) inset,
    0 2px 4px rgba(0, 0, 0, 0.25),
    0 36px 60px -30px rgba(0, 0, 0, 0.85);
}
/* printed inner frame */
.paper::before {
  content: "";
  position: absolute;
  inset: 12px;
  border: 1px solid currentColor;
  opacity: 0.22;
  border-radius: 12px;
  pointer-events: none;
}
.paper-corner {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1;
  z-index: 1;
}
.paper-corner b {
  font-family: var(--font-display);
  font-size: 0.95rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.paper-corner i {
  font-style: normal;
  font-size: 0.9rem;
  margin-top: 0.1rem;
}
.paper-tl { top: 1.25rem; left: 1.2rem; }
.paper-tr { top: 1.25rem; right: 1.2rem; }
.paper-br { bottom: 1.25rem; right: 1.2rem; rotate: 180deg; }
.paper-game {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.55rem;
  margin-left: 1.9rem;
  font-family: var(--font-display);
  font-size: clamp(0.82rem, 2.6vw, 1.05rem);
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.1;
}
.paper-game-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 1.9em;
  height: 1.9em;
  border-radius: 999px;
  background: var(--card-fg);
  color: var(--card-bg);
  font-size: 0.95em;
}
/* Big faint game emblem printed on the stock — tells the games apart at a glance. */
.paper-emblem {
  position: absolute;
  right: -10%;
  bottom: -4%;
  width: 52%;
  height: auto;
  aspect-ratio: 1;
  opacity: 0.11;
  pointer-events: none;
}
.paper-back .paper-emblem {
  right: auto;
  left: 50%;
  top: 28%;
  bottom: auto;
  translate: -50% 0;
  width: 55%;
  opacity: 0.22;
}
.paper-text {
  position: relative;
  z-index: 1;
  margin: auto 0;
  padding: 0 0.15rem;
  font-family: "Instrument Serif", Georgia, serif;
  font-size: clamp(1.75rem, 6.6vw, 2.35rem);
  line-height: 1.08;
  letter-spacing: -0.01em;
  text-wrap: balance;
}
.paper-foot {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  margin-right: 1.6rem;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: currentColor;
  opacity: 0.6;
}
.paper-foot .font-brand {
  letter-spacing: 0.06em;
  opacity: 1;
}
.deck-caption {
  margin-top: 1.4rem;
  display: flex;
  align-items: baseline;
  gap: 0.9rem;
}
.deck-caption em {
  font-family: "Instrument Serif", Georgia, serif;
  font-size: 1.35rem;
  color: var(--color-paper);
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
