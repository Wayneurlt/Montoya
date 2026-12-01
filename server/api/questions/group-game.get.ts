import prisma from '~/lib/prisma'
import { parseQuestionQuery } from '~/server/utils/questionQuery'

const GROUP_GAMES = ['NEVER_HAVE_I_EVER', 'MOST_LIKELY_TO', 'WOULD_YOU_RATHER'] as const

export default defineEventHandler(async (event) => {
  const { query, limit, intensity } = parseQuestionQuery(event)
  const gameType = query.gameType as (typeof GROUP_GAMES)[number]
  if (!GROUP_GAMES.includes(gameType)) {
    throw createError({ statusCode: 400, statusMessage: 'Valid gameType is required' })
  }

  try {
    const questions = await prisma.groupGameQuestion.findMany({
      where: { gameType, isActive: true, ...(intensity ? { intensity } : {}) },
      select: { id: true, text: true, intensity: true },
      orderBy: { timesUsed: 'asc' }, // prefer less-played cards
      take: limit
    })
    if (!questions.length) console.warn(`⚠️ No questions found in database for ${gameType}`)
    return { questions }
  } catch (error) {
    console.error('Error fetching group game questions:', error)
    throw createError({ statusCode: 500, statusMessage: 'Failed to fetch questions' })
  }
})
