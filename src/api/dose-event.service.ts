import { apiClient } from './client'
import type { DoseEvent, PaginatedResponse } from '@/types/api'

export const doseEventService = {
  // backend.yml: GET /dose-events/  (trailing slash)
  list: async (params: {
    from: string
    to: string
    status?: string
    prescription_id?: string
    page?: number
    per_page?: number
  }): Promise<PaginatedResponse<DoseEvent>> => {
    const response = await apiClient.get('/dose-events/', { params })
    const raw = response.data
    console.log('[DoseEvents] params:', JSON.stringify(params))
    console.log('[DoseEvents] raw:', JSON.stringify(raw).substring(0, 500))

    // backend.yml define: { items: DoseEvent[], pagination: Pagination }
    if (Array.isArray(raw?.items)) {
      return raw as PaginatedResponse<DoseEvent>
    }
    // fallbacks para variações comuns
    if (Array.isArray(raw)) {
      return { items: raw, pagination: { page: 1, per_page: raw.length, total: raw.length, total_pages: 1, has_next: false, has_prev: false } }
    }
    if (Array.isArray(raw?.data)) {
      return { items: raw.data, pagination: raw.pagination ?? {} }
    }
    console.warn('[DoseEvents] Formato inesperado:', Object.keys(raw ?? {}))
    return { items: [], pagination: { page: 1, per_page: 0, total: 0, total_pages: 0, has_next: false, has_prev: false } }
  },

  // backend.yml: GET /dose-events/{id}
  getById: async (id: string): Promise<DoseEvent> => {
    const response = await apiClient.get<DoseEvent>(`/dose-events/${id}`)
    return response.data
  },

  // backend.yml: PATCH /medications/doses/{id}/take
  take: async (id: string): Promise<void> => {
    await apiClient.patch(`/medications/doses/${id}/take`)
  },

  // backend.yml: PATCH /medications/doses/{id}/skip
  skip: async (id: string): Promise<void> => {
    await apiClient.patch(`/medications/doses/${id}/skip`)
  },

  // backend.yml: POST /dose-events/{id}/snooze  (minutes: 5–120)
  snooze: async (id: string, minutes: number): Promise<DoseEvent> => {
    const response = await apiClient.post<DoseEvent>(`/dose-events/${id}/snooze`, { minutes })
    return response.data
  },

  // backend.yml: POST /dose-events/batch
  batchAction: async (
    events: Array<{ id: string; action: 'took' | 'skipped' }>
  ): Promise<unknown> => {
    const response = await apiClient.post('/dose-events/batch', { events })
    return response.data
  },
}
