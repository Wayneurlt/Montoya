import jwt from 'jsonwebtoken'
import type { EventHandlerRequest, H3Event } from 'h3'
import prisma from '~/lib/prisma'
import { JWT_SECRET } from './jwtSecret'

export const ADMIN_COOKIE = 'admin-token'
const SESSION_HOURS = 24
const REMEMBER_DAYS = 30

export interface AdminUser {
  adminId: number
  username: string
}

interface AdminTokenPayload extends AdminUser {
  iat: number
}

function unauthorized(message: string): never {
  throw createError({ statusCode: 401, statusMessage: message })
}

/**
 * Verifies the admin session cookie AND that the admin still exists.
 * Tokens issued before the admin's last password change are rejected, so
 * changing a password (or removing an admin) signs out every other device.
 */
export async function requireAdmin(event: H3Event<EventHandlerRequest>): Promise<AdminUser> {
  if (event.context.admin) return event.context.admin as AdminUser

  const token = getCookie(event, ADMIN_COOKIE)
  if (!token) unauthorized('Authentication required')

  let decoded: AdminTokenPayload
  try {
    decoded = jwt.verify(token, JWT_SECRET) as AdminTokenPayload
  } catch {
    unauthorized('Invalid or expired session')
  }

  const admin = await prisma.admin.findUnique({
    where: { id: decoded.adminId },
    select: { id: true, username: true, updatedAt: true }
  })
  if (!admin) unauthorized('Admin account no longer exists')

  // `updatedAt` only changes when the password changes (username is immutable).
  if (decoded.iat < Math.floor(admin.updatedAt.getTime() / 1000)) {
    unauthorized('Session expired after a password change')
  }

  const user: AdminUser = { adminId: admin.id, username: admin.username }
  event.context.admin = user
  return user
}

export function issueAdminSession(
  event: H3Event<EventHandlerRequest>,
  admin: { id: number; username: string },
  remember = false
) {
  const maxAge = remember ? REMEMBER_DAYS * 24 * 60 * 60 : SESSION_HOURS * 60 * 60
  const token = jwt.sign({ adminId: admin.id, username: admin.username }, JWT_SECRET, {
    expiresIn: maxAge
  })
  setCookie(event, ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge
  })
}

export function clearAdminSession(event: H3Event<EventHandlerRequest>) {
  deleteCookie(event, ADMIN_COOKIE, { path: '/' })
}

export const MIN_PASSWORD_LENGTH = 8

export function validateNewPassword(password: unknown): string {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw createError({
      statusCode: 400,
      statusMessage: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
    })
  }
  if (password.length > 200) {
    throw createError({ statusCode: 400, statusMessage: 'Password is too long' })
  }
  return password
}
