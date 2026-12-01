import { onBeforeUnmount, onMounted } from 'vue'
import { getUserId } from '~/composables/useAnalytics'

const DB_GAMES = ['truth-or-dare', 'do-or-drink', 'never-have-i-ever', 'most-likely-to', 'would-you-rather']
// Status messages some games put in the card slot; they aren't cards.
const NOT_A_CARD = /^(questions are loading|error loading|loading|no (more )?questions)/i
const FLUSH_AT = 10
const FLUSH_AFTER_MS = 8000

interface Options {
  game: string
  /** Online rooms: only the host should count plays, or every phone counts the same card. */
  countPlays?: () => boolean
  players?: () => number
  mode?: 'local' | 'online'
}

/**
 * Tracks what happens in a game session:
 *  - every card shown (batched → /api/play/played, bumps the card's play count)
 *  - how long the session lasted and how many cards were played (→ /api/play/end)
 * Uses sendBeacon when the tab is closing so the last batch isn't lost.
 */
export function useCardTracking(options: Options) {
  const tracksCards = DB_GAMES.includes(options.game)
  let queue: string[] = []
  let timer: ReturnType<typeof setTimeout> | undefined
  let lastText = ''
  let cards = 0
  let startedAt = 0
  let ended = false

  function post(url: string, payload: unknown, closing: boolean) {
    const body = JSON.stringify(payload)
    if (closing && typeof navigator.sendBeacon === 'function') {
      if (navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }))) return
    }
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
      .catch(() => { /* analytics must never break the game */ })
  }

  function flush(closing = false) {
    clearTimeout(timer)
    timer = undefined
    if (!queue.length) return
    const texts = queue
    queue = []
    post('/api/play/played', { game: options.game, texts }, closing)
  }

  function cardShown(text: string | null | undefined) {
    const t = typeof text === 'string' ? text.trim() : ''
    if (!t || t === lastText || NOT_A_CARD.test(t)) return
    lastText = t
    cards++
    if (!tracksCards || (options.countPlays && !options.countPlays())) return
    queue.push(t)
    if (queue.length >= FLUSH_AT) flush()
    else if (!timer) timer = setTimeout(() => flush(), FLUSH_AFTER_MS)
  }

  function end(closing: boolean) {
    flush(closing)
    if (ended || !startedAt) return
    ended = true
    post('/api/play/end', {
      game: options.game,
      durationSec: Math.round((Date.now() - startedAt) / 1000),
      cards,
      players: options.players?.() ?? 0,
      mode: options.mode ?? 'local',
      clientId: getUserId()
    }, closing)
  }

  const onPageHide = () => end(true)
  // Coming back from the back/forward cache is a fresh session.
  const onPageShow = (e: PageTransitionEvent) => {
    if (e.persisted) { ended = false; startedAt = Date.now(); cards = 0; lastText = '' }
  }

  onMounted(() => {
    startedAt = Date.now()
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pageshow', onPageShow)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('pageshow', onPageShow)
    end(false)
  })

  return { cardShown }
}
