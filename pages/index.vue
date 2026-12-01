<template>
  <div ref="rootRef" class="home min-h-screen bg-nightlife text-paper relative overflow-x-hidden">
    <BackgroundIcons />

    <!-- ============================== NAV ============================== -->
    <header class="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 flex items-center justify-between">
      <NuxtLink to="/" class="flex items-center gap-2.5 intro-fade" aria-label="Montoya home">
        <span class="logo-chip">
          <span class="font-brand font-extrabold text-lg leading-none">M</span>
        </span>
        <span class="font-brand font-extrabold text-lg tracking-tight hidden sm:inline">Montoya</span>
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
    <section class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 md:pt-14 pb-10 text-center">
      <!-- Dealt fan of cards -->
      <div ref="fanRef" class="fan" aria-hidden="true">
        <div
          v-for="(card, i) in fanCards"
          :key="i"
          class="fan-slot"
          :style="{ '--i': i - 2 }"
        >
          <div class="fan-card playing-card" :class="card.tone">
            <div class="playing-card-pattern" />
            <div class="card-index card-index-tl">{{ card.index }}</div>
            <div class="card-index card-index-br">{{ card.index }}</div>
            <div class="playing-card-medallion">
              <span><Icon :icon="card.icon" class="w-1/2 h-1/2" /></span>
            </div>
          </div>
        </div>
      </div>

      <p class="eyebrow justify-center intro-fade mb-4">The after-dark party deck</p>

      <h1 class="wordmark font-brand" aria-label="Montoya">
        <span v-for="(ch, i) in 'MONTOYA'" :key="i" class="wordmark-mask" aria-hidden="true">
          <span class="wordmark-letter" :class="{ 'text-gradient': i === 4 }">{{ ch }}</span>
        </span>
      </h1>

      <p class="intro-fade mt-3 sm:mt-5 text-base sm:text-xl md:text-2xl text-paper/70 font-medium max-w-2xl mx-auto leading-snug">
        Where bad decisions make
        <span class="text-gradient font-bold">dangerous memories.</span>
      </p>

      <!-- Primary choice: how are you playing tonight? -->
      <div class="mt-9 sm:mt-12 grid sm:grid-cols-2 gap-3.5 sm:gap-5 max-w-3xl mx-auto text-left">
        <NuxtLink
          v-for="mode in playModes"
          :key="mode.to"
          v-tilt="5"
          :to="mode.to"
          class="mode-cta intro-rise group"
          :class="mode.tone"
          @click="punchScale($event.currentTarget)"
        >
          <span class="mode-cta-sheen" aria-hidden="true" />
          <span class="mode-cta-icon" :class="mode.tone === 'is-volt' ? 'bg-volt text-ink' : 'bg-hot text-white'">
            <Icon :icon="mode.icon" class="w-7 h-7" />
          </span>
          <span class="flex-1 min-w-0">
            <span class="flex items-center gap-2 mb-1 flex-wrap">
              <span class="font-display text-xl sm:text-2xl font-extrabold text-paper">{{ mode.title }}</span>
              <span class="badge-stamp text-[9px] px-2 py-0.5 border" :class="mode.tone === 'is-volt' ? 'border-volt/40 text-volt' : 'border-hot/40 text-hot'">{{ mode.badge }}</span>
            </span>
            <span class="block text-sm text-paper/60 leading-snug">{{ mode.copy }}</span>
          </span>
          <span v-magnetic="0.35" class="mode-cta-arrow">
            <Icon icon="mdi:arrow-right" class="w-5 h-5" />
          </span>
        </NuxtLink>
      </div>

      <div class="intro-fade mt-10 flex flex-col items-center gap-2 text-paper/35 text-xs tracking-[0.25em] uppercase">
        <span>Scroll</span>
        <span class="scroll-line" />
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

    <!-- ============================== STATS ============================== -->
    <section ref="statsRef" class="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div class="card-poster p-6 sm:p-10 grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 text-center" data-aos="zoom-in">
        <div v-for="stat in stats" :key="stat.label">
          <div class="font-display text-4xl sm:text-6xl font-extrabold text-gradient tabular-nums">
            <span :data-count="stat.value">{{ stat.value }}</span>{{ stat.suffix }}
          </div>
          <div class="mt-2 text-xs sm:text-sm uppercase tracking-[0.18em] text-paper/45 font-semibold">{{ stat.label }}</div>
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
      <div class="h-px bg-gradient-to-r from-transparent via-white/15 to-transparent mb-6" />
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-paper/40">
        <span class="font-brand font-extrabold text-paper/70 text-base">Mont<span class="text-gradient">o</span>ya</span>
        <span>Adult games are 18+. Play responsibly, drink responsibly, consent always.</span>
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
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { Icon } from "@iconify/vue";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { useAnalytics } from "~/composables/useAnalytics";
import { useGameStore } from "~/stores/game";
import { punchScale } from "~/composables/useGameAnimations";

