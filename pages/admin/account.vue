<template>
  <div class="pb-6 space-y-6">
    <div>
      <div class="eyebrow mb-2">Settings</div>
      <h1 class="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1]">Your <span class="text-gradient">account</span></h1>
      <p class="text-paper/55 text-sm mt-2 break-all">Signed in as {{ user?.username ?? '…' }}</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-start">
      <!-- Change password -->
      <section class="card-poster p-4 sm:p-6">
        <h2 class="font-display text-lg sm:text-xl font-extrabold mb-1">Change password</h2>
        <p class="text-paper/50 text-xs mb-5">This signs you out on every other device.</p>
        <form class="space-y-4" @submit.prevent="changePassword">
          <input type="text" name="username" autocomplete="username" :value="user?.username" class="hidden" readonly />
          <div>
            <label class="field-label" for="cur">Current password</label>
            <input id="cur" v-model="pw.current" type="password" autocomplete="current-password" class="field" required />
          </div>
          <div>
            <label class="field-label" for="new">New password</label>
            <div class="relative">
              <input id="new" v-model="pw.next" :type="showPw ? 'text' : 'password'" autocomplete="new-password" class="field !pr-11" required />
              <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-paper/50 hover:text-paper p-1" :aria-label="showPw ? 'Hide password' : 'Show password'" @click="showPw = !showPw">
                <Icon :name="showPw ? 'mdi:eye-off-outline' : 'mdi:eye-outline'" class="w-5 h-5" />
              </button>
            </div>
            <div class="mt-2 flex gap-1" aria-hidden="true">
              <span v-for="i in 4" :key="i" class="h-1 flex-1 rounded-full transition-colors" :class="i <= strength.score ? strength.color : 'bg-white/10'" />
            </div>
            <p class="text-xs mt-1" :class="pw.next ? strength.text : 'text-paper/45'">
              {{ pw.next ? strength.label : 'At least 8 characters. Longer is better.' }}
            </p>
          </div>
          <div>
            <label class="field-label" for="confirm">Confirm new password</label>
            <input id="confirm" v-model="pw.confirm" type="password" autocomplete="new-password" class="field" required />
            <p v-if="pw.confirm && pw.confirm !== pw.next" class="text-xs text-wine mt-1">Passwords don’t match</p>
          </div>
          <div v-if="pwError" class="p-3 rounded-2xl bg-wine/10 border border-wine/35 text-wine text-sm">{{ pwError }}</div>
          <button type="submit" class="btn btn-primary sm:!w-auto !min-h-[44px]" :disabled="!canChange || pwSaving">
            <Icon v-if="pwSaving" name="mdi:loading" class="w-4 h-4 animate-spin" />
            Update password
          </button>
        </form>
      </section>

      <!-- Admins -->
      <section class="card-poster p-4 sm:p-6">
        <div class="flex items-center justify-between mb-1">
          <h2 class="font-display text-lg sm:text-xl font-extrabold">Admins</h2>
          <button class="btn btn-secondary !w-auto !min-h-[36px] !py-1 text-sm" @click="addOpen = !addOpen">
            <Icon :name="addOpen ? 'mdi:close' : 'mdi:account-plus-outline'" class="w-4 h-4" />
            {{ addOpen ? 'Cancel' : 'Add' }}
          </button>
        </div>
        <p class="text-paper/50 text-xs mb-4">Everyone here has full access to this dashboard.</p>

        <form v-if="addOpen" class="mb-5 p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3" @submit.prevent="addAdmin">
          <div>
            <label class="field-label" for="nu">Username or email</label>
            <input id="nu" v-model="newAdmin.username" class="field" autocomplete="off" autocapitalize="off" spellcheck="false" required />
          </div>
          <div>
            <label class="field-label" for="np">Temporary password</label>
            <div class="flex gap-2">
              <input id="np" v-model="newAdmin.password" type="text" class="field font-mono" autocomplete="off" required />
              <button type="button" class="btn btn-secondary !w-auto !min-h-[44px] flex-shrink-0" title="Generate" @click="newAdmin.password = generatePassword()">
                <Icon name="mdi:dice-5-outline" class="w-4 h-4" />
              </button>
            </div>
            <p class="text-xs text-paper/45 mt-1">Share it privately; they should change it after signing in.</p>
          </div>
          <div v-if="addError" class="p-3 rounded-2xl bg-wine/10 border border-wine/35 text-wine text-sm">{{ addError }}</div>
          <button type="submit" class="btn btn-primary !min-h-[44px]" :disabled="adding || newAdmin.username.trim().length < 3 || newAdmin.password.length < 8">
            <Icon v-if="adding" name="mdi:loading" class="w-4 h-4 animate-spin" />
            Create admin
          </button>
        </form>

        <div v-if="adminsError" class="p-3 rounded-2xl bg-wine/10 border border-wine/35 text-wine text-sm flex items-center justify-between gap-2">
          {{ adminsError }}
          <button class="underline" @click="loadAdmins">Retry</button>
        </div>
        <div v-else-if="!admins.length" class="space-y-2">
          <div v-for="i in 2" :key="i" class="h-14 rounded-2xl bg-white/5 animate-pulse" />
        </div>
        <ul v-else class="divide-y divide-white/10">
          <li v-for="a in admins" :key="a.id" class="py-3 flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-iris/20 text-iris flex items-center justify-center font-display font-extrabold uppercase flex-shrink-0">
              {{ a.username.charAt(0) }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-semibold truncate" :title="a.username">
                {{ a.username }}
                <span v-if="a.isYou" class="ml-1 text-[10px] font-display uppercase tracking-wider text-hot bg-hot/10 border border-hot/30 rounded-full px-1.5 py-0.5">You</span>
              </div>
              <div class="text-xs text-paper/45">Added {{ formatDateTime(a.createdAt) }}</div>
            </div>
            <button
              v-if="!a.isYou"
              class="p-2 rounded-lg text-paper/55 hover:text-wine hover:bg-wine/10 disabled:opacity-40"
              :disabled="removing === a.id || admins.length <= 1"
              :aria-label="`Remove ${a.username}`"
              @click="removeAdmin(a)"
            >
              <Icon :name="removing === a.id ? 'mdi:loading' : 'mdi:account-remove-outline'" class="w-5 h-5" :class="{ 'animate-spin': removing === a.id }" />
            </button>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { adminErrorMessage, adminFetch, adminToast, formatDateTime, useAdminConfirm } from '~/composables/useAdminApi'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Account · Admin' })

interface Admin { id: number; username: string; createdAt: string; isYou: boolean }

const user = useState<{ username: string } | null>('admin-user')
const confirm = useAdminConfirm()

// ---- Password ----
const pw = reactive({ current: '', next: '', confirm: '' })
const showPw = ref(false)
const pwSaving = ref(false)
const pwError = ref<string | null>(null)

const strength = computed(() => {
  const p = pw.next
  let score = 0
  if (p.length >= 8) score++
  if (p.length >= 12) score++
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) score++
  if (p.length < 8) score = Math.min(score, 1)
  const levels = [
    { label: 'Too short', color: 'bg-wine', text: 'text-wine' },
    { label: 'Weak', color: 'bg-wine', text: 'text-wine' },
    { label: 'Okay', color: 'bg-volt', text: 'text-volt' },
    { label: 'Good', color: 'bg-aqua', text: 'text-aqua' },
    { label: 'Strong', color: 'bg-aqua', text: 'text-aqua' }
  ]
  return { score, ...levels[p.length < 8 ? 0 : score] }
})

