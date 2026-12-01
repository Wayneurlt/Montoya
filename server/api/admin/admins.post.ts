import bcrypt from 'bcryptjs'
import prisma from '~/lib/prisma'
import { requireAdmin, validateNewPassword } from '~/server/utils/adminAuth'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const body = await readBody<{ username?: unknown; password?: unknown }>(event)

  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  if (username.length < 3 || username.length > 100 || /\s/.test(username)) {
    throw createError({ statusCode: 400, statusMessage: 'Username must be 3–100 characters with no spaces' })
  }
  const password = validateNewPassword(body?.password)

  const existing = await prisma.admin.findFirst({
    where: { username: { equals: username, mode: 'insensitive' } },
    select: { id: true }
  })
  if (existing) {
    throw createError({ statusCode: 409, statusMessage: 'An admin with that username already exists' })
  }

  const admin = await prisma.admin.create({
    data: { username, password: await bcrypt.hash(password, 10) },
    select: { id: true, username: true, createdAt: true }
  })
  return { admin }
})
