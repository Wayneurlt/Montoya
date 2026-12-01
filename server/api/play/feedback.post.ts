import prisma from '~/lib/prisma'
import {
  DB_GAMES, FEEDBACK_EVENT, REPORT_REASONS,
  parseCardText, parseClientId, parseGameSlug, resolveCardId
} from '~/server/utils/playTracking'

const VOTES = ['up', 'down', 'report', 'clear'] as const

/**
 * A player's 👍 / 👎 / 🚩 on a card. One vote per player per card: a new vote
 * replaces their previous one, and `clear` removes it.
 * Body: { game, text, vote, reason?, clientId }
 */
export default defineEventHandler(async (event) => {
  const body = await readBody<any>(event)
  const slug = parseGameSlug(body?.game, { dbOnly: true })
  const text = parseCardText(body?.text)
  const clientId = parseClientId(body?.clientId)
  if (!clientId) throw createError({ statusCode: 400, statusMessage: 'Missing client id' })
  const vote = body?.vote
  if (!VOTES.includes(vote)) throw createError({ statusCode: 400, statusMessage: 'Invalid vote' })

  let reason: string | null = null
  if (vote === 'report') {
    reason = REPORT_REASONS.includes(body?.reason) ? body.reason : 'other'
  }

  // Remove this player's earlier vote on the same card.
  await prisma.analytics.deleteMany({
    where: {
      eventType: FEEDBACK_EVENT,
      userId: clientId,
      game: slug,
      data: { path: ['text'], equals: text }
    }
  })
  if (vote === 'clear') return { ok: true }

  const id = await resolveCardId(slug, text)
  await prisma.analytics.create({
    data: {
      eventType: FEEDBACK_EVENT,
      userId: clientId,
      game: slug,
      data: { source: DB_GAMES[slug].source, id, text, vote, reason }
    }
  })
  return { ok: true, matched: id !== null }
})
