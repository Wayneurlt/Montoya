import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import { FEEDBACK_EVENT } from '~/server/utils/playTracking'

/** Latest player reports plus rating totals for the dashboard. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const query = getQuery(event)
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10))
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const [reports, totals] = await Promise.all([
    prisma.analytics.findMany({
      where: { eventType: FEEDBACK_EVENT, data: { path: ['vote'], equals: 'report' } },
      orderBy: { timestamp: 'desc' },
      take: limit,
      select: { id: true, game: true, data: true, timestamp: true }
    }),
    prisma.$queryRaw<{ vote: string; all_time: bigint; week: bigint }[]>`
      SELECT data->>'vote' AS vote,
             COUNT(*) AS all_time,
             COUNT(*) FILTER (WHERE "timestamp" >= ${weekAgo}) AS week
      FROM "Analytics"
      WHERE "eventType" = ${FEEDBACK_EVENT}
      GROUP BY 1`
  ])

  const summary = { up: 0, down: 0, reports: 0, upWeek: 0, downWeek: 0, reportsWeek: 0 }
  for (const t of totals) {
    const key = t.vote === 'report' ? 'reports' : t.vote === 'up' ? 'up' : t.vote === 'down' ? 'down' : null
    if (!key) continue
    summary[key] = Number(t.all_time)
    summary[`${key}Week` as 'upWeek'] = Number(t.week)
  }

  return {
    summary,
    reports: reports.map((r) => {
      const d = (r.data ?? {}) as Record<string, any>
      return {
        id: r.id,
        game: r.game,
        questionId: typeof d.id === 'number' ? d.id : null,
        source: d.source ?? null,
        text: String(d.text ?? ''),
        reason: d.reason ?? 'other',
        at: r.timestamp
      }
    })
  }
})