const { trackPageView, trackGameSelection } = useAnalytics();
const gameStore = useGameStore();

const rootRef = ref(null);
const fanRef = ref(null);
const marqueeARef = ref(null);
const marqueeBRef = ref(null);
const statsRef = ref(null);

const fanCards = [
  { tone: "is-volt", icon: "mdi:dice-5", index: "D" },
  { tone: "is-hot", icon: "mdi:glass-cocktail", index: "S" },
  { tone: "is-hot", icon: "mdi:fire", index: "M" },
  { tone: "is-hot", icon: "mdi:cards-heart", index: "T" },
  { tone: "is-volt", icon: "mdi:incognito", index: "W" },
];

const playModes = [
  {
    to: "/setup",
    title: "Pass & Play",
    badge: "1 phone",
    copy: "One phone goes round the circle. Perfect for the couch.",
    icon: "mdi:cellphone-sound",
    tone: "is-hot",
  },
  {
    to: "/lobby",
    title: "Multiplayer",
    badge: "Everyone's phone",
    copy: "Open a room, share the code, play together live.",
    icon: "mdi:account-group",
    tone: "is-volt",
  },
];

// Same games (and icons) as setup.vue's picker. `online` = also available
// in multiplayer rooms (lobby.vue's list).
const games = [
  { value: "truth-or-dare", name: "Truth or Dare", tag: "Spill a secret or take the dare.", icon: "mdi:cards-heart", family: false, online: true },
  { value: "do-or-drink", name: "Do or Drink", tag: "Do the challenge — or take the sip.", icon: "mdi:glass-cocktail", family: false, online: true },
  { value: "dice-of-desire", name: "Dice of Desire", tag: "Roll it, read it, do it.", icon: "mdi:dice-6", family: false, online: true },
  { value: "never-have-i-ever", name: "Never Have I Ever", tag: "Confessions, one finger at a time.", icon: "mdi:hand-back-right", family: false, online: true },
  { value: "most-likely-to", name: "Most Likely To", tag: "Point fingers. Vote. No take-backs.", icon: "mdi:account-group-outline", family: false, online: true },
  { value: "would-you-rather", name: "Would You Rather", tag: "Two bad options. Defend yours.", icon: "mdi:help-circle", family: false, online: true },
  { value: "imposter", name: "Imposter", tag: "Someone's faking it. Find them.", icon: "mdi:account-question", family: true, online: false },
  { value: "mr-white", name: "Mr. White", tag: "Blend in without knowing the word.", icon: "mdi:incognito", family: true, online: false },
  { value: "charades", name: "Charades", tag: "No words. Just questionable acting.", icon: "mdi:human-handsup", family: true, online: false },
];

const vibeWords = ["No rules", "Spicy mode", "Couples mode", "Bad decisions", "Group chaos", "Zero chill", "Main character energy"];

