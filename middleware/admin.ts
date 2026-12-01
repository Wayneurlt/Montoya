export default defineNuxtRouteMiddleware(async (to) => {
  const user = useState<{ id: number; username: string } | null>('admin-user', () => null)
  try {
    // useRequestFetch forwards the incoming request's cookies during SSR,
    // which plain $fetch does not do automatically.
    const response = import.meta.server
      ? await useRequestFetch()<{ user: any }>('/api/auth/me')
      : await $fetch<{ user: any }>('/api/auth/me')

    if (!response?.user) throw new Error('Not authenticated')
    user.value = response.user
  } catch {
    user.value = null
    return navigateTo({ path: '/admin/login', query: to.fullPath !== '/admin' ? { redirect: to.fullPath } : {} })
  }
})
