import { Prisma } from '@prisma/client'

export const CARD_GAME_TYPES = ['TRUTH_OR_DARE', 'DO_OR_DRINK', 'DICE_OF_DESIRE'] as const
export const GROUP_GAME_TYPES = ['NEVER_HAVE_I_EVER', 'MOST_LIKELY_TO', 'WOULD_YOU_RATHER'] as const
export const CARD_TYPES = ['TRUTH', 'DARE', 'DO'] as const

export const TEXT_MIN = 3
export const TEXT_MAX = 500

function bad(message: string): never {
  throw createError({ statusCode: 400, statusMessage: message })
}

export function parseId(raw: string | undefined): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) bad('Invalid id')
  return id
}

export function parseText(raw: unknown): string {
  if (typeof raw !== 'string') bad('Question text is required')
  const text = raw.trim().replace(/\s+/g, ' ')
  if (text.length < TEXT_MIN) bad(`Question text must be at least ${TEXT_MIN} characters`)
  if (text.length > TEXT_MAX) bad(`Question text cannot exceed ${TEXT_MAX} characters`)
  return text
}

export function parseIntensity(raw: unknown): number {
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 1 || n > 5) bad('Intensity must be a whole number from 1 to 5')
  return n
}

export function parseDrinkAmount(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null
  if (typeof raw !== 'string') bad('Invalid drink amount')
  const value = raw.trim()
  if (value.length > 40) bad('Drink amount is too long')
  return value || null
}

export function parseOneOf<T extends readonly string[]>(raw: unknown, allowed: T, label: string): T[number] {
  if (typeof raw !== 'string' || !allowed.includes(raw)) bad(`Invalid ${label}`)
  return raw as T[number]
}

/** Turn Prisma "record not found" into a 404 instead of a 500. */
export function rethrowNotFound(error: unknown, what = 'Question'): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
    throw createError({ statusCode: 404, statusMessage: `${what} not found` })
  }
  throw error
}
