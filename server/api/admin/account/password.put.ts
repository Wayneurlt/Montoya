import bcrypt from 'bcryptjs'
import prisma from '~/lib/prisma'
import { issueAdminSession, requireAdmin, validateNewPassword } from '~/server/utils/adminAuth'

export default defineEventHandler(async (event) => {
  const me = await requireAdmin(event)
  const body = await readBody<{ currentPassword?: unknown; newPassword?: unknown }>(event)

  if (typeof body?.currentPassword !== 'string' || !body.currentPassword) {
    throw createError({ statusCode: 400, statusMessage: 'Current password is required' })
  }
  const newPassword = validateNewPassword(body?.newPassword)

  const admin = await prisma.admin.findUnique({ where: { id: me.adminId } })
  if (!admin || !(await bcrypt.compare(body.currentPassword, admin.password))) {
    throw createError({ statusCode: 400, statusMessage: 'Current password is incorrect' })
  }
  if (await bcrypt.compare(newPassword, admin.password)) {
    throw createError({ statusCode: 400, statusMessage: 'New password must be different from the current one' })
  }

  await prisma.admin.update({
    where: { id: admin.id },
    data: { password: await bcrypt.hash(newPassword, 10) }
  })

  // The update bumps updatedAt, which invalidates every other session.
  // Re-issue this device's cookie so the admin stays signed in here.
  issueAdminSession(event, admin)

  return { ok: true }
})
