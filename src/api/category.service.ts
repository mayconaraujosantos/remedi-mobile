import { apiClient } from './client'
import type { Category } from '@/types/api'

export const categoryService = {
  list: async (): Promise<Category[]> => {
    const response = await apiClient.get('/categories/')
    const raw = response.data
    if (Array.isArray(raw)) return raw as Category[]
    if (Array.isArray(raw?.items)) return raw.items as Category[]
    if (Array.isArray(raw?.data)) return raw.data as Category[]
    return []
  },

  create: async (data: { name: string; color?: string }): Promise<Category> => {
    const response = await apiClient.post<Category>('/categories/', data)
    return response.data
  },

  update: async (id: string, data: { name?: string; color?: string }): Promise<Category> => {
    const response = await apiClient.put<Category>(`/categories/${id}`, { id, ...data })
    return response.data
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/categories/${id}`)
  },
}
