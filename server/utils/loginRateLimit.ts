// Simple in-memory brute-force guard for the admin login.
// Per-process only; good enough for a single Node server.
const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 8

const failures = new Map<string, { count: number; firstAt: number }>()

function entry(key: string) {
  const now = Date.now()
  const current = failures.get(key)
  if (!current || now - current.firstAt > WINDOW_MS) {
    failures.delete(key)
    return null
  }
  return current
}

export function assertLoginAllowed(key: string) {
  const current = entry(key)
  if (current && current.count >= MAX_FAILURES) {
    const retryMin = Math.ceil((current.firstAt + WINDOW_MS - Date.now()) / 60000)
    throw createError({
      statusCode: 429,
      statusMessage: `Too many failed attempts. Try again in ${retryMin} minute${retryMin === 1 ? '' : 's'}.`
    })
  }
}

export function recordLoginFailure(key: string) {
  const current = entry(key)
  if (current) current.count++
  else failures.set(key, { count: 1, firstAt: Date.now() })

  // Keep the map from growing without bound.
  if (failures.size > 5000) {
    for (const k of failures.keys()) {
      entry(k)
      if (failures.size <= 4000) break
    }
  }
}

export function clearLoginFailures(key: string) {
  failures.delete(key)
}
