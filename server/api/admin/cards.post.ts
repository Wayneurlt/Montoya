import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import {
  CARD_GAME_TYPES, CARD_TYPES,
  parseDrinkAmount, parseIntensity, parseOneOf, parseText
} from '~/server/utils/questionValidation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody<Record<string, unknown>>(event)

  const gameType = parseOneOf(body?.gameType, CARD_GAME_TYPES, 'game type')
  const type = parseOneOf(body?.type, CARD_TYPES, 'card type')
  if (gameType === 'TRUTH_OR_DARE' && type === 'DO') {
    throw createError({ statusCode: 400, statusMessage: 'Truth or Dare cards must be TRUTH or DARE' })
  }

  return prisma.gameCard.create({
    data: {
      type,
      gameType,
      text: parseText(body?.text),
      intensity: body?.intensity === undefined ? 1 : parseIntensity(body.intensity),
      drinkAmount: parseDrinkAmount(body?.drinkAmount)
    }
  })
})
