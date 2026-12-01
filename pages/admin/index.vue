<template>
  <div class="pb-6 space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
      <div>
        <div class="eyebrow mb-2">{{ greeting }}</div>
        <h1 class="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1]">Admin <span class="text-gradient">dashboard</span></h1>
        <p class="text-paper/55 text-sm mt-2 flex items-center gap-2 flex-wrap">
          <span class="inline-flex items-center gap-1.5" :class="isConnected ? 'text-aqua' : 'text-volt'">
            <span class="live-dot" :class="{ '!bg-volt': !isConnected }" />
            {{ isConnected ? 'Live updates on' : reconnecting ? 'Reconnecting…' : 'Live updates off — polling' }}
          </span>
          <span v-if="overview" class="text-paper/40">· Updated {{ timeAgo(overview.generatedAt) }}</span>
        </p>
      </div>
      <button class="btn btn-secondary !w-auto !min-h-[42px] text-sm" :disabled="overviewLoading" @click="refreshAll">
        <Icon name="mdi:refresh" class="w-4 h-4" :class="{ 'animate-spin': overviewLoading }" />
        Refresh
      </button>
    </div>

    <!-- Live -->
    <section aria-labelledby="live-heading">
      <h2 id="live-heading" class="sr-only">Live activity</h2>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminStatTile label="Active users" :value="realtimeStats?.totalActiveUsers" hint="On the site now" tone="aqua" icon="mdi:account-multiple" live />
        <AdminStatTile label="In games" :value="realtimeStats?.usersInGames" hint="Playing now" tone="iris" icon="mdi:cards-playing-outline" />
        <AdminStatTile label="Active rooms" :value="realtimeStats?.activeRooms" hint="Multiplayer sessions" tone="hot" icon="mdi:door-open" />
        <AdminStatTile label="Peak users" :value="realtimeStats ? (realtimeStats.peakUsers ?? '—') : undefined" hint="All-time high" tone="volt" icon="mdi:trophy-outline" />
      </div>
    </section>

    <!-- Business -->
    <div v-if="overviewError" class="p-4 rounded-2xl bg-wine/10 border border-wine/35 flex items-center justify-between gap-3">
      <p class="text-wine text-sm">{{ overviewError }}</p>
      <button class="btn btn-danger !w-auto !min-h-[36px] !py-1 text-sm" @click="loadOverview">Retry</button>
    </div>
    <section aria-labelledby="biz-heading">
      <h2 id="biz-heading" class="sr-only">Business summary</h2>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminStatTile
          label="Revenue (30d)"
          :value="overview ? formatKes(overview.payments.revenue30d) : undefined"
          :hint="overview ? `${formatKes(overview.payments.revenueTotal)} all time` : ''"
          tone="volt" icon="mdi:cash-multiple" to="/admin/payments"
        />
        <AdminStatTile
          label="Active passes"
          :value="overview?.payments.activePasses"
          :hint="overview?.payments.pendingPasses ? `${overview.payments.pendingPasses} pending` : 'Multiplayer passes live'"
          tone="aqua" icon="mdi:ticket-confirmation-outline" to="/admin/payments"
        />
        <AdminStatTile
          label="Questions"
          :value="overview?.questions.total"
          :hint="overview?.questions.inactive ? `${overview.questions.inactive} inactive` : 'Across all games'"
          tone="hot" icon="mdi:comment-question-outline" to="/admin/questions"
        />
        <AdminStatTile
          label="Age checks (24h)"
          :value="overview?.ageConfirmations.last24h"
          :hint="overview ? `${overview.ageConfirmations.total.toLocaleString()} all time` : ''"
          tone="iris" icon="mdi:check-decagram-outline"
        />
      </div>
    </section>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
      <!-- Users by page -->
      <section class="card-poster p-4 sm:p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-display text-lg sm:text-xl font-extrabold">Where people are</h2>
          <span class="text-xs text-paper/45">{{ realtimeStats?.totalActiveUsers ?? 0 }} online</span>
        </div>
        <div v-if="pageRows.length" class="space-y-3">
          <div v-for="row in pageRows" :key="row.page" class="space-y-1.5">
            <div class="flex justify-between items-center text-sm gap-3">
              <span class="text-paper/80 font-medium truncate">{{ row.label }}</span>
              <span class="font-display font-bold text-paper bg-white/10 px-2.5 py-0.5 rounded-full">{{ row.count }}</span>
            </div>
            <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div class="h-full rounded-full bg-hot transition-all duration-500" :style="{ width: `${row.pct}%` }" />
            </div>
          </div>
        </div>
        <AdminEmptyState v-else icon="mdi:account-off-outline" text="Nobody is on the site right now." />
      </section>

      <!-- Content by game -->
      <section class="card-poster p-4 sm:p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-display text-lg sm:text-xl font-extrabold">Question library</h2>
          <NuxtLink to="/admin/questions" class="text-xs text-hot hover:underline">Manage →</NuxtLink>
        </div>
        <div v-if="gameRows.length" class="space-y-3">
          <div v-for="row in gameRows" :key="row.key" class="space-y-1.5">
            <div class="flex justify-between items-center text-sm gap-3">
              <span class="text-paper/80 font-medium truncate">{{ row.label }}</span>
              <span class="font-display font-bold text-paper">{{ row.count.toLocaleString() }}</span>
            </div>
            <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div class="h-full rounded-full bg-iris transition-all duration-500" :style="{ width: `${row.pct}%` }" />
            </div>
          </div>
          <p v-if="thinGames.length" class="text-xs text-volt/90 pt-1 flex items-start gap-1.5">
            <Icon name="mdi:alert-outline" class="w-4 h-4 flex-shrink-0" />
            Running low: {{ thinGames.join(', ') }} ({{ '<' }} {{ LOW_THRESHOLD }} questions)
          </p>
        </div>
        <AdminEmptyState v-else-if="!overviewLoading" icon="mdi:database-off-outline" text="No questions yet. Import them from the Questions page." />
      </section>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
      <!-- Games this week -->
      <section class="card-poster p-4 sm:p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-display text-lg sm:text-xl font-extrabold">Games this week</h2>
          <span class="text-xs text-paper/45">Last 7 days</span>
        </div>
        <div class="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
          <div class="rounded-2xl bg-white/5 border border-white/10 p-3 min-w-0">
            <div class="text-[10px] uppercase tracking-[0.14em] text-paper/45 font-semibold truncate">Games</div>
            <div class="font-display text-2xl font-extrabold text-hot">{{ overview?.sessions7d.count ?? '–' }}</div>
          </div>
          <div class="rounded-2xl bg-white/5 border border-white/10 p-3 min-w-0">
            <div class="text-[10px] uppercase tracking-[0.14em] text-paper/45 font-semibold truncate">Avg length</div>
            <div class="font-display text-2xl font-extrabold text-aqua">{{ overview ? `${overview.sessions7d.avgMinutes}m` : '–' }}</div>
          </div>
          <div class="rounded-2xl bg-white/5 border border-white/10 p-3 min-w-0">
            <div class="text-[10px] uppercase tracking-[0.14em] text-paper/45 font-semibold truncate">Cards / game</div>
            <div class="font-display text-2xl font-extrabold text-volt">{{ overview?.sessions7d.avgCards ?? '–' }}</div>
          </div>
        </div>
        <ul v-if="overview?.sessions7d.byGame.length" class="divide-y divide-white/10">
          <li v-for="g in overview.sessions7d.byGame" :key="g.game" class="py-2 flex items-center justify-between gap-3 text-sm">
            <span class="text-paper/80 truncate">{{ slugLabel(g.game) }}</span>
            <span class="text-paper/50 tabular-nums whitespace-nowrap">{{ g.count }} game{{ g.count === 1 ? '' : 's' }} · {{ g.avgMinutes }}m avg</span>
          </li>
        </ul>
        <p v-else-if="overview" class="text-sm text-paper/50 text-center py-3">
          No finished games yet. Games are counted when players leave a game screen.
        </p>
      </section>

      <!-- Player feedback -->
      <section class="card-poster p-4 sm:p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-display text-lg sm:text-xl font-extrabold">Player feedback</h2>
          <NuxtLink to="/admin/questions?status=reported&sort=most-reported" class="text-xs text-hot hover:underline">Review →</NuxtLink>
        </div>
        <div class="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
          <div class="rounded-2xl bg-white/5 border border-white/10 p-3 min-w-0">
            <div class="text-[10px] uppercase tracking-[0.14em] text-paper/45 font-semibold">👍 Likes</div>
            <div class="font-display text-2xl font-extrabold text-aqua">{{ feedback?.summary.upWeek ?? '–' }}</div>
          </div>
          <div class="rounded-2xl bg-white/5 border border-white/10 p-3 min-w-0">
            <div class="text-[10px] uppercase tracking-[0.14em] text-paper/45 font-semibold">👎 Dislikes</div>
            <div class="font-display text-2xl font-extrabold text-volt">{{ feedback?.summary.downWeek ?? '–' }}</div>
          </div>
          <div class="rounded-2xl bg-white/5 border border-white/10 p-3 min-w-0">
            <div class="text-[10px] uppercase tracking-[0.14em] text-paper/45 font-semibold">🚩 Reports</div>
            <div class="font-display text-2xl font-extrabold text-wine">{{ feedback?.summary.reportsWeek ?? '–' }}</div>
          </div>
        </div>
        <ul v-if="feedback?.reports.length" class="divide-y divide-white/10">
          <li v-for="r in feedback.reports" :key="r.id" class="py-2.5">
            <NuxtLink
              :to="{ path: '/admin/questions', query: { status: 'reported', ...(r.questionId ? { q: `#${r.questionId}` } : {}) } }"
              class="block group"
            >
              <span class="block text-sm text-paper/85 line-clamp-1 group-hover:text-paper">{{ r.text }}</span>
              <span class="block text-[11px] text-paper/45 mt-0.5">🚩 {{ REASONS[r.reason] ?? r.reason }} · {{ slugLabel(r.game) }} · {{ timeAgo(r.at) }}</span>
            </NuxtLink>
          </li>
        </ul>
        <p v-else-if="feedback" class="text-sm text-paper/50 text-center py-3">
          No reports. Players rate cards with 👍 👎 🚩 under each card while playing; this week's totals are above.
        </p>
      </section>
    </div>

    <!-- Quick actions -->
    <section aria-labelledby="qa-heading">
      <h2 id="qa-heading" class="font-display text-lg sm:text-xl font-extrabold mb-3">Quick actions</h2>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <NuxtLink
          v-for="a in quickActions"
          :key="a.to"
          :to="a.to"
          class="card-poster p-4 group hover:border-hot/40 transition-colors flex flex-col gap-2"
        >
          <Icon :name="a.icon" class="w-6 h-6 text-hot" />
          <span class="font-display font-extrabold text-paper group-hover:text-hot transition-colors">{{ a.label }}</span>
          <span class="text-paper/50 text-xs">{{ a.hint }}</span>
        </NuxtLink>
      </div>
    </section>

    <!-- Age confirmations -->
    <section class="card-poster p-4 sm:p-5 md:p-6">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 class="font-display text-lg sm:text-xl font-extrabold">Age confirmations (18+)</h2>
          <p class="text-paper/55 text-xs sm:text-sm mt-1">{{ totalConfirmations.toLocaleString() }} total</p>
        </div>
        <button :disabled="confLoading" class="btn btn-secondary !w-auto !min-h-[40px] text-sm" @click="loadConfirmations(1)">
          <Icon name="mdi:refresh" class="w-4 h-4" :class="{ 'animate-spin': confLoading }" />
          Refresh
        </button>
      </div>

      <div v-if="confError" class="mb-4 p-3 bg-wine/10 border border-wine/30 rounded-2xl text-wine text-sm">{{ confError }}</div>

      <div v-if="confLoading && !confirmations.length" class="space-y-2">
        <div v-for="i in 4" :key="i" class="h-14 rounded-2xl bg-white/5 animate-pulse" />
      </div>
      <AdminEmptyState v-else-if="!confError && !confirmations.length" icon="mdi:check-decagram-outline" text="No confirmations yet." />
      <ul v-else class="divide-y divide-white/10 max-h-96 overflow-y-auto -mx-1 px-1">
        <li v-for="c in confirmations" :key="c.id" class="py-3 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-sm text-paper font-semibold">#{{ c.id }} · {{ timeAgo(c.confirmedAt) }}</div>
            <div class="text-xs text-paper/50 truncate" :title="c.userAgent || ''">
              {{ formatDateTime(c.confirmedAt) }}<template v-if="c.ipAddress"> · {{ c.ipAddress }}</template>
              <template v-if="c.userAgent"> · {{ deviceLabel(c.userAgent) }}</template>
            </div>
          </div>
          <span class="text-xs font-display font-bold text-hot bg-hot/10 border border-hot/30 rounded-full px-2 py-0.5 flex-shrink-0">18+</span>
        </li>
      </ul>

      <div v-if="pagination && pagination.totalPages > 1" class="mt-4 flex items-center justify-between gap-3">
        <button class="btn btn-secondary !w-auto !min-h-[40px] text-sm" :disabled="pagination.page <= 1 || confLoading" @click="loadConfirmations(pagination.page - 1)">
          <Icon name="mdi:chevron-left" class="w-4 h-4" /> Prev
        </button>
        <span class="text-paper/60 text-sm">{{ pagination.page }} / {{ pagination.totalPages }}</span>
        <button class="btn btn-secondary !w-auto !min-h-[40px] text-sm" :disabled="pagination.page >= pagination.totalPages || confLoading" @click="loadConfirmations(pagination.page + 1)">
          Next <Icon name="mdi:chevron-right" class="w-4 h-4" />
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useAdminAnalytics } from '~/composables/useAdminAnalytics'
import { adminErrorMessage, adminFetch, formatDateTime, formatKes, timeAgo } from '~/composables/useAdminApi'
import { GAME_LABELS } from '~/utils/adminGames'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Dashboard · Admin' })

