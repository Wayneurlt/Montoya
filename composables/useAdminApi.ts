import { push } from 'notivue'
import type { NitroFetchOptions, NitroFetchRequest } from 'nitropack'

/** Best human-readable message from an ofetch/H3 error. */
export function adminErrorMessage(error: any, fallback = 'Something went wrong'): string {
  return (
    error?.data?.statusMessage ||
    error?.data?.message ||
    error?.statusMessage ||
    (typeof error?.message === 'string' && !error.message.startsWith('[') ? error.message : '') ||
    fallback
  )
}

let redirecting = false

/**
 * $fetch for admin endpoints. A 401 means the session expired or was revoked
 * (password change, admin removed), so send the admin back to the login page
 * instead of leaving every widget showing an error.
 */
export async function adminFetch<T = any>(
  url: string,
  options: NitroFetchOptions<NitroFetchRequest> = {}
): Promise<T> {
  try {
    return (await $fetch(url, options as any)) as T
  } catch (error: any) {
    const status = error?.statusCode ?? error?.response?.status
    if (status === 401 && import.meta.client && !redirecting) {
      redirecting = true
      push.warning({ title: 'Session ended', message: 'Please sign in again.' })
      await navigateTo({ path: '/admin/login', query: { redirect: useRoute().fullPath } })
      setTimeout(() => { redirecting = false }, 1000)
    }
    throw error
  }
}

export const adminToast = {
  success: (message: string) => push.success({ message }),
  error: (error: unknown, fallback?: string) =>
    push.error({ message: typeof error === 'string' ? error : adminErrorMessage(error, fallback) }),
  info: (message: string) => push.info({ message })
}

// ---- Confirm dialog (rendered once by the admin layout) ----

export interface ConfirmOptions {
  title: string
  message?: string
  confirmLabel?: string
  danger?: boolean
  /** When set, the admin must type this exact text to enable the confirm button. */
  requireText?: string
}

interface ConfirmState extends ConfirmOptions {
  open: boolean
  resolve?: (ok: boolean) => void
}

export const useAdminConfirmState = () =>
  useState<ConfirmState>('admin-confirm', () => ({ open: false, title: '' }))

export function useAdminConfirm() {
  const state = useAdminConfirmState()
  return (options: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      state.value.resolve?.(false)
      state.value = { ...options, open: true, resolve }
    })
}

// ---- Navigation ----

export const adminNavItems = [
  { to: '/admin', label: 'Dashboard', short: 'Home', icon: 'mdi:view-dashboard-outline' },
  { to: '/admin/analytics', label: 'Analytics', short: 'Stats', icon: 'mdi:chart-line' },
  { to: '/admin/questions', label: 'Questions', short: 'Questions', icon: 'mdi:comment-question-outline' },
  { to: '/admin/payments', label: 'Payments', short: 'Payments', icon: 'mdi:cash-multiple' },
  { to: '/admin/account', label: 'Account', short: 'Account', icon: 'mdi:account-cog-outline' }
] as const

export function formatKes(amount: number | null | undefined) {
  return `KES ${Number(amount ?? 0).toLocaleString('en-KE')}`
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function timeAgo(value: string | Date | null | undefined) {
  if (!value) return '—'
  const diff = Date.now() - new Date(value).getTime()
  const abs = Math.abs(diff)
  const units: [number, string][] = [[86400000, 'd'], [3600000, 'h'], [60000, 'm']]
  for (const [ms, label] of units) {
    if (abs >= ms) {
      const n = Math.floor(abs / ms)
      return diff >= 0 ? `${n}${label} ago` : `in ${n}${label}`
    }
  }
  return 'just now'
}
