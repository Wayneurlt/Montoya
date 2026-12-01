<template>
  <header class="admin-header sticky top-0 z-40 glass !border-x-0 !border-t-0 pt-[env(safe-area-inset-top)]">
    <div class="flex items-center justify-between gap-3 h-14 md:h-16 px-4 md:px-6 lg:px-8">
      <!-- Left: brand on phones, breadcrumb everywhere -->
      <div class="flex items-center gap-3 min-w-0">
        <NuxtLink to="/admin" class="md:hidden flex-shrink-0" aria-label="Admin home">
          <span class="grid place-items-center w-9 h-9 rounded-xl bg-hot/15 text-hot">
            <Icon name="mdi:shield-crown" class="w-5 h-5" />
          </span>
        </NuxtLink>
        <nav aria-label="Breadcrumb" class="min-w-0">
          <ol class="flex items-center gap-1.5 text-sm min-w-0">
            <li class="hidden sm:block">
              <NuxtLink to="/admin" class="text-paper/45 hover:text-paper transition-colors">Admin</NuxtLink>
            </li>
            <li class="hidden sm:block text-paper/25" aria-hidden="true">/</li>
            <li class="font-display font-extrabold text-paper truncate" aria-current="page">{{ title }}</li>
          </ol>
        </nav>
      </div>

      <!-- Right: actions -->
      <div class="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
        <!-- Reports bell -->
        <div ref="bellRoot" class="relative">
          <button
            type="button"
            class="hdr-btn relative"
            :aria-expanded="openMenu === 'reports'"
            :aria-label="reportsWeek ? `${reportsWeek} card reports this week` : 'Card reports'"
            @click="toggle('reports')"
          >
            <Icon name="mdi:bell-outline" class="w-5 h-5" />
            <span
              v-if="unseen > 0"
              class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-hot text-white text-[10px] font-bold grid place-items-center shadow-[var(--glow-hot)]"
            >
              {{ unseen > 9 ? '9+' : unseen }}
            </span>
          </button>
          <Transition name="hdr-pop">
            <div v-if="openMenu === 'reports'" class="hdr-menu w-[min(22rem,calc(100vw-2rem))] right-0">
              <div class="flex items-center justify-between px-4 pt-3 pb-2">
                <p class="font-display font-extrabold text-sm">Reported cards</p>
                <span class="text-[11px] text-paper/45">{{ reportsWeek }} this week</span>
              </div>
              <div v-if="reportsError" class="px-4 pb-4 text-sm text-wine">{{ reportsError }}</div>
              <p v-else-if="!reports.length" class="px-4 pb-5 pt-2 text-sm text-paper/50 text-center">
                No reports yet. Players can flag cards with 🚩 while playing.
              </p>
              <ul v-else class="max-h-80 overflow-y-auto pb-1">
                <li v-for="r in reports" :key="r.id">
                  <NuxtLink
                    :to="reportLink(r)"
                    class="flex gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors"
                    @click="openMenu = null"
                  >
                    <span class="mt-0.5 w-7 h-7 rounded-full bg-wine/15 text-wine grid place-items-center flex-shrink-0">
                      <Icon name="mdi:flag-outline" class="w-4 h-4" />
                    </span>
                    <span class="min-w-0">
                      <span class="block text-sm text-paper/90 line-clamp-2">{{ r.text }}</span>
                      <span class="block text-[11px] text-paper/45 mt-0.5">
                        {{ REASON_LABELS[r.reason] ?? r.reason }} · {{ gameLabel(r.game) }} · {{ timeAgo(r.at) }}
                      </span>
                    </span>
                  </NuxtLink>
                </li>
              </ul>
              <NuxtLink
                to="/admin/questions?status=reported&sort=most-reported"
                class="block text-center text-xs font-semibold text-hot border-t border-white/10 py-2.5 hover:bg-white/5"
                @click="openMenu = null"
              >
                Review all reported cards →
              </NuxtLink>
            </div>
          </Transition>
        </div>

        <NuxtLink to="/" class="hdr-btn hidden sm:grid" title="View site" aria-label="View site">
          <Icon name="mdi:open-in-new" class="w-5 h-5" />
        </NuxtLink>

        <!-- Account menu -->
        <div ref="userRoot" class="relative">
          <button
            type="button"
            class="flex items-center gap-2 rounded-full pl-1 pr-1 sm:pr-3 py-1 hover:bg-white/5 transition-colors"
            :aria-expanded="openMenu === 'user'"
            aria-label="Account menu"
            @click="toggle('user')"
          >
            <span class="w-8 h-8 rounded-full bg-hot/20 text-hot grid place-items-center font-display font-extrabold uppercase text-sm">
              {{ (user?.username || 'A').charAt(0) }}
            </span>
            <span class="hidden lg:block text-sm font-semibold max-w-[12rem] truncate">{{ user?.username }}</span>
            <Icon name="mdi:chevron-down" class="hidden sm:block w-4 h-4 text-paper/50" />
          </button>
          <Transition name="hdr-pop">
            <div v-if="openMenu === 'user'" class="hdr-menu w-60 right-0 py-1.5">
              <div class="px-4 py-2 border-b border-white/10 mb-1">
                <p class="text-[11px] text-paper/45">Signed in as</p>
                <p class="text-sm font-semibold truncate" :title="user?.username">{{ user?.username }}</p>
              </div>
              <NuxtLink to="/admin/account" class="hdr-item" @click="openMenu = null">
                <Icon name="mdi:account-cog-outline" class="w-4 h-4" /> Account &amp; admins
              </NuxtLink>
              <NuxtLink to="/" class="hdr-item sm:hidden" @click="openMenu = null">
                <Icon name="mdi:open-in-new" class="w-4 h-4" /> View site
              </NuxtLink>
              <button type="button" class="hdr-item w-full !text-wine" :disabled="loggingOut" @click="emit('logout')">
                <Icon :name="loggingOut ? 'mdi:loading' : 'mdi:logout'" class="w-4 h-4" :class="{ 'animate-spin': loggingOut }" />
                Sign out
              </button>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { adminFetch, timeAgo } from '~/composables/useAdminApi'
