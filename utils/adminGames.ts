// Shared labels/metadata for the admin question tools.

export const GAME_LABELS: Record<string, string> = {
  TRUTH_OR_DARE: 'Truth or Dare',
  DO_OR_DRINK: 'Do or Drink',
  DICE_OF_DESIRE: 'Dice of Desire',
  NEVER_HAVE_I_EVER: 'Never Have I Ever',
  MOST_LIKELY_TO: 'Most Likely To',
  WOULD_YOU_RATHER: 'Would You Rather',
  // Not database-backed (no cards to manage) but they appear in session stats.
  IMPOSTER: 'Imposter',
  MR_WHITE: 'Mr. White',
  CHARADES: 'Charades'
}

export const GAME_ICONS: Record<string, string> = {
  TRUTH_OR_DARE: '🎯',
  DO_OR_DRINK: '🍺',
  DICE_OF_DESIRE: '🎲',
  NEVER_HAVE_I_EVER: '🙋',
  MOST_LIKELY_TO: '🤔',
  WOULD_YOU_RATHER: '🤷'
}

/** Games whose questions live in GroupGameQuestion (support active/inactive). */
export const GROUP_GAMES = ['NEVER_HAVE_I_EVER', 'MOST_LIKELY_TO', 'WOULD_YOU_RATHER']

/** Games admins can author from the UI (Dice of Desire is seeded only). */
export const EDITABLE_GAMES = ['TRUTH_OR_DARE', 'DO_OR_DRINK', ...GROUP_GAMES]

export const INTENSITY = [
  { level: 1, label: 'Mild', emoji: '😊', desc: 'Safe for everyone' },
  { level: 2, label: 'Light', emoji: '😏', desc: 'Slightly playful, good for warming up' },
  { level: 3, label: 'Medium', emoji: '😈', desc: 'Getting interesting' },
  { level: 4, label: 'Spicy', emoji: '🔥', desc: 'Bold and daring' },
  { level: 5, label: 'Wild', emoji: '💀', desc: 'Only for the brave' }
]

export const DRINK_AMOUNTS = ['1 sip', '2 sips', '3 sips', '1 gulp', '2 gulps', '3 gulps', 'shot', 'finish drink']
