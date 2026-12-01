import prisma from '~/lib/prisma'

/** Games whose cards live in the database, keyed by their URL slug. */
export const DB_GAMES: Record<string, { source: 'cards' | 'group'; gameType: string }> = {
  'truth-or-dare': { source: 'cards', gameType: 'TRUTH_OR_DARE' },
  'do-or-drink': { source: 'cards', gameType: 'DO_OR_DRINK' },
  'never-have-i-ever': { source: 'group', gameType: 'NEVER_HAVE_I_EVER' },
  'most-likely-to': { source: 'group', gameType: 'MOST_LIKELY_TO' },
  'would-you-rather': { source: 'group', gameType: 'WOULD_YOU_RATHER' }
}

export const ALL_GAME_SLUGS = [
  ...Object.keys(DB_GAMES),
  'dice-of-desire', 'imposter', 'mr-white', 'charades'
]

export const FEEDBACK_EVENT = 'card_feedback'
export const GAME_END_EVENT = 'game_end'
export const REPORT_REASONS = ['offensive', 'confusing', 'too-extreme', 'duplicate', 'other'] as const

function bad(message: string): never {
  throw createError({ statusCode: 400, statusMessage: message })
}

export function parseGameSlug(raw: unknown, { dbOnly = false } = {}): string {
  if (typeof raw !== 'string') bad('Invalid game')
  if (dbOnly ? !DB_GAMES[raw] : !ALL_GAME_SLUGS.includes(raw)) bad('Invalid game')
  return raw
}

export function parseCardText(raw: unknown): string {
  if (typeof raw !== 'string') bad('Invalid card text')
  const text = raw.trim()
  if (!text || text.length > 600) bad('Invalid card text')
  return text
}

export function parseClientId(raw: unknown): string | null {
  return typeof raw === 'string' && /^[a-z0-9]{6,40}$/i.test(raw) ? raw : null
}

/** Find a card's id from its game + text. Games deal cards by text, not id. */
export async function resolveCardId(slug: string, text: string): Promise<number | null> {
  const meta = DB_GAMES[slug]
  if (!meta) return null
  const where = { gameType: meta.gameType as any, text }
  const row = meta.source === 'cards'
    ? await prisma.gameCard.findFirst({ where, select: { id: true } })
    : await prisma.groupGameQuestion.findFirst({ where, select: { id: true } })
  return row?.id ?? null
}

export interface FeedbackCounts { up: number; down: number; reports: number }

/** Feedback totals keyed by `${source}:${id}`. */
export async function feedbackCounts(): Promise<Map<string, FeedbackCounts>> {
  const rows = await prisma.$queryRaw<{ source: string; id: number; vote: string; n: bigint }[]>`
    SELECT data->>'source' AS source, (data->>'id')::int AS id, data->>'vote' AS vote, COUNT(*) AS n
    FROM "Analytics"
    WHERE "eventType" = ${FEEDBACK_EVENT} AND data->>'id' IS NOT NULL
    GROUP BY 1, 2, 3`
  const map = new Map<string, FeedbackCounts>()
  for (const r of rows) {
    const key = `${r.source}:${r.id}`
    const entry = map.get(key) ?? { up: 0, down: 0, reports: 0 }
    const n = Number(r.n)
    if (r.vote === 'up') entry.up += n
    else if (r.vote === 'down') entry.down += n
    else if (r.vote === 'report') entry.reports += n
    map.set(key, entry)
  }
  return map
}
