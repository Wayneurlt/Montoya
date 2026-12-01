<template>
  <div class="pb-6 space-y-5">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
      <div>
        <div class="eyebrow mb-2">Content</div>
        <h1 class="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1]">Manage <span class="text-gradient">questions</span></h1>
        <p class="text-paper/55 text-sm mt-2">
          <template v-if="loading && !questions.length">Loading…</template>
          <template v-else>
            {{ questions.length.toLocaleString() }} questions · {{ inactiveCount }} inactive
            <button v-if="reportedCount" class="text-wine hover:underline" @click="filters.status = 'reported'; filters.sort = 'most-reported'">
              · 🚩 {{ reportedCount }} reported
            </button>
          </template>
        </p>
      </div>
      <div class="grid grid-cols-3 sm:flex gap-2 w-full sm:w-auto">
        <button class="btn btn-secondary sm:!w-auto !min-h-[42px] text-sm" :disabled="importing" @click="importAll">
          <Icon name="mdi:database-import-outline" class="w-4 h-4" :class="{ 'animate-pulse': importing }" />
          Import
        </button>
        <button class="btn btn-secondary sm:!w-auto !min-h-[42px] text-sm" :disabled="exporting" @click="exportQuestions">
          <Icon name="mdi:download" class="w-4 h-4" :class="{ 'animate-pulse': exporting }" />
          Export
        </button>
        <button class="btn btn-primary sm:!w-auto !min-h-[42px] text-sm" @click="openEditor()">
          <Icon name="mdi:plus" class="w-4 h-4" />
          Add
        </button>
      </div>
    </div>

    <!-- Game chips -->
    <div class="flex gap-2 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 pb-1 [scrollbar-width:none]">
      <button
        v-for="chip in gameChips"
        :key="chip.value"
        class="flex-shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors"
        :class="filters.game === chip.value ? 'bg-hot/15 border-hot/50 text-paper' : 'bg-white/5 border-white/10 text-paper/65 hover:text-paper'"
        @click="filters.game = chip.value"
      >
        <span v-if="chip.icon">{{ chip.icon }}</span>
        {{ chip.label }}
        <span class="text-xs text-paper/45">{{ chip.count }}</span>
      </button>
    </div>

    <!-- Filters -->
    <div class="card-poster p-3 sm:p-4">
      <div class="grid grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto] gap-2 sm:gap-3">
        <label class="relative col-span-2 lg:col-span-1">
          <span class="sr-only">Search</span>
          <Icon name="mdi:magnify" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-paper/40 pointer-events-none" />
          <input v-model="filters.search" type="search" placeholder="Search text or #id…" class="field !pl-10 !min-h-[44px]" />
        </label>
        <select v-model="filters.intensity" class="field !min-h-[44px] !py-2 text-sm [color-scheme:dark]" aria-label="Intensity">
          <option value="">Any intensity</option>
          <option v-for="i in INTENSITY" :key="i.level" :value="String(i.level)">{{ i.emoji }} {{ i.level }} · {{ i.label }}</option>
        </select>
        <select v-model="filters.status" class="field !min-h-[44px] !py-2 text-sm [color-scheme:dark]" aria-label="Status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="reported">🚩 Reported</option>
          <option value="disliked">👎 More dislikes than likes</option>
        </select>
        <select v-model="filters.sort" class="field !min-h-[44px] !py-2 text-sm [color-scheme:dark] col-span-2 lg:col-span-1" aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="most-used">Most played</option>
          <option value="least-used">Least played</option>
          <option value="intensity">Intensity</option>
          <option value="most-reported">Most reported</option>
          <option value="lowest-rated">Lowest rated</option>
          <option value="top-rated">Top rated</option>
        </select>
      </div>
      <div v-if="hasFilters" class="mt-3 flex items-center justify-between text-xs text-paper/55">
        <span>{{ filtered.length.toLocaleString() }} match{{ filtered.length === 1 ? '' : 'es' }}</span>
        <button class="text-hot hover:underline" @click="clearFilters">Clear filters</button>
      </div>
    </div>

    <!-- Bulk bar -->
    <Transition name="fade">
      <div v-if="selected.size" class="sticky top-16 md:top-[4.75rem] z-20 card-poster glass p-3 flex flex-wrap items-center gap-2 justify-between">
        <span class="text-sm font-semibold">{{ selected.size }} selected</span>
        <div class="flex flex-wrap gap-2">
          <button v-if="selectedGroupCount" class="btn btn-secondary !w-auto !min-h-[36px] !py-1 text-sm" :disabled="bulkBusy" @click="bulkSetActive(true)">Activate</button>
          <button v-if="selectedGroupCount" class="btn btn-secondary !w-auto !min-h-[36px] !py-1 text-sm" :disabled="bulkBusy" @click="bulkSetActive(false)">Deactivate</button>
          <button class="btn btn-danger !w-auto !min-h-[36px] !py-1 text-sm" :disabled="bulkBusy" @click="bulkDelete">
            <Icon name="mdi:delete-outline" class="w-4 h-4" /> Delete
          </button>
          <button class="btn btn-ghost !w-auto !min-h-[36px] !py-1 text-sm" :disabled="bulkBusy" @click="selected.clear()">Cancel</button>
        </div>
      </div>
    </Transition>

    <!-- Load error -->
    <div v-if="loadError" class="p-4 rounded-2xl bg-wine/10 border border-wine/35 flex items-center justify-between gap-3">
      <p class="text-wine text-sm">{{ loadError }}</p>
      <button class="btn btn-danger !w-auto !min-h-[36px] !py-1 text-sm" @click="loadQuestions">Retry</button>
    </div>

    <!-- List -->
    <div class="card-poster overflow-hidden">
      <div v-if="loading && !questions.length" class="p-4 space-y-2">
        <div v-for="i in 6" :key="i" class="h-14 rounded-xl bg-white/5 animate-pulse" />
      </div>

      <AdminEmptyState
        v-else-if="!paged.length"
        :icon="questions.length ? 'mdi:filter-off-outline' : 'mdi:comment-question-outline'"
        :text="questions.length ? 'No questions match these filters.' : 'No questions yet.'"
      >
        <button v-if="hasFilters" class="btn btn-secondary !w-auto !min-h-[40px] text-sm mx-auto" @click="clearFilters">Clear filters</button>
        <button v-else-if="!questions.length" class="btn btn-primary !w-auto !min-h-[40px] text-sm mx-auto" @click="importAll">Import starter questions</button>
      </AdminEmptyState>

      <template v-else>
        <!-- Desktop table -->
        <table class="hidden md:table w-full">
          <thead class="bg-white/5 border-b border-white/10">
            <tr class="[&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-display [&_th]:text-[11px] [&_th]:font-bold [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-paper/50">
              <th class="w-10">
                <input type="checkbox" class="w-4 h-4" :checked="allPageSelected" :indeterminate.prop="somePageSelected" aria-label="Select page" @change="togglePage" />
              </th>
              <th>Question</th>
              <th>Game</th>
              <th>Level</th>
              <th class="text-right">Played</th>
              <th class="text-right" title="Player ratings: likes / dislikes / reports">Rating</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10">
            <tr v-for="q in paged" :key="keyOf(q)" class="hover:bg-white/5" :class="{ 'opacity-60': !q.isActive }">
              <td class="px-4 py-3">
                <input type="checkbox" class="w-4 h-4" :checked="selected.has(keyOf(q))" :aria-label="`Select #${q.id}`" @change="toggle(q)" />
              </td>
              <td class="px-4 py-3 text-sm text-paper/90 max-w-md">
                <div class="line-clamp-2" :title="q.text">{{ q.text }}</div>
                <div class="text-[11px] text-paper/40 mt-0.5">#{{ q.id }}<template v-if="q.drinkAmount"> · 🍺 {{ q.drinkAmount }}</template></div>
              </td>
              <td class="px-4 py-3 text-sm text-paper/70 whitespace-nowrap">
                {{ GAME_ICONS[q.gameType] }} {{ GAME_LABELS[q.gameType] ?? q.gameType }}
                <span v-if="q.type === 'TRUTH' || q.type === 'DARE'" class="text-paper/45 text-xs"> · {{ q.type.toLowerCase() }}</span>
              </td>
              <td class="px-4 py-3 text-sm whitespace-nowrap" :title="intensityOf(q.intensity).label">{{ intensityOf(q.intensity).emoji }} {{ q.intensity }}</td>
              <td class="px-4 py-3 text-sm text-right text-paper/65 tabular-nums">{{ q.timesUsed ?? 0 }}</td>
              <td class="px-4 py-3 text-xs text-right tabular-nums whitespace-nowrap">
                <span v-if="!q.upvotes && !q.downvotes && !q.reports" class="text-paper/30">—</span>
                <template v-else>
                  <span class="text-aqua" :title="`${q.upvotes} likes`">👍{{ q.upvotes }}</span>
                  <span class="text-volt ml-2" :title="`${q.downvotes} dislikes`">👎{{ q.downvotes }}</span>
                  <span v-if="q.reports" class="ml-2 rounded-full bg-wine/15 text-wine px-1.5 py-0.5 font-semibold" :title="`${q.reports} reports`">🚩{{ q.reports }}</span>
                </template>
              </td>
              <td class="px-4 py-3 text-sm">
                <button
                  v-if="q.source === 'group'"
                  class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border transition-colors disabled:opacity-50"
                  :class="q.isActive ? 'bg-aqua/10 border-aqua/30 text-aqua' : 'bg-white/5 border-white/15 text-paper/55'"
                  :disabled="busy.has(keyOf(q))"
                  :title="q.isActive ? 'Click to deactivate' : 'Click to activate'"
                  @click="toggleActive(q)"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="q.isActive ? 'bg-aqua' : 'bg-paper/40'" />
                  {{ q.isActive ? 'Active' : 'Inactive' }}
                </button>
                <span v-else class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-aqua/10 border border-aqua/30 text-aqua">
                  <span class="w-1.5 h-1.5 rounded-full bg-aqua" /> Active
                </span>
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <button class="p-2 rounded-lg text-paper/60 hover:text-paper hover:bg-white/10" :aria-label="`Edit #${q.id}`" @click="openEditor(q)">
                  <Icon name="mdi:pencil-outline" class="w-4 h-4" />
                </button>
                <button class="p-2 rounded-lg text-paper/60 hover:text-wine hover:bg-wine/10 disabled:opacity-40" :disabled="busy.has(keyOf(q))" :aria-label="`Delete #${q.id}`" @click="deleteOne(q)">
                  <Icon name="mdi:delete-outline" class="w-4 h-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Mobile cards -->
        <ul class="md:hidden divide-y divide-white/10">
          <li v-for="q in paged" :key="keyOf(q)" class="p-3 flex gap-3" :class="{ 'opacity-60': !q.isActive }">
            <input type="checkbox" class="w-5 h-5 mt-0.5 flex-shrink-0" :checked="selected.has(keyOf(q))" :aria-label="`Select #${q.id}`" @change="toggle(q)" />
            <div class="min-w-0 flex-1" @click="openEditor(q)">
              <p class="text-sm text-paper/90 line-clamp-3">{{ q.text }}</p>
              <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-[11px] text-paper/50">
                <span>{{ GAME_ICONS[q.gameType] }} {{ GAME_LABELS[q.gameType] ?? q.gameType }}</span>
                <span v-if="q.type === 'TRUTH' || q.type === 'DARE'">· {{ q.type.toLowerCase() }}</span>
                <span>· {{ intensityOf(q.intensity).emoji }} {{ q.intensity }}</span>
                <span>· played {{ q.timesUsed ?? 0 }}×</span>
                <span v-if="q.upvotes || q.downvotes">· 👍{{ q.upvotes }} 👎{{ q.downvotes }}</span>
                <span v-if="q.reports" class="text-wine font-semibold">· 🚩{{ q.reports }} reported</span>
                <span v-if="!q.isActive" class="text-volt">· inactive</span>
              </div>
            </div>
            <div class="flex flex-col gap-1 flex-shrink-0">
              <button
                v-if="q.source === 'group'"
                class="p-2 rounded-lg text-paper/60 active:bg-white/10"
                :disabled="busy.has(keyOf(q))"
                :aria-label="q.isActive ? 'Deactivate' : 'Activate'"
                @click="toggleActive(q)"
              >
                <Icon :name="q.isActive ? 'mdi:eye-outline' : 'mdi:eye-off-outline'" class="w-5 h-5" />
              </button>
              <button class="p-2 rounded-lg text-paper/60 active:bg-wine/10 active:text-wine" :disabled="busy.has(keyOf(q))" aria-label="Delete" @click="deleteOne(q)">
                <Icon name="mdi:delete-outline" class="w-5 h-5" />
              </button>
            </div>
          </li>
        </ul>
      </template>

      <!-- Pagination -->
      <div v-if="filtered.length > 0" class="px-4 py-3 bg-white/5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div class="text-sm text-paper/55 flex items-center gap-3">
          <span>{{ startIndex + 1 }}–{{ endIndex }} of {{ filtered.length.toLocaleString() }}</span>
          <select v-model.number="pageSize" class="field !w-auto !min-h-[32px] !py-0.5 !px-2 text-xs [color-scheme:dark]" aria-label="Rows per page">
            <option :value="20">20 / page</option>
            <option :value="50">50 / page</option>
            <option :value="100">100 / page</option>
          </select>
        </div>
        <div class="flex items-center gap-2">
          <button class="btn btn-secondary !w-auto !min-h-[36px] !py-1 text-sm" :disabled="currentPage <= 1" @click="currentPage--">
            <Icon name="mdi:chevron-left" class="w-4 h-4" />
          </button>
          <span class="text-sm text-paper/65 tabular-nums">{{ currentPage }} / {{ totalPages }}</span>
          <button class="btn btn-secondary !w-auto !min-h-[36px] !py-1 text-sm" :disabled="currentPage >= totalPages" @click="currentPage++">
            <Icon name="mdi:chevron-right" class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- Editor sheet -->
    <Teleport to="body">
      <Transition name="sheet">
        <div v-if="editor.open" class="fixed inset-0 z-[60] flex items-end md:items-center justify-center md:p-6" @keydown.esc="closeEditor()">
          <div class="absolute inset-0 bg-ink/75 backdrop-blur-sm" @click="closeEditor()" />
          <form
            class="sheet-panel relative w-full md:max-w-2xl max-h-[92vh] md:max-h-[88vh] overflow-y-auto bg-card-solid border border-white/10 rounded-t-3xl md:rounded-3xl p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="editor-title"
            @submit.prevent="save(false)"
          >
            <div class="md:hidden mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-white/20" />
            <div class="flex items-start justify-between gap-3 mb-5">
              <div>
                <h2 id="editor-title" class="font-display text-xl font-extrabold">{{ editor.original ? `Edit question #${editor.original.id}` : 'New question' }}</h2>
                <p class="text-paper/50 text-xs mt-1">{{ editor.original ? 'Game can’t be changed after creation.' : 'Pick a game, set the level and write the prompt.' }}</p>
              </div>
              <button type="button" class="p-2 -m-2 rounded-lg text-paper/60 hover:text-paper" aria-label="Close" @click="closeEditor()">
                <Icon name="mdi:close" class="w-5 h-5" />
              </button>
            </div>

            <div class="space-y-5">
              <!-- Game -->
              <fieldset>
                <legend class="field-label">Game <span class="text-wine">*</span></legend>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    v-for="g in editableGames"
                    :key="g"
                    type="button"
                    class="rounded-2xl border px-3 py-2.5 text-sm text-left flex items-center gap-2 transition-colors disabled:cursor-not-allowed"
                    :class="form.gameType === g ? 'bg-hot/15 border-hot/50 text-paper' : 'bg-white/5 border-white/10 text-paper/65 hover:text-paper disabled:opacity-40 disabled:hover:text-paper/65'"
                    :disabled="!!editor.original && form.gameType !== g"
                    @click="setGame(g)"
                  >
                    <span class="text-lg">{{ GAME_ICONS[g] }}</span>
                    <span class="font-semibold leading-tight">{{ GAME_LABELS[g] }}</span>
                  </button>
                </div>
              </fieldset>

              <!-- Truth/Dare -->
              <fieldset v-if="form.gameType === 'TRUTH_OR_DARE'">
                <legend class="field-label">Type <span class="text-wine">*</span></legend>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    v-for="t in ['TRUTH', 'DARE']"
                    :key="t"
                    type="button"
                    class="rounded-2xl border px-3 py-2.5 text-sm font-semibold transition-colors"
                    :class="form.type === t ? 'bg-hot/15 border-hot/50 text-paper' : 'bg-white/5 border-white/10 text-paper/65 hover:text-paper'"
                    @click="form.type = t"
                  >
                    {{ t === 'TRUTH' ? '🎯 Truth' : '⚡ Dare' }}
                  </button>
                </div>
              </fieldset>

              <!-- Intensity -->
              <fieldset>
                <legend class="field-label">Intensity <span class="text-wine">*</span></legend>
                <div class="grid grid-cols-5 gap-2">
                  <button
                    v-for="i in INTENSITY"
                    :key="i.level"
                    type="button"
                    class="rounded-2xl border py-2 flex flex-col items-center gap-0.5 transition-colors"
                    :class="form.intensity === i.level ? 'bg-hot/15 border-hot/50 text-paper' : 'bg-white/5 border-white/10 text-paper/60 hover:text-paper'"
                    :aria-label="`Level ${i.level}, ${i.label}`"
                    @click="form.intensity = i.level"
                  >
                    <span class="text-lg">{{ i.emoji }}</span>
                    <span class="text-[11px] font-semibold">{{ i.level }}</span>
                  </button>
                </div>
                <p class="text-xs text-paper/50 mt-2">
                  <strong class="text-paper/75">{{ intensityOf(form.intensity).label }}:</strong> {{ intensityOf(form.intensity).desc }}
                </p>
              </fieldset>

              <!-- Drink -->
              <div v-if="form.gameType === 'DO_OR_DRINK'">
                <label class="field-label" for="drink">Drink penalty</label>
                <input id="drink" v-model="form.drinkAmount" list="drink-amounts" class="field" placeholder="e.g. 2 sips" maxlength="40" />
                <datalist id="drink-amounts">
                  <option v-for="d in DRINK_AMOUNTS" :key="d" :value="d" />
                </datalist>
              </div>

              <!-- Text -->
              <div>
                <label class="field-label" for="qtext">Question <span class="text-wine">*</span></label>
                <textarea
                  id="qtext"
                  ref="textEl"
                  v-model="form.text"
                  rows="4"
                  maxlength="500"
                  class="field !min-h-[110px] resize-y"
                  :placeholder="placeholder"
                />
                <div class="flex justify-between items-center text-xs mt-1">
                  <span v-if="duplicate" class="text-volt flex items-center gap-1">
                    <Icon name="mdi:content-duplicate" class="w-3.5 h-3.5" /> Same text already exists (#{{ duplicate.id }})
                  </span>
                  <span v-else />
                  <span :class="form.text.length > 450 ? 'text-volt' : 'text-paper/45'">{{ form.text.length }}/500</span>
                </div>
              </div>

              <div v-if="formError" class="p-3 rounded-2xl bg-wine/10 border border-wine/35 text-wine text-sm">{{ formError }}</div>
            </div>

            <div class="mt-6 pt-4 border-t border-white/10 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button type="button" class="btn btn-secondary sm:!w-auto !min-h-[44px]" @click="closeEditor()">Cancel</button>
              <button v-if="!editor.original" type="button" class="btn btn-secondary sm:!w-auto !min-h-[44px]" :disabled="!canSave || saving" @click="save(true)">
                Save &amp; add another
              </button>
              <button type="submit" class="btn btn-primary sm:!w-auto !min-h-[44px]" :disabled="!canSave || saving">
                <Icon v-if="saving" name="mdi:loading" class="w-4 h-4 animate-spin" />
                {{ editor.original ? 'Save changes' : 'Add question' }}
              </button>
            </div>
          </form>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {
  adminErrorMessage, adminFetch, adminToast, useAdminConfirm
} from '~/composables/useAdminApi'
import {
  DRINK_AMOUNTS, EDITABLE_GAMES, GAME_ICONS, GAME_LABELS, GROUP_GAMES, INTENSITY
} from '~/utils/adminGames'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Questions · Admin' })

interface Question {
  id: number
  type?: string | null
  gameType: string
  text: string
  intensity: number
  drinkAmount?: string | null
  isActive: boolean
  timesUsed?: number
  upvotes?: number
  downvotes?: number
  reports?: number
  source: 'group' | 'cards'
}

const route = useRoute()
const router = useRouter()
const confirm = useAdminConfirm()
const editableGames = EDITABLE_GAMES

// ---- Data ----
const questions = ref<Question[]>([])
const loading = ref(true)
const loadError = ref<string | null>(null)
const importing = ref(false)
const exporting = ref(false)

const keyOf = (q: Pick<Question, 'source' | 'id'>) => `${q.source}:${q.id}`
const intensityOf = (level: number) => INTENSITY[level - 1] ?? INTENSITY[0]
const endpointFor = (q: Pick<Question, 'source' | 'id'>) =>
  q.source === 'group' ? `/api/admin/questions/${q.id}` : `/api/admin/cards/${q.id}`

async function loadQuestions() {
  loading.value = true
  loadError.value = null
  try {
    const res = await adminFetch<{ items: Question[] }>('/api/admin/all-questions', { query: { pageSize: 'all' } })
    questions.value = res.items ?? []
    // Drop selections that no longer exist.
    const keys = new Set(questions.value.map(keyOf))
    for (const k of [...selected]) if (!keys.has(k)) selected.delete(k)
  } catch (e) {
    loadError.value = adminErrorMessage(e, 'Failed to load questions')
  } finally {
    loading.value = false
  }
}

const inactiveCount = computed(() => questions.value.filter((q) => !q.isActive).length)
const reportedCount = computed(() => questions.value.filter((q) => q.reports).length)
/** Net rating; a report counts as two dislikes. */
const score = (q: Question) => (q.upvotes ?? 0) - (q.downvotes ?? 0) - 2 * (q.reports ?? 0)

// ---- Filters (mirrored to the URL so views can be shared / survive reloads) ----
const filters = reactive({
  search: String(route.query.q ?? ''),
  game: String(route.query.game ?? ''),
  intensity: String(route.query.level ?? ''),
  status: String(route.query.status ?? ''),
  sort: String(route.query.sort ?? 'newest')
})
const hasFilters = computed(() => !!(filters.search || filters.game || filters.intensity || filters.status))

function clearFilters() {
  Object.assign(filters, { search: '', game: '', intensity: '', status: '' })
}

watch(filters, () => {
  currentPage.value = 1
  const query: Record<string, string> = {}
  if (filters.search) query.q = filters.search
  if (filters.game) query.game = filters.game
  if (filters.intensity) query.level = filters.intensity
  if (filters.status) query.status = filters.status
  if (filters.sort !== 'newest') query.sort = filters.sort
  router.replace({ query })
})

const gameChips = computed(() => {
  const counts: Record<string, number> = {}
  for (const q of questions.value) counts[q.gameType] = (counts[q.gameType] ?? 0) + 1
  return [
    { value: '', label: 'All', icon: '', count: questions.value.length },
    ...Object.keys(GAME_LABELS)
      .filter((g) => counts[g] || EDITABLE_GAMES.includes(g))
      .map((g) => ({ value: g, label: GAME_LABELS[g], icon: GAME_ICONS[g], count: counts[g] ?? 0 }))
  ]
})

const filtered = computed(() => {
  const term = filters.search.trim().toLowerCase()
  const idTerm = term.startsWith('#') ? Number(term.slice(1)) : NaN
  let list = questions.value.filter((q) => {
    if (filters.game && q.gameType !== filters.game) return false
    if (filters.intensity && q.intensity !== Number(filters.intensity)) return false
    if (filters.status === 'reported') { if (!q.reports) return false }
    else if (filters.status === 'disliked') { if ((q.downvotes ?? 0) <= (q.upvotes ?? 0)) return false }
    else if (filters.status && q.isActive !== (filters.status === 'active')) return false
    if (term) {
      if (!Number.isNaN(idTerm)) return q.id === idTerm
      return q.text.toLowerCase().includes(term)
    }
    return true
  })
  const sorters: Record<string, (a: Question, b: Question) => number> = {
    newest: (a, b) => b.id - a.id,
    oldest: (a, b) => a.id - b.id,
    'most-used': (a, b) => (b.timesUsed ?? 0) - (a.timesUsed ?? 0),
    'least-used': (a, b) => (a.timesUsed ?? 0) - (b.timesUsed ?? 0),
    intensity: (a, b) => a.intensity - b.intensity || b.id - a.id,
    'most-reported': (a, b) => (b.reports ?? 0) - (a.reports ?? 0) || score(a) - score(b),
    'lowest-rated': (a, b) => score(a) - score(b) || (b.downvotes ?? 0) - (a.downvotes ?? 0),
    'top-rated': (a, b) => score(b) - score(a) || (b.upvotes ?? 0) - (a.upvotes ?? 0)
  }
  list = [...list].sort(sorters[filters.sort] ?? sorters.newest)
  return list
})

// ---- Pagination ----
const currentPage = ref(1)
const pageSize = ref(20)
const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const startIndex = computed(() => (currentPage.value - 1) * pageSize.value)
const endIndex = computed(() => Math.min(startIndex.value + pageSize.value, filtered.value.length))
const paged = computed(() => filtered.value.slice(startIndex.value, endIndex.value))
watch(totalPages, (n) => { if (currentPage.value > n) currentPage.value = n })
watch(pageSize, () => { currentPage.value = 1 })

// ---- Selection & bulk ----
const selected = reactive(new Set<string>())
const busy = reactive(new Set<string>())
const bulkBusy = ref(false)

const allPageSelected = computed(() => paged.value.length > 0 && paged.value.every((q) => selected.has(keyOf(q))))
const somePageSelected = computed(() => !allPageSelected.value && paged.value.some((q) => selected.has(keyOf(q))))
const selectedQuestions = computed(() => questions.value.filter((q) => selected.has(keyOf(q))))
const selectedGroupCount = computed(() => selectedQuestions.value.filter((q) => q.source === 'group').length)

function toggle(q: Question) {
  const k = keyOf(q)
  selected.has(k) ? selected.delete(k) : selected.add(k)
}
function togglePage() {
  const all = allPageSelected.value
  for (const q of paged.value) all ? selected.delete(keyOf(q)) : selected.add(keyOf(q))
}

/** Run requests a few at a time; returns how many failed. */
async function runBatch<T>(items: T[], fn: (item: T) => Promise<unknown>, concurrency = 5) {
  let failed = 0
  let firstError: unknown = null
  const queue = [...items]
  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length) {
      const item = queue.shift()!
      try { await fn(item) } catch (e) { failed++; firstError ??= e }
    }
  }))
  return { failed, firstError }
}

