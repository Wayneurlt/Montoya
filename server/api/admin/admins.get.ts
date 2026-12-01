import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'

export default defineEventHandler(async (event) => {
  const me = await requireAdmin(event)
  const admins = await prisma.admin.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, username: true, createdAt: true }
  })
  return { admins: admins.map((a) => ({ ...a, isYou: a.id === me.adminId })) }
})
