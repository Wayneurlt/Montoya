import prisma from '~/lib/prisma'
import { parseQuestionQuery } from '~/server/utils/questionQuery'

export default defineEventHandler(async (event) => {
  const { limit, intensity } = parseQuestionQuery(event)

  try {
    const questions = await prisma.gameCard.findMany({
      where: { gameType: 'DO_OR_DRINK', type: 'DO', ...(intensity ? { intensity } : {}) },
      select: { id: true, text: true, intensity: true, drinkAmount: true },
      orderBy: { timesUsed: 'asc' }, // prefer less-played cards
      take: limit
    })
    if (!questions.length) console.warn('⚠️ No questions found in database for DO_OR_DRINK')
    return { questions }
  } catch (error) {
    console.error('Error fetching do or drink questions:', error)
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch questions' })
  }
})
