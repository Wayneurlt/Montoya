import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import { GROUP_GAME_TYPES, parseIntensity, parseOneOf, parseText } from '~/server/utils/questionValidation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody<Record<string, unknown>>(event)

  return prisma.groupGameQuestion.create({
    data: {
      gameType: parseOneOf(body?.gameType, GROUP_GAME_TYPES, 'game type'),
      text: parseText(body?.text),
      intensity: body?.intensity === undefined ? 1 : parseIntensity(body.intensity),
      isActive: body?.isActive === undefined ? true : body.isActive === true
    }
  })
})
