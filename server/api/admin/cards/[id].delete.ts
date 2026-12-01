import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import { parseId, rethrowNotFound } from '~/server/utils/questionValidation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = parseId(getRouterParam(event, 'id'))

  try {
    // Cards that have been played are referenced by game history, per-session
    // usage and possibly a live session's current card. Detach those first so
    // the delete doesn't fail on foreign keys.
    await prisma.$transaction([
      prisma.sessionCardUsage.deleteMany({ where: { cardId: id } }),
      prisma.gameHistory.updateMany({ where: { cardId: id }, data: { cardId: null } }),
      prisma.gameSession.updateMany({ where: { currentCardId: id }, data: { currentCardId: null } }),
      prisma.gameCard.delete({ where: { id } })
    ])
  } catch (error) {
    rethrowNotFound(error)
  }
  return { ok: true }
})
