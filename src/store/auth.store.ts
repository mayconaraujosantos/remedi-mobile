import { create } from 'zustand'
import * as SecureStore from 'expo-secure-store'
import { authService } from '@/api/auth.service'
import type { UserProfile, RegisterPayload } from '@/types/api'

interface AuthState {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
  loadUser: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    set({ isLoading: true })
    try {
      const tokens = await authService.login(email, password)
      await SecureStore.setItemAsync('accessToken', tokens.accessToken)
      await SecureStore.setItemAsync('refreshToken', tokens.refreshToken)
      await get().loadUser()
    } finally {
      set({ isLoading: false })
    }
  },

  register: async (data) => {
    set({ isLoading: true })
    try {
      const tokens = await authService.register(data)
      await SecureStore.setItemAsync('accessToken', tokens.accessToken)
      await SecureStore.setItemAsync('refreshToken', tokens.refreshToken)
      await get().loadUser()
    } finally {
      set({ isLoading: false })
    }
  },

  loadUser: async () => {
    set({ isLoading: true })
    try {
      const token = await SecureStore.getItemAsync('accessToken')
      if (!token) {
        set({ user: null, isAuthenticated: false })
        return
      }
      const user = await authService.getMe()
      set({ user, isAuthenticated: true })
    } catch {
      // Token inválido ou expirado sem refresh possível
      set({ user: null, isAuthenticated: false })
    } finally {
      set({ isLoading: false })
    }
  },

  logout: async () => {
    try {
      await authService.logout()
    } catch {
      // ignora erro no backend
    } finally {
      await SecureStore.deleteItemAsync('accessToken')
      await SecureStore.deleteItemAsync('refreshToken')
      set({ user: null, isAuthenticated: false })
    }
  },
}))
