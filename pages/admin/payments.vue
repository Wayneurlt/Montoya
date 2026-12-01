<template>
  <div class="pb-6 space-y-5">
    <div class="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
      <div>
        <div class="eyebrow mb-2">Revenue</div>
        <h1 class="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1]"><span class="text-gradient">Payments</span></h1>
        <p class="text-paper/55 text-sm mt-2">M-Pesa multiplayer passes</p>
      </div>
      <div class="flex gap-2 w-full sm:w-auto">
        <button class="btn btn-secondary flex-1 sm:flex-none sm:!w-auto !min-h-[42px] text-sm" :disabled="loading" @click="load()">
          <Icon name="mdi:refresh" class="w-4 h-4" :class="{ 'animate-spin': loading }" /> Refresh
        </button>
        <button class="btn btn-secondary flex-1 sm:flex-none sm:!w-auto !min-h-[42px] text-sm" :disabled="!items.length" title="Export the rows on this page as CSV" @click="exportCsv">
          <Icon name="mdi:file-delimited-outline" class="w-4 h-4" /> CSV
        </button>
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <AdminStatTile label="Revenue" :value="summary ? formatKes(summary.revenueTotal) : undefined" hint="All completed payments" tone="volt" icon="mdi:cash-multiple" />
      <AdminStatTile label="Live passes" :value="summary?.activeNow" hint="Not yet expired" tone="aqua" icon="mdi:ticket-confirmation-outline" />
      <AdminStatTile label="Pending" :value="summary?.counts.PENDING" hint="Awaiting M-Pesa PIN" tone="iris" icon="mdi:timer-sand" />
      <AdminStatTile label="Failed" :value="summary?.counts.FAILED" :hint="failRate" tone="hot" icon="mdi:close-circle-outline" />
    </div>

    <!-- Filters -->
    <div class="card-poster p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 sm:gap-3">
      <label class="relative">
        <span class="sr-only">Search by phone</span>
        <Icon name="mdi:phone-outline" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-paper/40 pointer-events-none" />
        <input v-model="search" type="search" inputmode="numeric" placeholder="Search phone number…" class="field !pl-10 !min-h-[44px]" />
      </label>
      <div class="flex gap-1 p-1 rounded-2xl bg-white/5 border border-white/10 overflow-x-auto">
        <button
          v-for="s in statusTabs"
          :key="s.value"
          class="flex-1 sm:flex-none px-3 py-1.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors"
          :class="status === s.value ? 'bg-hot/20 text-paper' : 'text-paper/55 hover:text-paper'"
          @click="status = s.value"
        >
          {{ s.label }}
        </button>
      </div>
    </div>

    <div v-if="error" class="p-4 rounded-2xl bg-wine/10 border border-wine/35 flex items-center justify-between gap-3">
      <p class="text-wine text-sm">{{ error }}</p>
      <button class="btn btn-danger !w-auto !min-h-[36px] !py-1 text-sm" @click="load()">Retry</button>
    </div>

    <div class="card-poster overflow-hidden">
      <div v-if="loading && !items.length" class="p-4 space-y-2">
        <div v-for="i in 6" :key="i" class="h-14 rounded-xl bg-white/5 animate-pulse" />
      </div>
      <AdminEmptyState v-else-if="!items.length" icon="mdi:cash-remove" :text="search || status ? 'No payments match.' : 'No payments yet.'" />

      <template v-else>
        <table class="hidden md:table w-full text-sm">
          <thead class="bg-white/5 border-b border-white/10">
            <tr class="[&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-display [&_th]:text-[11px] [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-paper/50">
              <th>Phone</th><th>Amount</th><th>Status</th><th>Created</th><th>Expires</th><th>Reference</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10">
            <tr v-for="p in items" :key="p.id" class="hover:bg-white/5">
              <td class="px-4 py-3 font-mono text-paper/90">{{ formatPhone(p.phoneNumber) }}</td>
              <td class="px-4 py-3 font-semibold tabular-nums">{{ formatKes(p.amount) }}</td>
              <td class="px-4 py-3"><PaymentBadge :p="p" /></td>
              <td class="px-4 py-3 text-paper/65 whitespace-nowrap" :title="formatDateTime(p.createdAt)">{{ timeAgo(p.createdAt) }}</td>
              <td class="px-4 py-3 text-paper/65 whitespace-nowrap" :title="formatDateTime(p.expiresAt)">{{ p.expiresAt ? timeAgo(p.expiresAt) : '—' }}</td>
              <td class="px-4 py-3">
                <button class="font-mono text-xs text-paper/50 hover:text-paper inline-flex items-center gap-1" :title="`Copy ${p.apiRef}`" @click="copy(p.apiRef)">
                  {{ p.apiRef.slice(0, 10) }}… <Icon name="mdi:content-copy" class="w-3 h-3" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <ul class="md:hidden divide-y divide-white/10">
          <li v-for="p in items" :key="p.id" class="p-3 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="font-mono text-sm text-paper/90">{{ formatPhone(p.phoneNumber) }}</div>
              <div class="text-[11px] text-paper/50 mt-0.5">
                {{ formatDateTime(p.createdAt) }}<template v-if="p.isLive"> · expires {{ timeAgo(p.expiresAt) }}</template>
              </div>
            </div>
            <div class="text-right flex-shrink-0">
              <div class="font-semibold text-sm tabular-nums">{{ formatKes(p.amount) }}</div>
              <PaymentBadge :p="p" class="mt-1" />
            </div>
          </li>
        </ul>
      </template>

      <div v-if="pagination && pagination.total > 0" class="px-4 py-3 bg-white/5 border-t border-white/10 flex items-center justify-between gap-3">
        <span class="text-sm text-paper/55">{{ pagination.total.toLocaleString() }} payment{{ pagination.total === 1 ? '' : 's' }}</span>
        <div class="flex items-center gap-2">
          <button class="btn btn-secondary !w-auto !min-h-[36px] !py-1 text-sm" :disabled="page <= 1 || loading" @click="page--">
            <Icon name="mdi:chevron-left" class="w-4 h-4" />
          </button>
          <span class="text-sm text-paper/65 tabular-nums">{{ page }} / {{ pagination.totalPages }}</span>
          <button class="btn btn-secondary !w-auto !min-h-[36px] !py-1 text-sm" :disabled="page >= pagination.totalPages || loading" @click="page++">
            <Icon name="mdi:chevron-right" class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { adminErrorMessage, adminFetch, adminToast, formatDateTime, formatKes, timeAgo } from '~/composables/useAdminApi'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Payments · Admin' })

