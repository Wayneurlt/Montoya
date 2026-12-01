<template>
  <div class="min-h-screen bg-nightlife text-paper overflow-x-hidden">
    <!-- Desktop sidebar -->
    <aside class="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 md:z-30 glass !border-y-0 !border-l-0">
      <div class="h-16 flex items-center px-5 border-b border-white/10">
        <NuxtLink to="/admin" class="font-display font-extrabold text-lg text-paper flex items-center gap-2">
          <Icon name="mdi:shield-crown" class="w-6 h-6 text-hot" />
          <span>Montoya <span class="text-gradient">admin</span></span>
        </NuxtLink>
      </div>
      <nav class="flex-1 overflow-y-auto py-4" aria-label="Admin">
        <ul class="px-2 space-y-1">
          <li v-for="item in adminNavItems" :key="item.to">
            <NuxtLink
              :to="item.to"
              class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition-colors duration-200"
              :class="isActive(item.to)
                ? 'bg-hot/10 text-paper border-hot/40 shadow-[var(--glow-hot)]'
                : 'text-paper/65 border-transparent hover:bg-white/5 hover:text-paper'"
              :aria-current="isActive(item.to) ? 'page' : undefined"
            >
              <Icon :name="item.icon" class="w-5 h-5 flex-shrink-0" />
              <span class="font-semibold">{{ item.label }}</span>
            </NuxtLink>
          </li>
        </ul>
        <div class="px-2 mt-4 pt-4 border-t border-white/10">
          <NuxtLink
            to="/"
            class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-paper/55 hover:bg-white/5 hover:text-paper transition-colors"
          >
            <Icon name="mdi:open-in-new" class="w-5 h-5" />
            <span class="font-semibold">View site</span>
          </NuxtLink>
        </div>
      </nav>
    </aside>

    <!-- Main content -->
    <div class="md:pl-64 min-h-screen">
      <AdminHeader
        :title="currentItem?.label ?? 'Admin'"
        :user="user"
        :logging-out="loggingOut"
        @logout="handleLogout"
      />
      <main class="admin-main px-4 md:px-6 lg:px-8 py-4 sm:py-6 max-w-7xl mx-auto">
        <slot />
      </main>
    </div>

    <!-- Mobile bottom navigation -->
    <nav
      class="md:hidden fixed bottom-0 inset-x-0 z-40 glass !border-x-0 !border-b-0 pb-[env(safe-area-inset-bottom)]"
      aria-label="Admin"
    >
      <ul class="grid grid-cols-5">
        <li v-for="item in adminNavItems" :key="item.to">
          <NuxtLink
            :to="item.to"
            class="relative flex flex-col items-center justify-center gap-0.5 h-16 text-[11px] font-semibold transition-colors"
            :class="isActive(item.to) ? 'text-paper' : 'text-paper/50 active:text-paper/80'"
            :aria-current="isActive(item.to) ? 'page' : undefined"
          >
            <span
              v-if="isActive(item.to)"
              class="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full bg-hot shadow-[var(--glow-hot)]"
            />
            <span
              class="flex items-center justify-center w-12 h-7 rounded-full transition-colors"
              :class="isActive(item.to) ? 'bg-hot/15 text-hot' : ''"
            >
              <Icon :name="item.icon" class="w-5 h-5" />
            </span>
            <span class="truncate max-w-full px-1">{{ item.short }}</span>
          </NuxtLink>
        </li>
      </ul>
    </nav>

    <AdminConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { adminFetch, adminNavItems, adminToast } from '~/composables/useAdminApi'

const route = useRoute()
const user = useState<{ id: number; username: string; createdAt?: string } | null>('admin-user', () => null)
const loggingOut = ref(false)

const currentItem = computed(() => adminNavItems.find((i) => isActive(i.to)))

function isActive(path: string) {
  const current = route.path.replace(/\/$/, '') || '/'
  // '/admin' is the parent of every admin route, so it must match exactly.
  return path === '/admin' ? current === '/admin' : current === path || current.startsWith(path + '/')
}

onMounted(async () => {
  if (user.value) return
  try {
    const response = await adminFetch<{ user: typeof user.value }>('/api/auth/me')
    user.value = response.user
  } catch {
    // adminFetch already redirects on 401
  }
})

async function handleLogout() {
  loggingOut.value = true
  try {
    await $fetch('/api/auth/logout', { method: 'POST' })
    user.value = null
    await navigateTo('/admin/login')
  } catch (error) {
    adminToast.error(error, 'Could not sign out')
  } finally {
    loggingOut.value = false
  }
}
</script>

<style>
/* Leave room for the fixed bottom nav (4rem) plus the iOS home indicator. */
@media (max-width: 767.98px) {
  .admin-main {
    padding-bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px));
  }
}
</style>
