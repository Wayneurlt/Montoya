import { ref, onMounted, onBeforeUnmount } from 'vue'
import { io, type Socket } from 'socket.io-client'

export interface RealtimeStats {
  totalActiveUsers: number
  usersInGames: number
  usersInLobby: number
  usersOnPages: Record<string, number>
  activeRooms: number
  popularGames: Record<string, number>
  usersByHour: number[]
  peakUsers?: number
}

const POLL_MS = 10_000

export const useAdminAnalytics = () => {
  const realtimeStats = ref<RealtimeStats | null>(null)
  const isConnected = ref(false)
  const reconnecting = ref(false)
  const lastUpdate = ref<number | null>(null)
  let socket: Socket | null = null
  let interval: ReturnType<typeof setInterval> | null = null
  let inFlight = false

  const connect = () => {
    if (typeof window === 'undefined' || socket) return
    const config = useRuntimeConfig()
    const serverUrl = (config.public.socketUrl as string) || window.location.origin

    socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000
    })

    socket.on('connect', () => {
      isConnected.value = true
      reconnecting.value = false
      socket?.emit('admin:join-analytics')
    })
    socket.on('disconnect', () => {
      isConnected.value = false
    })
    socket.io.on('reconnect_attempt', () => {
      reconnecting.value = true
    })
    socket.on('connect_error', () => {
      isConnected.value = false
    })
    socket.on('analytics:update', (stats: RealtimeStats) => {
      realtimeStats.value = stats
      lastUpdate.value = Date.now()
    })
  }

  const disconnect = () => {
    if (!socket) return
    socket.emit('admin:leave-analytics')
    socket.removeAllListeners()
    socket.io.removeAllListeners()
    socket.disconnect()
    socket = null
    isConnected.value = false
  }

  const fetchStats = async () => {
    if (inFlight) return
    inFlight = true
    try {
      realtimeStats.value = await $fetch<RealtimeStats>('/api/admin/realtime-stats')
      lastUpdate.value = Date.now()
    } catch (error) {
      console.error('Failed to fetch real-time stats:', error)
    } finally {
      inFlight = false
    }
  }

  // Polling is only a fallback for when the socket is down; skip it while the
  // tab is hidden so a backgrounded dashboard doesn't hammer the server.
  const tick = () => {
    if (document.visibilityState === 'visible' && !isConnected.value) fetchStats()
  }
  const onVisibility = () => {
    if (document.visibilityState === 'visible') fetchStats()
  }

  onMounted(() => {
    connect()
    fetchStats()
    interval = setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', onVisibility)
  })

  onBeforeUnmount(() => {
    disconnect()
    if (interval) clearInterval(interval)
    document.removeEventListener('visibilitychange', onVisibility)
  })

  return { realtimeStats, isConnected, reconnecting, lastUpdate, connect, disconnect, fetchStats }
}
