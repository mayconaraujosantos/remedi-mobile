import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert } from 'react-native'
import NetInfo from '@react-native-community/netinfo'
import { doseEventService } from '@/api/dose-event.service'
import { syncQueueService } from '@/services/sync-queue.service'

const OFFLINE_QUEUED = 'OFFLINE_ACTION_QUEUED'

function showOfflineAlert() {
  Alert.alert(
    'Ação agendada',
    'Você está offline. Esta ação será sincronizada quando a conexão for restaurada.',
    [{ text: 'OK' }]
  )
}

// ─── Take dose (online ou offline) ───────────────────────────────────────────

export const useOfflineTakeDose = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (doseId: string) => {
      const net = await NetInfo.fetch()
      if (net.isConnected && net.isInternetReachable) {
        return doseEventService.take(doseId)
      }
      await syncQueueService.addToQueue({ type: 'TAKE_DOSE', payload: { doseId } })
      throw new Error(OFFLINE_QUEUED)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
      queryClient.invalidateQueries({ queryKey: ['adherence'] })
    },
    onError: (error: Error) => {
      if (error.message === OFFLINE_QUEUED) {
        showOfflineAlert()
      } else {
        Alert.alert('Erro', 'Não foi possível registrar a dose. Tente novamente.')
      }
    },
  })
}

// ─── Skip dose (online ou offline) ───────────────────────────────────────────

export const useOfflineSkipDose = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (doseId: string) => {
      const net = await NetInfo.fetch()
      if (net.isConnected && net.isInternetReachable) {
        return doseEventService.skip(doseId)
      }
      await syncQueueService.addToQueue({ type: 'SKIP_DOSE', payload: { doseId } })
      throw new Error(OFFLINE_QUEUED)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
      queryClient.invalidateQueries({ queryKey: ['adherence'] })
    },
    onError: (error: Error) => {
      if (error.message === OFFLINE_QUEUED) {
        showOfflineAlert()
      } else {
        Alert.alert('Erro', 'Não foi possível pular a dose.')
      }
    },
  })
}

// ─── Snooze dose (online ou offline) ─────────────────────────────────────────

export const useOfflineSnoozeDose = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ doseId, minutes }: { doseId: string; minutes: number }) => {
      const net = await NetInfo.fetch()
      if (net.isConnected && net.isInternetReachable) {
        return doseEventService.snooze(doseId, minutes)
      }
      await syncQueueService.addToQueue({ type: 'SNOOZE_DOSE', payload: { doseId, minutes } })
      throw new Error(OFFLINE_QUEUED)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
    },
    onError: (error: Error) => {
      if (error.message !== OFFLINE_QUEUED) {
        Alert.alert('Erro', 'Não foi possível adiar a dose.')
      } else {
        showOfflineAlert()
      }
    },
  })
}
