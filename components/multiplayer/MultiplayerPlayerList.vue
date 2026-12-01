<template>
  <div class="card-poster p-4 sm:p-5 mt-5 sm:mt-6">
    <div class="flex items-center justify-between gap-2 mb-4 flex-wrap">
      <h3 class="eyebrow">Players · {{ players.length }}</h3>
      <span v-if="currentTurnPlayer" class="text-xs font-semibold text-volt flex items-center gap-1.5">
        <span class="live-dot !bg-volt" />
        {{ currentTurnPlayer.nickname }}'s turn
      </span>
    </div>
    <TransitionGroup tag="div" name="plist" class="grid grid-cols-2 sm:grid-cols-3 gap-2">
      <div
        v-for="player in players"
        :key="player.socketId"
        class="player-chip"
        :class="{ 'is-turn': isTurn(player), 'is-host': player.isHost }"
      >
        <span class="avatar w-8 h-8 text-xs" :class="isTurn(player) ? '' : player.isHost ? 'is-volt' : 'is-iris'">
          {{ player.nickname?.charAt(0)?.toUpperCase() }}
        </span>
        <span class="min-w-0 flex-1 text-left">
          <span class="block text-sm font-semibold truncate">{{ player.nickname }}</span>
          <span class="flex items-center gap-1 text-[10px] uppercase tracking-wider text-paper/45">
            <Icon v-if="player.isHost" icon="mdi:crown" class="w-3 h-3 text-volt" />
            <template v-if="isTurn(player)">Playing</template>
            <template v-else-if="player.isHost">Host</template>
            <template v-else>Ready</template>
          </span>
        </span>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
// Shared player-list card for every multiplayer game screen. Turn-highlighting
// (used by turn-based games like Truth or Dare, Do or Drink, Dice of Desire)
// is opt-in via `currentTurnSocketId` — leave it unset for the voting games
// (Never Have I Ever, Would You Rather, Most Likely To) to get the plain list.
import { computed } from 'vue'
import { Icon } from '@iconify/vue'

interface PlayerListPlayer {
  socketId: string
  nickname: string
  isHost: boolean
  [key: string]: any
}

interface Props {
  players: readonly PlayerListPlayer[]
  /** socketId of the player whose turn it currently is, for turn-based games. */
  currentTurnSocketId?: string | null
}

const props = defineProps<Props>()

const isTurn = (player: PlayerListPlayer) =>
  !!props.currentTurnSocketId && player.socketId === props.currentTurnSocketId

const currentTurnPlayer = computed(() => {
  if (!props.currentTurnSocketId) return null
  return props.players.find(p => p.socketId === props.currentTurnSocketId) || null
})
</script>

<style scoped>
.player-chip {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.55rem 0.65rem;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.07);
  transition: border-color 0.3s ease, background-color 0.3s ease, box-shadow 0.3s ease, transform 0.4s var(--ease-spring);
}
.player-chip.is-turn {
  background: rgba(255, 45, 111, 0.12);
  border-color: rgba(255, 45, 111, 0.6);
  box-shadow: 0 10px 30px -12px rgba(255, 45, 111, 0.6);
  transform: translateY(-2px);
}
.plist-enter-active {
  transition: opacity 0.4s ease, transform 0.5s var(--ease-spring);
}
.plist-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
  position: absolute;
}
.plist-enter-from,
.plist-leave-to {
  opacity: 0;
  transform: scale(0.85);
}
.plist-move {
  transition: transform 0.4s var(--ease-out-expo);
}
</style>