async function bulkDelete() {
  const items = selectedQuestions.value
  const ok = await confirm({
    title: `Delete ${items.length} question${items.length === 1 ? '' : 's'}?`,
    message: 'This permanently removes them from every game. This can’t be undone.',
    confirmLabel: 'Delete',
    danger: true,
    requireText: items.length >= 25 ? 'DELETE' : undefined
  })
  if (!ok) return
  bulkBusy.value = true
  const { failed, firstError } = await runBatch(items, (q) => adminFetch(endpointFor(q), { method: 'DELETE' }))
  bulkBusy.value = false
  const removed = items.length - failed
  if (removed) adminToast.success(`Deleted ${removed} question${removed === 1 ? '' : 's'}`)
  if (failed) adminToast.error(firstError, `${failed} couldn’t be deleted`)
  selected.clear()
  await loadQuestions()
}

async function bulkSetActive(isActive: boolean) {
  const items = selectedQuestions.value.filter((q) => q.source === 'group' && q.isActive !== isActive)
  if (!items.length) {
    adminToast.info(`Selected questions are already ${isActive ? 'active' : 'inactive'}`)
    return
  }
  bulkBusy.value = true
  const { failed, firstError } = await runBatch(items, async (q) => {
    await adminFetch(endpointFor(q), { method: 'PUT', body: { isActive } })
    q.isActive = isActive
  })
  bulkBusy.value = false
  const changed = items.length - failed
  if (changed) adminToast.success(`${isActive ? 'Activated' : 'Deactivated'} ${changed} question${changed === 1 ? '' : 's'}`)
  if (failed) adminToast.error(firstError, `${failed} couldn’t be updated`)
  const skipped = selectedQuestions.value.length - selectedGroupCount.value
  if (skipped) adminToast.info(`${skipped} Truth/Dare or Do/Drink card${skipped === 1 ? '' : 's'} skipped — those are always active`)
}