const steps = [
  { title: "Add the crew", copy: "Type everyone's name. Pair up couples if you dare.", icon: "mdi:account-multiple-plus" },
  { title: "Pick a game", copy: "Nine of them. Keep it friendly or turn up the heat.", icon: "mdi:cards-playing-outline" },
  { title: "Pass the phone", copy: "The app deals, times and keeps score. You just play.", icon: "mdi:cellphone-arrow-down" },
];

const stats = computed(() => [
  { value: games.length, suffix: "", label: "Games" },
  { value: games.filter((g) => g.online).length, suffix: "", label: "Play online" },
  { value: 2, suffix: "", label: "Heat levels" },
  { value: 1, suffix: "", label: "Phone needed" },
]);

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

function runIntro(reduceMotion) {
  const root = rootRef.value;
  const letters = root.querySelectorAll(".wordmark-letter");
  const fades = root.querySelectorAll(".intro-fade");
  const rises = root.querySelectorAll(".intro-rise");
  const cards = root.querySelectorAll(".fan-card");

  if (reduceMotion) {
    gsap.set([letters, fades, rises, cards], { opacity: 1, y: 0, yPercent: 0, rotation: 0, rotateX: 0 });
    return;
  }

  gsap
    .timeline({ defaults: { ease: "expo.out" } })
    .fromTo(
      cards,
      { y: 260, rotation: 0, opacity: 0, scale: 0.7 },
      {
        y: 0,
        opacity: 1,
        scale: 1,
        rotation: (i) => (i - 2) * 11,
        duration: 1.3,
        stagger: { each: 0.07, from: "center" },
      },
      0
    )
    .fromTo(
      letters,
      { yPercent: 115, rotateX: -85, opacity: 0 },
      { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.15, stagger: 0.055 },
      0.25
    )
    .fromTo(fades, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 }, 0.65)
    .fromTo(rises, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.12 }, 0.8)
    .add(() => startIdle(cards), 1.4);
}

function startIdle(cards) {
  // Gentle breathing float on the fan, offset per card.
  cards.forEach((card, i) => {
    gsap.to(card, {
      y: i % 2 ? -10 : -6,
      duration: 2.4 + i * 0.25,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
    });
  });

  // Fan reacts to the pointer — the outer cards travel further (depth).
  if (window.matchMedia("(pointer: fine)").matches && fanRef.value) {
    const slots = fanRef.value.querySelectorAll(".fan-slot");
    const movers = Array.from(slots).map((slot) => ({
      x: gsap.quickTo(slot, "x", { duration: 1, ease: "power3.out" }),
      r: gsap.quickTo(slot, "rotation", { duration: 1, ease: "power3.out" }),
    }));
    onPointer = (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      movers.forEach((m, i) => {
        const depth = (Math.abs(i - 2) + 1) * 0.6;
        m.x(nx * 30 * depth);
        m.r(nx * 6 * depth);
      });
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
  }
}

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
      const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 250, 6);
      loops.forEach((loop) => {
        gsap.to(loop, { timeScale: boost, duration: 0.2, overwrite: true });
        gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.25, ease: "power2.out" });
      });
    },
  });
}

function startCounters(reduceMotion) {
  if (reduceMotion || !statsRef.value) return;
  statsRef.value.querySelectorAll("[data-count]").forEach((el) => {
    const target = Number(el.getAttribute("data-count"));
    const state = { n: 0 };
    el.textContent = "0";
    gsap.to(state, {
      n: target,
      duration: 1.6,
      ease: "power2.out",
      scrollTrigger: { trigger: statsRef.value, start: "top 80%", once: true },
      onUpdate: () => (el.textContent = String(Math.round(state.n))),
    });
  });
}

function startScrollEffects(reduceMotion) {
  if (reduceMotion || !fanRef.value) return;
  // The fan drifts up and spreads as the hero scrolls away.
  gsap.to(fanRef.value, {
    yPercent: -40,
    opacity: 0.2,
    ease: "none",
    scrollTrigger: { trigger: fanRef.value, start: "top 10%", end: "+=500", scrub: true },
  });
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
    startCounters(reduceMotion);
    startScrollEffects(reduceMotion);
  }, rootRef.value);
});

