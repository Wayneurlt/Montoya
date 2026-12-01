/**
 * Dice of Desire — the two dice, which pairs are allowed, and how a roll is
 * phrased. Shared by the pass-and-play page and the multiplayer component so
 * both always follow the same rules.
 *
 * ─────────────────────────────────────────────────────────────────────────
 *  TO CHANGE WHAT CAN PAIR WITH WHAT: edit `EXCLUDED_ACTIONS` below.
 *  Each body part lists the actions that must NEVER land with it.
 *  "Your Choice" (on either die) is always allowed.
 * ─────────────────────────────────────────────────────────────────────────
 */

export const YOUR_CHOICE = 'Your Choice'

export const BODY_PARTS = [
  'Lips',
  'Neck',
  'Hips',
  'Thighs',
  'Inner Thigh',
  'Crotch',
  'Below Navel',
  'Ass',
  'Nipples',
  'Boobs',
  YOUR_CHOICE,
] as const

export const ACTIONS = [
  'Kiss',
  'Lick',
  'Nibble',
  'Massage',
  'Caress',
  'Suck',
  'Gentle Bite',
  'Grab',
  'Trace with Finger',
  'Blow On',
  'Kiss and Suck',
  'Lick and Suck',
  'Tease',
  YOUR_CHOICE,
] as const

export type BodyPart = (typeof BODY_PARTS)[number]
export type Action = (typeof ACTIONS)[number]

/**
 * Pairs that should never be rolled. Reasons: physically awkward ("Massage
 * Lips"), nonsensical ("Suck Hips"), or unsafe ("Grab Neck", biting the crotch).
 */
export const EXCLUDED_ACTIONS: Partial<Record<BodyPart, Action[]>> = {
  Lips: ['Massage', 'Grab'],
  Neck: ['Grab'],
  Hips: ['Suck', 'Kiss and Suck', 'Lick and Suck', 'Blow On'],
  Thighs: ['Suck', 'Lick and Suck'],
  'Inner Thigh': ['Suck'],
  Crotch: ['Gentle Bite', 'Nibble'],
  'Below Navel': ['Grab', 'Suck'],
  Ass: ['Suck', 'Kiss and Suck', 'Lick and Suck'],
  Nipples: ['Grab'],
}

export function isCompatible(body: string, action: string): boolean {
  if (body === YOUR_CHOICE || action === YOUR_CHOICE) return true
  return !(EXCLUDED_ACTIONS[body as BodyPart] ?? []).includes(action as Action)
}

/** Every allowed action for a body part. */
export function actionsFor(body: string): Action[] {
  return ACTIONS.filter((a) => isCompatible(body, a))
}

export interface DiceRoll {
  body: BodyPart
  action: Action
  bodyIndex: number
  actionIndex: number
}

/**
 * Roll a guaranteed-valid pair, uniformly over all allowed pairs (so body
 * parts with fewer allowed actions aren't over-represented). No retry loop,
 * so it can't fail or spin.
 */
export function rollDicePair(random: () => number = Math.random): DiceRoll {
  const pairs: Array<[BodyPart, Action]> = []
  for (const body of BODY_PARTS) {
    for (const action of ACTIONS) {
      if (isCompatible(body, action)) pairs.push([body, action])
    }
  }
  const [body, action] = pairs[Math.floor(random() * pairs.length)]
  return {
    body,
    action,
    bodyIndex: BODY_PARTS.indexOf(body),
    actionIndex: ACTIONS.indexOf(action),
  }
}

/** Natural-language command, e.g. "Kiss their neck", "Trace a finger along their thighs". */
export function describeRoll(action: string, body: string): string {
  const anyAction = action === YOUR_CHOICE
  const anyBody = body === YOUR_CHOICE
  if (anyAction && anyBody) return 'Your choice — anything, anywhere'
  const part = anyBody ? 'anywhere you like' : `their ${body.toLowerCase()}`
  if (anyAction) return `Do whatever you want to ${part}`
  switch (action) {
    case 'Trace with Finger':
      return anyBody ? 'Trace a finger anywhere you like' : `Trace a finger along ${part}`
    case 'Blow On':
      return anyBody ? 'Blow softly anywhere you like' : `Blow softly on ${part}`
    case 'Gentle Bite':
      return `Gently bite ${part}`
    default:
      return `${action} ${part}`
  }
}
