import { apiClient } from './client'
import type { AuthTokens, RegisterPayload, UserProfile } from '@/types/api'

export const authService = {
  register: async (data: RegisterPayload): Promise<AuthTokens> => {
    const response = await apiClient.post<AuthTokens>('/auth/register', data)
    return response.data
  },

  login: async (email: string, password: string): Promise<AuthTokens> => {
    const response = await apiClient.post<AuthTokens>('/auth/login', { email, password })
    return response.data
  },

  refresh: async (refreshToken: string): Promise<AuthTokens> => {
    const response = await apiClient.post<AuthTokens>('/auth/refresh', { refreshToken })
    return response.data
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout')
  },

  getMe: async (): Promise<UserProfile> => {
    // backend.yml: GET /me/  (trailing slash obrigatória)
    const response = await apiClient.get<UserProfile>('/me/')
    return response.data
  },

  updateMe: async (data: {
    fullName?: string
    phone?: string
    timezone?: string
    locale?: string
  }): Promise<UserProfile> => {
    // backend.yml: PATCH /me/
    const response = await apiClient.patch<UserProfile>('/me/', data)
    return response.data
  },
}
