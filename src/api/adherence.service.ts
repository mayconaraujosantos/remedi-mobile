import { apiClient } from './client'
import type { AdherenceSummary, AdherenceLog, PaginatedResponse } from '@/types/api'

export const adherenceService = {
  // backend.yml: GET /adherence/summary
  getSummary: async (
    from: string,
    to: string,
    prescription_id?: string
  ): Promise<AdherenceSummary> => {
    const response = await apiClient.get<AdherenceSummary>('/adherence/summary', {
      params: { from, to, prescription_id },
    })
    return response.data
  },

  // backend.yml: GET /adherence/history  → { items: AdherenceLog[], pagination }
  getHistory: async (params: {
    from: string
    to: string
    prescription_id?: string
    page?: number
    per_page?: number
  }): Promise<PaginatedResponse<AdherenceLog>> => {
    const response = await apiClient.get<PaginatedResponse<AdherenceLog>>(
      '/adherence/history',
      { params }
    )
    return response.data
  },
}