interface Payment {
  id: number
  phoneNumber: string
  apiRef: string
  invoiceId: string | null
  status: 'PENDING' | 'ACTIVE' | 'FAILED'
  amount: number
  expiresAt: string | null
  createdAt: string
  isLive: boolean
}
interface Summary { counts: Record<'PENDING' | 'ACTIVE' | 'FAILED', number>; revenueTotal: number; activeNow: number }

const PaymentBadge = defineComponent({
  props: { p: { type: Object as PropType<Payment>, required: true } },
  setup(props) {
    return () => {
      const { status, isLive } = props.p
      const [label, cls] =
        status === 'ACTIVE'
          ? isLive ? ['Live', 'bg-aqua/10 border-aqua/30 text-aqua'] : ['Expired', 'bg-white/5 border-white/15 text-paper/55']
          : status === 'PENDING' ? ['Pending', 'bg-iris/10 border-iris/30 text-iris'] : ['Failed', 'bg-wine/10 border-wine/30 text-wine']
      return h('span', { class: `inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}` }, label)
    }
  }
})

const statusTabs = [
  { value: '', label: 'All' },
  { value: 'ACTIVE', label: 'Paid' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'FAILED', label: 'Failed' }
]

const items = ref<Payment[]>([])
const summary = ref<Summary | null>(null)
const pagination = ref<{ page: number; total: number; totalPages: number } | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const page = ref(1)
const status = ref('')
const search = ref('')

const failRate = computed(() => {
  if (!summary.value) return ''
  const { ACTIVE, FAILED } = summary.value.counts
  const done = ACTIVE + FAILED
  return done ? `${Math.round((FAILED / done) * 100)}% of attempts` : 'No attempts yet'
})

let requestId = 0
async function load() {
  const id = ++requestId
  loading.value = true
  error.value = null
  try {
    const res = await adminFetch<{ items: Payment[]; summary: Summary; pagination: { page: number; total: number; totalPages: number } }>(
      '/api/admin/payments',
      { query: { page: page.value, limit: 25, status: status.value || undefined, search: search.value || undefined } }
    )
    if (id !== requestId) return // a newer request superseded this one
    items.value = res.items
    summary.value = res.summary
    pagination.value = res.pagination
  } catch (e) {
    if (id === requestId) error.value = adminErrorMessage(e, 'Failed to load payments')
  } finally {
    if (id === requestId) loading.value = false
  }
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { page.value === 1 ? load() : (page.value = 1) }, 300)
})
watch(status, () => { page.value === 1 ? load() : (page.value = 1) })
watch(page, () => load())

function formatPhone(raw: string) {
  const m = raw.match(/^254(\d{3})(\d{3})(\d{3})$/)
  return m ? `+254 ${m[1]} ${m[2]} ${m[3]}` : raw
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    adminToast.success('Reference copied')
  } catch {
    adminToast.error('Could not copy')
  }
}

function exportCsv() {
  const header = ['id', 'phone', 'amount', 'status', 'created_at', 'expires_at', 'api_ref', 'invoice_id']
  const rows = items.value.map((p) => [p.id, p.phoneNumber, p.amount, p.status, p.createdAt, p.expiresAt ?? '', p.apiRef, p.invoiceId ?? ''])
  const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `payments-page${page.value}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

onMounted(load)
onBeforeUnmount(() => clearTimeout(searchTimer))
</script>
