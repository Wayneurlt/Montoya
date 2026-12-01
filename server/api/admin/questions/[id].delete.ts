import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import { parseId, rethrowNotFound } from '~/server/utils/questionValidation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = parseId(getRouterParam(event, 'id'))

  try {
    await prisma.$transaction([
      prisma.sessionGroupQuestionUsage.deleteMany({ where: { questionId: id } }),
      prisma.groupGameQuestion.delete({ where: { id } })
    ])
  } catch (error) {
    rethrowNotFound(error)
  }
  return { ok: true }
})
