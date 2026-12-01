import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import { parseId, rethrowNotFound } from '~/server/utils/questionValidation'

export default defineEventHandler(async (event) => {
  const me = await requireAdmin(event)
  const id = parseId(getRouterParam(event, 'id'))

  if (id === me.adminId) {
    throw createError({ statusCode: 400, statusMessage: "You can't remove your own account" })
  }
  if ((await prisma.admin.count()) <= 1) {
    throw createError({ statusCode: 400, statusMessage: 'At least one admin must remain' })
  }

  try {
    await prisma.admin.delete({ where: { id } })
  } catch (error) {
    rethrowNotFound(error, 'Admin')
  }
  return { ok: true }
})