onBeforeUnmount(() => {
  ctx?.revert();
  if (onPointer) window.removeEventListener("pointermove", onPointer);
});
</script>

<style scoped>
/* Hide intro targets until GSAP plays them (avoids a flash of the final
   state on first paint). Reduced-motion users never get them hidden. */
@media (prefers-reduced-motion: no-preference) {
  .wordmark-letter,
  .intro-fade,
  .intro-rise,
  .fan-card {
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

/* ---------- wordmark ---------- */
.wordmark {
  display: flex;
  justify-content: center;
  font-size: clamp(3.6rem, 17vw, 11.5rem);
  font-weight: 800;
  line-height: 0.92;
  letter-spacing: -0.05em;
  perspective: 800px;
}
.wordmark-mask {
  display: inline-block;
  overflow: hidden;
  padding: 0.04em 0.01em 0.08em;
}
.wordmark-letter {
  display: inline-block;
  transform-origin: 50% 100%;
  will-change: transform;
}

/* ---------- card fan ---------- */
.fan {
  position: relative;
  height: clamp(110px, 22vw, 170px);
  margin: 0 auto 0.75rem;
  display: flex;
  justify-content: center;
  pointer-events: none;
}
.fan-slot {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: clamp(64px, 13vw, 104px);
  margin-left: calc(clamp(64px, 13vw, 104px) / -2 + var(--i) * clamp(34px, 7vw, 58px));
}
.fan-card {
  width: 100%;
  transform-origin: 50% 120%;
  border-radius: 14px;
  cursor: default;
  transition: none; /* GSAP owns this element's transform */
}
.fan-card::before {
  inset: 5px;
  border-radius: 10px;
}
.fan-card .card-index {
  font-size: 0.55rem;
}
.fan-card .card-index-tl {
  top: 8px;
  left: 9px;
}
.fan-card .card-index-br {
  bottom: 8px;
  right: 9px;
}

/* ---------- mode CTAs ---------- */
.mode-cta {
  position: relative;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.15rem 1.15rem 1.15rem 1.15rem;
  border-radius: 24px;
  background:
    linear-gradient(165deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02) 50%),
    rgba(22, 19, 33, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.1);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  overflow: hidden;
  transition: border-color 0.3s ease, box-shadow 0.4s ease;
}
@media (min-width: 640px) {
  .mode-cta {
    padding: 1.5rem;
  }
}
.mode-cta.is-hot:hover {
  border-color: rgba(255, 45, 111, 0.6);
  box-shadow: 0 24px 60px -24px rgba(255, 45, 111, 0.6);
}
.mode-cta.is-volt:hover {
  border-color: rgba(255, 181, 71, 0.6);
  box-shadow: 0 24px 60px -24px rgba(255, 181, 71, 0.5);
}
.mode-cta-sheen {
  position: absolute;
  inset: 0;
  background: radial-gradient(380px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.1), transparent 45%);
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
}
.mode-cta:hover .mode-cta-sheen {
  opacity: 1;
}
.mode-cta-icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 18px;
  flex-shrink: 0;
  box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.6);
  transition: transform 0.5s var(--ease-spring);
}
.mode-cta:hover .mode-cta-icon {
  transform: rotate(-8deg) scale(1.06);
}
.mode-cta-arrow {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 999px;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  transition: background-color 0.3s ease, color 0.3s ease;
}
.mode-cta.is-hot:hover .mode-cta-arrow {
  background-image: var(--grad-hot);
  border-color: transparent;
}
.mode-cta.is-volt:hover .mode-cta-arrow {
  background-image: var(--grad-volt);
  border-color: transparent;
  color: var(--color-ink);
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
</style>
