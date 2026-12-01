import type { Prisma } from '@prisma/client'
import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'

const STATUSES = ['PENDING', 'ACTIVE', 'FAILED'] as const

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const query = getQuery(event)
  const page = Math.max(1, Number(query.page) || 1)
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20))
  const status = typeof query.status === 'string' && (STATUSES as readonly string[]).includes(query.status)
    ? (query.status as (typeof STATUSES)[number])
    : undefined
  const search = typeof query.search === 'string' ? query.search.replace(/[^\d]/g, '').slice(0, 15) : ''

  const where: Prisma.MultiplayerPassWhereInput = {
    ...(status ? { status } : {}),
    ...(search ? { phoneNumber: { contains: search } } : {})
  }

  const now = new Date()
  const [items, total, byStatus, revenue] = await Promise.all([
    prisma.multiplayerPass.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true, phoneNumber: true, apiRef: true, invoiceId: true,
        status: true, amount: true, expiresAt: true, createdAt: true
      }
    }),
    prisma.multiplayerPass.count({ where }),
    prisma.multiplayerPass.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.multiplayerPass.aggregate({ where: { status: 'ACTIVE' }, _sum: { amount: true } })
  ])

  const counts = { PENDING: 0, ACTIVE: 0, FAILED: 0 } as Record<(typeof STATUSES)[number], number>
  for (const row of byStatus) counts[row.status] = row._count._all

  return {
    items: items.map((p) => ({
      ...p,
      isLive: p.status === 'ACTIVE' && !!p.expiresAt && p.expiresAt > now
    })),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    summary: {
      counts,
      revenueTotal: revenue._sum.amount ?? 0,
      activeNow: await prisma.multiplayerPass.count({ where: { status: 'ACTIVE', expiresAt: { gt: now } } })
    }
  }
})
