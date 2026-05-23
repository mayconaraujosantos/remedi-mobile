import { Stack, router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from '@/store/auth.store'
import { notificationService } from '@/services/notification.service'
import { syncQueueService } from '@/services/sync-queue.service'
import { ThemeProvider, useTheme } from '@/theme'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 minutos
    },
  },
})

export default function RootLayout() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RootNavigator />
      </QueryClientProvider>
    </ThemeProvider>
  )
}

function RootNavigator() {
  const { loadUser, isLoading, isAuthenticated } = useAuthStore()
  const { isDark, colors } = useTheme()

  useEffect(() => {
    loadUser()
  }, [])

  useEffect(() => {
    if (isLoading) return

    if (isAuthenticated) {
      notificationService.registerForPushNotificationsAsync()
      notificationService.setupNotificationListeners()
      syncQueueService.initialize()
    }

    return () => {
      notificationService.removeNotificationListeners()
      syncQueueService.destroy()
    }
  }, [isLoading, isAuthenticated])

  useEffect(() => {
    if (isLoading) return
    if (isAuthenticated) {
      router.replace('/(app)/reminders')
    } else {
      router.replace('/(auth)/login')
    }
  }, [isLoading, isAuthenticated])

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  )
}
