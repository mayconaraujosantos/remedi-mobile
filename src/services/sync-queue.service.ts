import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'
import { apiClient } from '@/api/client'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface QueuedAction {
  id: string
  type: 'TAKE_DOSE' | 'SKIP_DOSE' | 'SNOOZE_DOSE' | 'CREATE_MEDICATION' | 'UPDATE_MEDICATION'
  payload: Record<string, unknown>
  timestamp: number
  retryCount: number
}

const QUEUE_KEY = 'sync_queue'
const MAX_RETRIES = 5

// ─── Serviço ──────────────────────────────────────────────────────────────────

class SyncQueueService {
  private static instance: SyncQueueService
  private isProcessing = false
  private syncInterval: ReturnType<typeof setInterval> | null = null

  static getInstance(): SyncQueueService {
    if (!SyncQueueService.instance) {
      SyncQueueService.instance = new SyncQueueService()
    }
    return SyncQueueService.instance
  }

  async initialize(): Promise<void> {
    await this.processQueue()
    this.startPeriodicSync()
    this.setupNetworkListener()
  }

  private setupNetworkListener(): void {
    NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable) {
        console.log('[SyncQueue] Conexão restaurada, processando fila...')
        this.processQueue()
      }
    })
  }

  private startPeriodicSync(): void {
    this.syncInterval = setInterval(() => this.processQueue(), 5 * 60 * 1000)
  }

  async addToQueue(
    action: Omit<QueuedAction, 'id' | 'timestamp' | 'retryCount'>
  ): Promise<void> {
    const queue = await this.getQueue()
    queue.push({
      ...action,
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      timestamp: Date.now(),
      retryCount: 0,
    })
    await this.saveQueue(queue)
    await this.processQueue()
  }

  private async getQueue(): Promise<QueuedAction[]> {
    const raw = await AsyncStorage.getItem(QUEUE_KEY)
    return raw ? (JSON.parse(raw) as QueuedAction[]) : []
  }

  private async saveQueue(queue: QueuedAction[]): Promise<void> {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
  }

  async processQueue(): Promise<void> {
    if (this.isProcessing) return

    const netInfo = await NetInfo.fetch()
    if (!netInfo.isConnected || !netInfo.isInternetReachable) return

    this.isProcessing = true
    const queue = await this.getQueue()
    if (queue.length === 0) {
      this.isProcessing = false
      return
    }

    console.log(`[SyncQueue] Processando ${queue.length} ações...`)
    const failed: QueuedAction[] = []

    for (const action of queue) {
      const success = await this.executeAction(action)
      if (!success) {
        action.retryCount++
        if (action.retryCount < MAX_RETRIES) {
          failed.push(action)
        } else {
          console.error(`[SyncQueue] Ação ${action.id} descartada após ${MAX_RETRIES} tentativas`)
        }
      }
    }

    await this.saveQueue(failed)
    this.isProcessing = false
  }

  private async executeAction(action: QueuedAction): Promise<boolean> {
    try {
      switch (action.type) {
        case 'TAKE_DOSE':
          await apiClient.patch(`/medications/doses/${action.payload.doseId}/take`)
          break
        case 'SKIP_DOSE':
          await apiClient.patch(`/medications/doses/${action.payload.doseId}/skip`)
          break
        case 'SNOOZE_DOSE':
          await apiClient.post(`/dose-events/${action.payload.doseId}/snooze`, {
            minutes: action.payload.minutes,
          })
          break
        case 'CREATE_MEDICATION':
          await apiClient.post('/medications/', action.payload)
          break
        case 'UPDATE_MEDICATION':
          await apiClient.put(`/medications/${action.payload.id}`, action.payload)
          break
        default:
          return false
      }
      return true
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } }).response?.status
      // 401 sem refresh possível — remove da fila para não travar
      if (status === 401) return true
      return false
    }
  }

  async getQueueStatus(): Promise<{ pending: number }> {
    const queue = await this.getQueue()
    return { pending: queue.length }
  }

  async clearQueue(): Promise<void> {
    await AsyncStorage.removeItem(QUEUE_KEY)
  }

  destroy(): void {
    if (this.syncInterval) clearInterval(this.syncInterval)
  }
}

export const syncQueueService = SyncQueueService.getInstance()