// ---- Single actions ----
async function toggleActive(q: Question) {
  const k = keyOf(q)
  busy.add(k)
  const next = !q.isActive
  q.isActive = next // optimistic
  try {
    await adminFetch(endpointFor(q), { method: 'PUT', body: { isActive: next } })
  } catch (e) {
    q.isActive = !next
    adminToast.error(e, 'Could not update status')
  } finally {
    busy.delete(k)
  }
}

async function deleteOne(q: Question) {
  const ok = await confirm({
    title: 'Delete this question?',
    message: `“${q.text.length > 120 ? q.text.slice(0, 120) + '…' : q.text}”`,
    confirmLabel: 'Delete',
    danger: true
  })
  if (!ok) return
  const k = keyOf(q)
  busy.add(k)
  try {
    await adminFetch(endpointFor(q), { method: 'DELETE' })
    questions.value = questions.value.filter((x) => keyOf(x) !== k)
    selected.delete(k)
    adminToast.success('Question deleted')
  } catch (e) {
    adminToast.error(e, 'Could not delete question')
    if ((e as any)?.statusCode === 404) loadQuestions()
  } finally {
    busy.delete(k)
  }
}

async function importAll() {
  const ok = await confirm({
    title: 'Import questions from data files?',
    message: 'Adds any questions from the built-in data files that aren’t in the database yet. Existing questions are kept.',
    confirmLabel: 'Import'
  })
  if (!ok) return
  importing.value = true
  const before = questions.value.length
  try {
    await adminFetch('/api/admin/seed-all-questions', { method: 'POST' })
    await loadQuestions()
    const added = questions.value.length - before
    adminToast.success(added > 0 ? `Imported ${added} new question${added === 1 ? '' : 's'}` : 'Everything was already imported')
  } catch (e) {
    adminToast.error(e, 'Import failed')
  } finally {
    importing.value = false
  }
}

