import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import {
  CARD_TYPES,
  parseDrinkAmount, parseId, parseIntensity, parseOneOf, parseText, rethrowNotFound
} from '~/server/utils/questionValidation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = parseId(getRouterParam(event, 'id'))
  const body = await readBody<Record<string, unknown>>(event)

  try {
    return await prisma.gameCard.update({
      where: { id },
      data: {
        ...(body?.text !== undefined ? { text: parseText(body.text) } : {}),
        ...(body?.intensity !== undefined ? { intensity: parseIntensity(body.intensity) } : {}),
        ...(body?.drinkAmount !== undefined ? { drinkAmount: parseDrinkAmount(body.drinkAmount) } : {}),
        ...(body?.type !== undefined ? { type: parseOneOf(body.type, CARD_TYPES, 'card type') } : {})
      }
    })
  } catch (error) {
    rethrowNotFound(error)
  }
})
