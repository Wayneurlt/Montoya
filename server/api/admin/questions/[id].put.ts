import prisma from '~/lib/prisma'
import { requireAdmin } from '~/server/utils/adminAuth'
import { parseId, parseIntensity, parseText, rethrowNotFound } from '~/server/utils/questionValidation'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = parseId(getRouterParam(event, 'id'))
  const body = await readBody<Record<string, unknown>>(event)

  if (body?.isActive !== undefined && typeof body.isActive !== 'boolean') {
    throw createError({ statusCode: 400, statusMessage: 'isActive must be true or false' })
  }

  try {
    return await prisma.groupGameQuestion.update({
      where: { id },
      data: {
        ...(body?.text !== undefined ? { text: parseText(body.text) } : {}),
        ...(body?.intensity !== undefined ? { intensity: parseIntensity(body.intensity) } : {}),
        ...(body?.isActive !== undefined ? { isActive: body.isActive as boolean } : {})
      }
    })
  } catch (error) {
    rethrowNotFound(error)
  }
})
