import prisma from '~/lib/prisma'
import { GAME_END_EVENT, parseClientId, parseGameSlug } from '~/server/utils/playTracking'

const clampInt = (v: unknown, max: number) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0
}

/**
 * Logged when a player leaves a game, so we can see how long games last.
 * Body: { game, durationSec, cards, players, mode, clientId }
 * Also accepts text/plain (navigator.sendBeacon on page hide).
 */
export default defineEventHandler(async (event) => {
  let body = await readBody<any>(event)
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch { body = null }
  }
  const game = parseGameSlug(body?.game)
  const durationSec = clampInt(body?.durationSec, 6 * 60 * 60)
  // Bounces (opened the game and left within seconds) aren't games.
  if (durationSec < 15) return { ok: true, skipped: true }

  await prisma.analytics.create({
    data: {
      eventType: GAME_END_EVENT,
      userId: parseClientId(body?.clientId),
      game,
      data: {
        durationSec,
        cards: clampInt(body?.cards, 10_000),
        players: clampInt(body?.players, 100),
        mode: body?.mode === 'online' ? 'online' : 'local'
      }
    }
  })
  return { ok: true }
})
