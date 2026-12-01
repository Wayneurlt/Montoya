import prisma from '~/lib/prisma'
import { DB_GAMES, parseCardText, parseGameSlug } from '~/server/utils/playTracking'

const MAX_PER_REQUEST = 40

/**
 * Records that cards were shown, so `timesUsed` / `lastUsed` reflect real play.
 * Body: { game: 'truth-or-dare', texts: string[] } — batched by the client.
 * Also accepts text/plain (navigator.sendBeacon on page hide).
 */
export default defineEventHandler(async (event) => {
  let body = await readBody<any>(event)
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch { body = null }
  }
  const slug = parseGameSlug(body?.game, { dbOnly: true })
  if (!Array.isArray(body?.texts)) throw createError({ statusCode: 400, statusMessage: 'texts must be an array' })

  // Count each card once per request; anything malformed is skipped, not fatal.
  const counts = new Map<string, number>()
  for (const raw of body.texts.slice(0, MAX_PER_REQUEST)) {
    try {
      const text = parseCardText(raw)
      counts.set(text, (counts.get(text) ?? 0) + 1)
    } catch { /* skip */ }
  }
  if (!counts.size) return { updated: 0 }

  const { source, gameType } = DB_GAMES[slug]
  const now = new Date()
  const results = await prisma.$transaction(
    [...counts].map(([text, n]) => {
      const args = {
        where: { gameType: gameType as any, text },
        data: { timesUsed: { increment: n }, lastUsed: now }
      }
      return source === 'cards' ? prisma.gameCard.updateMany(args) : prisma.groupGameQuestion.updateMany(args)
    })
  )
  return { updated: results.reduce((sum, r) => sum + r.count, 0) }
})