interface Overview {
  questions: { total: number; inactive: number; byGame: Record<string, number> }
  payments: { revenueTotal: number; paidCount: number; revenue30d: number; paid30d: number; activePasses: number; pendingPasses: number }
  ageConfirmations: { total: number; last24h: number }
  sessions7d: { count: number; avgMinutes: number; avgCards: number; byGame: { game: string; count: number; avgMinutes: number }[] }
  admins: number
  generatedAt: string
}
interface AgeConfirmation { id: number; ipAddress: string | null; userAgent: string | null; confirmedAt: string }
interface Pagination { page: number; limit: number; total: number; totalPages: number }

const LOW_THRESHOLD = 20
const { realtimeStats, isConnected, reconnecting, fetchStats } = useAdminAnalytics()
const user = useState<{ username: string } | null>('admin-user')

const greeting = computed(() => {
  const h = new Date().getHours()
  const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  const name = user.value?.username?.split('@')[0]
  return name ? `${part}, ${name}` : part
})

// ---- Overview ----
const overview = ref<Overview | null>(null)
const overviewLoading = ref(false)
const overviewError = ref<string | null>(null)

async function loadOverview() {
  overviewLoading.value = true
  overviewError.value = null
  try {
    overview.value = await adminFetch<Overview>('/api/admin/overview')
  } catch (e) {
    overviewError.value = adminErrorMessage(e, 'Failed to load the summary')
  } finally {
    overviewLoading.value = false
  }
}

