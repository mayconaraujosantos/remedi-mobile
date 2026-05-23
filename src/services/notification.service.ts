import * as Notifications from 'expo-notifications'
import * as Device from 'expo-device'
import { Platform } from 'react-native'
import { apiClient } from '@/api/client'
import { router } from 'expo-router'

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface NotificationPayload {
  doseEventId?: string
  medicationName?: string
  doseAmount?: number
  doseUnit?: string
  dosageForm?: string
  scheduledAt?: string
  type?: 'DOSE_REMINDER' | 'SNOOZE' | 'MISSED_DOSE' | 'ADHERENCE_REPORT'
}

// ─── Handler de foreground ────────────────────────────────────────────────────
// SDK 55 usa shouldShowBanner + shouldShowList (não shouldShowAlert)

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
})

// ─── Serviço ──────────────────────────────────────────────────────────────────

class NotificationService {
  private static instance: NotificationService
  private notificationListener: Notifications.EventSubscription | null = null
  private responseListener: Notifications.EventSubscription | null = null

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService()
    }
    return NotificationService.instance
  }

  async registerForPushNotificationsAsync(): Promise<string | null> {
    if (!Device.isDevice) {
      console.log('[Push] Requer dispositivo físico')
      return null
    }

    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync()
      let finalStatus = existingStatus

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync()
        finalStatus = status
      }

      if (finalStatus !== 'granted') {
        console.log('[Push] Permissão negada')
        return null
      }

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('dose_reminders', {
          name: 'Lembretes de Dose',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#2563EB',
          enableVibrate: true,
          enableLights: true,
        })
      }

      const tokenData = await Notifications.getExpoPushTokenAsync()
      const pushToken = tokenData.data

      await this.registerDeviceToken(pushToken)
      console.log('[Push] Token registrado:', pushToken)
      return pushToken
    } catch (error) {
      console.error('[Push] Erro ao registrar:', error)
      return null
    }
  }

  private async registerDeviceToken(pushToken: string): Promise<void> {
    // backend.yml: POST /me/devices/  (trailing slash)
    await apiClient.post('/me/devices/', {
      platform: Platform.OS as 'ios' | 'android',
      pushToken,
    })
  }

  setupNotificationListeners(): void {
    this.notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('[Push] Recebida:', notification.request.content.title)
      }
    )

    this.responseListener = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as NotificationPayload
        console.log('[Push] Tocada:', data)

        switch (data.type) {
          case 'DOSE_REMINDER':
            if (data.doseEventId) {
              router.push(`/(app)/dose/${data.doseEventId}`)
            }
            break
          case 'ADHERENCE_REPORT':
            router.push('/(app)/adherence')
            break
        }
      }
    )
  }

  removeNotificationListeners(): void {
    this.notificationListener?.remove()
    this.responseListener?.remove()
  }

  async scheduleLocalNotification(
    title: string,
    body: string,
    data: Record<string, unknown>,
    trigger?: Notifications.NotificationTriggerInput
  ): Promise<string> {
    return Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: true },
      trigger: trigger ?? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1 },
    })
  }

  async cancelScheduledNotification(id: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(id)
  }

  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync()
  }
}

export const notificationService = NotificationService.getInstance()
