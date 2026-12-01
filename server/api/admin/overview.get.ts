import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import { GAME_END_EVENT } from '~/server/utils/playTracking'

/** Run async thunks with at most `size` in flight, preserving result order. */
async function inBatches<T extends readonly (() => Promise<unknown>)[]>(
  tasks: T,
  size: number
): Promise<{ [K in keyof T]: Awaited<ReturnType<T[K]>> }> {
  const results: unknown[] = new Array(tasks.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(size, tasks.length) }, async () => {
    while (next < tasks.length) {
      const i = next++
      results[i] = await tasks[i]()
    }
  }))
  return results as any
}

/** Summary numbers for the admin dashboard home. Each block fails independently. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const now = new Date()
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  const safe = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn()
    } catch (error) {
      console.error('[admin/overview]', error)
      return fallback
    }
  }

  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const sessionQuery = () => safe(() => prisma.$queryRaw<{ game: string; n: bigint; avg_sec: number; avg_cards: number }[]>`
    SELECT game, COUNT(*) AS n,
           AVG((data->>'durationSec')::numeric)::float AS avg_sec,
           AVG((data->>'cards')::numeric)::float AS avg_cards
    FROM "Analytics"
    WHERE "eventType" = ${GAME_END_EVENT} AND "timestamp" >= ${weekAgo}
    GROUP BY game`, [])

  // The DB pool is small (≈9 connections) and every admin request also uses one
  // for its session check, so run these a few at a time instead of all at once.
  const [cardsByGame, groupByGame, inactiveGroup, revenue, revenue30d, activePasses, pendingPasses, ageTotal, age24h, admins, sessions] =
    await inBatches([
      () => safe(() => prisma.gameCard.groupBy({ by: ['gameType'], _count: { _all: true } }), []),
      () => safe(() => prisma.groupGameQuestion.groupBy({ by: ['gameType'], _count: { _all: true } }), []),
      () => safe(() => prisma.groupGameQuestion.count({ where: { isActive: false } }), 0),
      () => safe(() => prisma.multiplayerPass.aggregate({ where: { status: 'ACTIVE' }, _sum: { amount: true }, _count: { _all: true } }), null),
      () => safe(() => prisma.multiplayerPass.aggregate({ where: { status: 'ACTIVE', createdAt: { gte: monthAgo } }, _sum: { amount: true }, _count: { _all: true } }), null),
      () => safe(() => prisma.multiplayerPass.count({ where: { status: 'ACTIVE', expiresAt: { gt: now } } }), 0),
      () => safe(() => prisma.multiplayerPass.count({ where: { status: 'PENDING' } }), 0),
      () => safe(() => prisma.ageConfirmation.count(), 0),
      () => safe(() => prisma.ageConfirmation.count({ where: { confirmedAt: { gte: dayAgo } } }), 0),
      () => safe(() => prisma.admin.count(), 0),
      sessionQuery
    ] as const, 3)

  const totalSessions = sessions.reduce((a, r) => a + Number(r.n), 0)
  const weighted = (field: 'avg_sec' | 'avg_cards') =>
    totalSessions ? sessions.reduce((a, r) => a + (r[field] ?? 0) * Number(r.n), 0) / totalSessions : 0

  const questionsByGame: Record<string, number> = {}
  for (const row of [...cardsByGame, ...groupByGame]) {
    questionsByGame[row.gameType] = (questionsByGame[row.gameType] ?? 0) + row._count._all
  }

  return {
    questions: {
      total: Object.values(questionsByGame).reduce((a, b) => a + b, 0),
      inactive: inactiveGroup,
      byGame: questionsByGame
    },
    payments: {
      revenueTotal: revenue?._sum.amount ?? 0,
      paidCount: revenue?._count._all ?? 0,
      revenue30d: revenue30d?._sum.amount ?? 0,
      paid30d: revenue30d?._count._all ?? 0,
      activePasses,
      pendingPasses
    },
    ageConfirmations: { total: ageTotal, last24h: age24h },
    sessions7d: {
      count: totalSessions,
      avgMinutes: Math.round((weighted('avg_sec') / 60) * 10) / 10,
      avgCards: Math.round(weighted('avg_cards') * 10) / 10,
      byGame: sessions
        .map((r) => ({ game: r.game, count: Number(r.n), avgMinutes: Math.round(((r.avg_sec ?? 0) / 60) * 10) / 10 }))
        .sort((a, b) => b.count - a.count)
    },
    admins,
    generatedAt: now.toISOString()
  }
})