import { GAME_LABELS } from '~/utils/adminGames'

defineProps<{
  title: string
  user: { username: string } | null
  loggingOut?: boolean
}>()
const emit = defineEmits<{ logout: [] }>()

interface Report { id: number; game: string; questionId: number | null; source: string | null; text: string; reason: string; at: string }

const REASON_LABELS: Record<string, string> = {
  offensive: 'Offensive',
  'too-extreme': 'Too extreme',
  confusing: "Doesn't make sense",
  duplicate: 'Seen it already',
  other: 'Other'
}
const SLUG_TO_TYPE: Record<string, string> = {
  'truth-or-dare': 'TRUTH_OR_DARE',
  'do-or-drink': 'DO_OR_DRINK',
  'never-have-i-ever': 'NEVER_HAVE_I_EVER',
  'most-likely-to': 'MOST_LIKELY_TO',
  'would-you-rather': 'WOULD_YOU_RATHER'
}
const SEEN_KEY = 'montoya_admin_reports_seen'

const openMenu = ref<'reports' | 'user' | null>(null)
const bellRoot = ref<HTMLElement | null>(null)
const userRoot = ref<HTMLElement | null>(null)
const reports = ref<Report[]>([])
const reportsWeek = ref(0)
const reportsError = ref<string | null>(null)
const lastSeen = ref(0)

const unseen = computed(() => reports.value.filter((r) => new Date(r.at).getTime() > lastSeen.value).length)
const gameLabel = (slug: string) => GAME_LABELS[SLUG_TO_TYPE[slug]] ?? slug

function reportLink(r: Report) {
  const query: Record<string, string> = { status: 'reported' }
  if (r.questionId) query.q = `#${r.questionId}`
  if (SLUG_TO_TYPE[r.game]) query.game = SLUG_TO_TYPE[r.game]
  return { path: '/admin/questions', query }
}

function toggle(menu: 'reports' | 'user') {
  openMenu.value = openMenu.value === menu ? null : menu
  if (openMenu.value === 'reports') {
    loadReports()
    lastSeen.value = Date.now()
    try { localStorage.setItem(SEEN_KEY, String(lastSeen.value)) } catch { /* ignore */ }
  }
}

let inFlight = false
async function loadReports() {
  if (inFlight) return
  inFlight = true
  try {
    const res = await adminFetch<{ summary: { reportsWeek: number }; reports: Report[] }>('/api/admin/feedback', { query: { limit: 8 } })
    reports.value = res.reports
    reportsWeek.value = res.summary.reportsWeek
    reportsError.value = null
  } catch {
    reportsError.value = 'Could not load reports.'
  } finally {
    inFlight = false
  }
}

function onDocClick(e: MouseEvent) {
  const t = e.target as Node
  if (openMenu.value === 'reports' && bellRoot.value?.contains(t)) return
  if (openMenu.value === 'user' && userRoot.value?.contains(t)) return
  openMenu.value = null
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') openMenu.value = null
}

const route = useRoute()
watch(() => route.fullPath, () => { openMenu.value = null })

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  try { lastSeen.value = Number(localStorage.getItem(SEEN_KEY)) || 0 } catch { /* ignore */ }
  loadReports()
  timer = setInterval(() => { if (document.visibilityState === 'visible') loadReports() }, 60_000)
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>

<style scoped>
.hdr-btn {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 999px;
  color: rgba(247, 243, 255, 0.7);
  transition: background 0.2s ease, color 0.2s ease;
}
.hdr-btn:hover { background: rgba(255, 255, 255, 0.07); color: var(--color-paper); }
.hdr-menu {
  position: absolute;
  top: calc(100% + 0.5rem);
  border-radius: 18px;
  background: #16131f;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 24px 60px -16px rgba(0, 0, 0, 0.85);
  overflow: hidden;
}
.hdr-item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 1rem;
  font-size: 0.875rem;
  color: rgba(247, 243, 255, 0.85);
  transition: background 0.15s ease;
}
.hdr-item:hover { background: rgba(255, 255, 255, 0.06); }
.hdr-pop-enter-active, .hdr-pop-leave-active { transition: opacity 0.15s ease, translate 0.2s ease; }
.hdr-pop-enter-from, .hdr-pop-leave-to { opacity: 0; translate: 0 -4px; }
</style>