// Export as Markdown — downloadable on desktop, Android and iOS (including installed
// PWAs, where the Web Share sheet is the reliable way to save a file).
async function exportQuestions() {
  exporting.value = true
  try {
    const markdown = await adminFetch<string>('/api/admin/questions/export', { responseType: 'text' })
    const filename = `questions-export-${new Date().toISOString().slice(0, 10)}.md`
    const file = new File([markdown], filename, { type: 'text/markdown' })

    let shared = false
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Montoya Questions Export' })
        shared = true
      } catch (shareError: any) {
        if (shareError?.name === 'AbortError') shared = true
      }
    }
    if (!shared) {
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  } catch (e) {
    adminToast.error(e, 'Export failed')
  } finally {
    exporting.value = false
  }
}

// ---- Editor ----
const editor = reactive<{ open: boolean; original: Question | null }>({ open: false, original: null })
const form = reactive({ gameType: '', type: '', text: '', intensity: 1, drinkAmount: '' })
const saving = ref(false)
const formError = ref<string | null>(null)
const textEl = ref<HTMLTextAreaElement | null>(null)
let snapshot = ''

const formSnapshot = () => JSON.stringify(form)
const isDirty = computed(() => editor.open && formSnapshot() !== snapshot)

const canSave = computed(() =>
  form.gameType &&
  form.text.trim().length >= 3 &&
  (form.gameType !== 'TRUTH_OR_DARE' || form.type === 'TRUTH' || form.type === 'DARE') &&
  form.intensity >= 1 && form.intensity <= 5
)

