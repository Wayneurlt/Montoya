import bcrypt from 'bcryptjs'
import prisma from '~/lib/prisma'
import { issueAdminSession } from '~/server/utils/adminAuth'
import { assertLoginAllowed, clearLoginFailures, recordLoginFailure } from '~/server/utils/loginRateLimit'

// Compared against when the username is unknown, so response timing
// doesn't reveal which usernames exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)

export default defineEventHandler(async (event) => {
  const body = await readBody<{ username?: unknown; password?: unknown; rememberMe?: unknown }>(event)
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!username || !password) {
    throw createError({ statusCode: 400, statusMessage: 'Username and password are required' })
  }

  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const limitKey = `${ip}|${username.toLowerCase()}`
  assertLoginAllowed(limitKey)

  const admin = await prisma.admin.findFirst({
    where: { username: { equals: username, mode: 'insensitive' } }
  })

  const valid = await bcrypt.compare(password, admin?.password ?? DUMMY_HASH)
  if (!admin || !valid) {
    recordLoginFailure(limitKey)
    throw createError({ statusCode: 401, statusMessage: 'Invalid username or password' })
  }

  clearLoginFailures(limitKey)
  issueAdminSession(event, admin, body?.rememberMe === true)

  return {
    success: true,
    user: { id: admin.id, username: admin.username }
  }
})
