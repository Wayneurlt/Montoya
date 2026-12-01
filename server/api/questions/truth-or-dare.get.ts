import prisma from '~/lib/prisma'
import { parseQuestionQuery } from '~/server/utils/questionQuery'

export default defineEventHandler(async (event) => {
  const { query, limit, intensity } = parseQuestionQuery(event)
  const type = query.type === 'TRUTH' || query.type === 'DARE' ? query.type : undefined

  try {
    const questions = await prisma.gameCard.findMany({
      where: { gameType: 'TRUTH_OR_DARE', ...(type ? { type } : {}), ...(intensity ? { intensity } : {}) },
      select: { id: true, type: true, text: true, intensity: true },
      orderBy: { timesUsed: 'asc' }, // prefer less-played cards
      take: limit
    })
    return { questions }
  } catch (error) {
    console.error('Error fetching truth or dare questions:', error)
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch questions' })
  }
})
