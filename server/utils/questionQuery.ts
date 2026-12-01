import type { H3Event } from 'h3'

/** Shared query parsing for the public question endpoints. */
export function parseQuestionQuery(event: H3Event) {
  const query = getQuery(event)
  const num = (v: unknown) => (v === undefined || v === '' ? NaN : Number(v))

  // High default so callers that omit `limit` still get the whole pool
  // (the client-side no-repeat trackers rely on having every card).
  const rawLimit = num(query.limit)
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 1000) : 1000

  const min = num(query.minIntensity)
  const max = num(query.maxIntensity)
  const intensity: { gte?: number; lte?: number } = {}
  if (Number.isFinite(min)) intensity.gte = Math.min(Math.max(Math.trunc(min), 1), 5)
  if (Number.isFinite(max)) intensity.lte = Math.min(Math.max(Math.trunc(max), 1), 5)

  // Decks change rarely; a short cache makes repeat loads instant on slow
  // connections, and admin edits still show up within a minute.
  setResponseHeader(event, 'Cache-Control', 'public, max-age=60, stale-while-revalidate=300')

  return { query, limit, intensity: Object.keys(intensity).length ? intensity : undefined }
}