const pageRows = computed(() => {
  const pages = realtimeStats.value?.usersOnPages ?? {}
  const total = realtimeStats.value?.totalActiveUsers || 1
  return Object.entries(pages)
    .sort((a, b) => b[1] - a[1])
    .map(([page, count]) => ({
      page,
      count,
      label: page === '/' ? 'Home' : page.replace(/^\//, '').replace(/[/-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      pct: Math.min(100, (count / total) * 100)
    }))
})

const gameRows = computed(() => {
  const byGame = overview.value?.questions.byGame ?? {}
  const max = Math.max(1, ...Object.values(byGame))
  return Object.entries(byGame)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => ({ key, count, label: GAME_LABELS[key] ?? key, pct: (count / max) * 100 }))
})
const thinGames = computed(() => gameRows.value.filter((r) => r.count < LOW_THRESHOLD).map((r) => r.label))

const quickActions = [
  { to: '/admin/questions?new=1', label: 'Add question', hint: 'Grow the library', icon: 'mdi:plus-circle-outline' },
  { to: '/admin/analytics', label: 'Analytics', hint: 'Traffic & games', icon: 'mdi:chart-line' },
  { to: '/admin/payments', label: 'Payments', hint: 'M-Pesa passes', icon: 'mdi:cash-multiple' },
  { to: '/admin/account', label: 'Admins', hint: 'Team & password', icon: 'mdi:account-cog-outline' }
]