const duplicate = computed(() => {
  const text = form.text.trim().toLowerCase().replace(/\s+/g, ' ')
  if (text.length < 3) return null
  return questions.value.find((q) =>
    q.gameType === form.gameType &&
    q.text.trim().toLowerCase().replace(/\s+/g, ' ') === text &&
    keyOf(q) !== (editor.original ? keyOf(editor.original) : '')
  ) ?? null
})

const placeholder = computed(() => ({
  TRUTH_OR_DARE: form.type === 'DARE' ? 'Give someone a compliment in a funny accent' : 'What is your biggest secret?',
  DO_OR_DRINK: 'Do a silly dance for 30 seconds',
  NEVER_HAVE_I_EVER: 'Never have I ever been skydiving',
  MOST_LIKELY_TO: 'Who is most likely to become famous?',
  WOULD_YOU_RATHER: 'Would you rather fly or be invisible?'
}[form.gameType] ?? 'Pick a game first…'))

function setGame(g: string) {
  form.gameType = g
  if (g === 'DO_OR_DRINK') {
    form.type = 'DO'
    if (!form.drinkAmount) form.drinkAmount = '2 sips'
  } else if (g === 'TRUTH_OR_DARE') {
    if (form.type !== 'TRUTH' && form.type !== 'DARE') form.type = 'TRUTH'
  } else {
    form.type = ''
  }
}

