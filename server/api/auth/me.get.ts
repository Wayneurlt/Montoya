import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'

export default defineEventHandler(async (event) => {
  const { adminId } = await requireAdmin(event)

  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: { id: true, username: true, createdAt: true }
  })

  return { user: admin }
})