// ---- Player feedback ----
interface Feedback {
  summary: { up: number; down: number; reports: number; upWeek: number; downWeek: number; reportsWeek: number }
  reports: { id: number; game: string; questionId: number | null; text: string; reason: string; at: string }[]
}
const feedback = ref<Feedback | null>(null)
const REASONS: Record<string, string> = {
  offensive: 'Offensive', 'too-extreme': 'Too extreme', confusing: "Doesn't make sense", duplicate: 'Seen it already', other: 'Other'
}
const slugLabel = (slug: string) => GAME_LABELS[slug.toUpperCase().replace(/-/g, '_')] ?? slug

async function loadFeedback() {
  try {
    feedback.value = await adminFetch<Feedback>('/api/admin/feedback', { query: { limit: 4 } })
  } catch {
    feedback.value = { summary: { up: 0, down: 0, reports: 0, upWeek: 0, downWeek: 0, reportsWeek: 0 }, reports: [] }
  }
}

// ---- Age confirmations ----
const confirmations = ref<AgeConfirmation[]>([])
const totalConfirmations = ref(0)
const pagination = ref<Pagination | null>(null)
const confLoading = ref(false)
const confError = ref<string | null>(null)

async function loadConfirmations(page = 1) {
  confLoading.value = true
  confError.value = null
  try {
    const res = await adminFetch<{ confirmations: AgeConfirmation[]; pagination: Pagination }>(
      '/api/admin/age-confirmations',
      { query: { page: String(page), limit: '20' } }
    )
    confirmations.value = res.confirmations
    pagination.value = res.pagination
    totalConfirmations.value = res.pagination.total
  } catch (e) {
    confError.value = adminErrorMessage(e, 'Failed to load age confirmations')
  } finally {
    confLoading.value = false
  }
}

function deviceLabel(ua: string) {
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other'
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : ''
  return browser ? `${browser} on ${os}` : os
}

function refreshAll() {
  loadOverview()
  loadFeedback()
  loadConfirmations(pagination.value?.page ?? 1)
  fetchStats()
}

onMounted(() => {
  loadOverview()
  loadFeedback()
  loadConfirmations()
})
</script>