function resetForm(keepGame = false) {
  const game = form.gameType
  const type = form.type
  const intensity = form.intensity
  Object.assign(form, { gameType: '', type: '', text: '', intensity: 1, drinkAmount: '' })
  if (keepGame && game) {
    setGame(game)
    form.type = type
    form.intensity = intensity
  }
  formError.value = null
}

async function openEditor(q?: Question) {
  resetForm()
  editor.original = q ?? null
  if (q) {
    Object.assign(form, {
      gameType: q.gameType,
      type: q.source === 'cards' ? (q.type ?? '') : '',
      text: q.text,
      intensity: q.intensity,
      drinkAmount: q.drinkAmount ?? ''
    })
  } else if (filters.game && EDITABLE_GAMES.includes(filters.game)) {
    setGame(filters.game)
  }
  snapshot = formSnapshot()
  editor.open = true
  await nextTick()
  textEl.value?.focus()
}

async function closeEditor(force = false) {
  if (!force && isDirty.value) {
    const ok = await confirm({ title: 'Discard changes?', message: 'Your edits to this question will be lost.', confirmLabel: 'Discard', danger: true })
    if (!ok) return
  }
  editor.open = false
  editor.original = null
  if (route.query.new) {
    const { new: _n, ...rest } = route.query
    router.replace({ query: rest })
  }
}