const canChange = computed(() => pw.current && pw.next.length >= 8 && pw.next === pw.confirm)

async function changePassword() {
  if (!canChange.value) return
  pwSaving.value = true
  pwError.value = null
  try {
    await adminFetch('/api/admin/account/password', {
      method: 'PUT',
      body: { currentPassword: pw.current, newPassword: pw.next }
    })
    Object.assign(pw, { current: '', next: '', confirm: '' })
    adminToast.success('Password updated. Other devices were signed out.')
  } catch (e) {
    pwError.value = adminErrorMessage(e, 'Could not update password')
  } finally {
    pwSaving.value = false
  }
}

// ---- Admins ----
const admins = ref<Admin[]>([])
const adminsError = ref<string | null>(null)
const addOpen = ref(false)
const adding = ref(false)
const addError = ref<string | null>(null)
const removing = ref<number | null>(null)
const newAdmin = reactive({ username: '', password: '' })

async function loadAdmins() {
  adminsError.value = null
  try {
    admins.value = (await adminFetch<{ admins: Admin[] }>('/api/admin/admins')).admins
  } catch (e) {
    adminsError.value = adminErrorMessage(e, 'Failed to load admins')
  }
}

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%'
  const bytes = crypto.getRandomValues(new Uint32Array(14))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

async function addAdmin() {
  adding.value = true
  addError.value = null
  try {
    await adminFetch('/api/admin/admins', { method: 'POST', body: { ...newAdmin, username: newAdmin.username.trim() } })
    adminToast.success(`${newAdmin.username.trim()} can now sign in`)
    Object.assign(newAdmin, { username: '', password: '' })
    addOpen.value = false
    await loadAdmins()
  } catch (e) {
    addError.value = adminErrorMessage(e, 'Could not create admin')
  } finally {
    adding.value = false
  }
}

async function removeAdmin(a: Admin) {
  const ok = await confirm({
    title: `Remove ${a.username}?`,
    message: 'They will be signed out immediately and lose access to the dashboard.',
    confirmLabel: 'Remove',
    danger: true
  })
  if (!ok) return
  removing.value = a.id
  try {
    await adminFetch(`/api/admin/admins/${a.id}`, { method: 'DELETE' })
    adminToast.success(`${a.username} removed`)
    await loadAdmins()
  } catch (e) {
    adminToast.error(e, 'Could not remove admin')
  } finally {
    removing.value = null
  }
}

watch(addOpen, (open) => {
  if (open && !newAdmin.password) newAdmin.password = generatePassword()
  addError.value = null
})

onMounted(loadAdmins)
</script>