async function save(addAnother: boolean) {
  if (!canSave.value || saving.value) return
  saving.value = true
  formError.value = null
  const text = form.text.trim()
  try {
    if (editor.original) {
      const q = editor.original
      const body: Record<string, unknown> = { text, intensity: form.intensity }
      if (q.source === 'cards') {
        body.drinkAmount = form.gameType === 'DO_OR_DRINK' ? form.drinkAmount.trim() || null : undefined
        if (form.gameType === 'TRUTH_OR_DARE') body.type = form.type
      }
      await adminFetch(endpointFor(q), { method: 'PUT', body })
      adminToast.success('Question updated')
    } else if (GROUP_GAMES.includes(form.gameType)) {
      await adminFetch('/api/admin/questions', {
        method: 'POST',
        body: { gameType: form.gameType, text, intensity: form.intensity, isActive: true }
      })
      adminToast.success('Question added')
    } else {
      await adminFetch('/api/admin/cards', {
        method: 'POST',
        body: {
          gameType: form.gameType,
          type: form.gameType === 'DO_OR_DRINK' ? 'DO' : form.type,
          text,
          intensity: form.intensity,
          drinkAmount: form.gameType === 'DO_OR_DRINK' ? form.drinkAmount.trim() || null : null
        }
      })
      adminToast.success('Question added')
    }

    await loadQuestions()
    if (addAnother) {
      resetForm(true)
      snapshot = formSnapshot()
      await nextTick()
      textEl.value?.focus()
    } else {
      closeEditor(true)
    }
  } catch (e) {
    formError.value = adminErrorMessage(e, 'Failed to save question')
  } finally {
    saving.value = false
  }
}

// Warn before leaving the page with an unsaved draft.
onBeforeRouteLeave(async () => {
  if (!isDirty.value) return true
  return await confirm({ title: 'Leave without saving?', message: 'Your draft question will be lost.', confirmLabel: 'Leave', danger: true })
})

onMounted(async () => {
  await loadQuestions()
  if (route.query.new) openEditor()
})
</script>

<style scoped>
input[type='checkbox'] { accent-color: #ff2d6f; }

.fade-enter-active, .fade-leave-active { transition: opacity .15s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.sheet-enter-active, .sheet-leave-active { transition: opacity .2s ease; }
.sheet-enter-active .sheet-panel, .sheet-leave-active .sheet-panel { transition: transform .25s cubic-bezier(.2, .8, .2, 1); }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
.sheet-enter-from .sheet-panel, .sheet-leave-to .sheet-panel { transform: translateY(40px); }
</style>
