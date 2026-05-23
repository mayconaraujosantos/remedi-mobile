import { apiClient } from './client'
import type { Medication, DoseEvent } from '@/types/api'

export const medicationService = {
  // backend.yml: POST /medications/
  create: async (data: Omit<Medication, 'id' | 'active'>): Promise<Medication> => {
    const response = await apiClient.post<Medication>('/medications/', data)
    return response.data
  },

  // backend.yml: GET /medications/
  list: async (): Promise<Medication[]> => {
    const response = await apiClient.get('/medications/')
    const raw = response.data
    console.log('[Medications] raw:', JSON.stringify(raw).substring(0, 500))

    if (Array.isArray(raw)) return raw as Medication[]
    if (Array.isArray(raw?.data)) return raw.data as Medication[]
    if (Array.isArray(raw?.items)) return raw.items as Medication[]
    console.warn('[Medications] Formato inesperado:', Object.keys(raw ?? {}))
    return []
  },

  // backend.yml: não tem GET /medications/{id} — usa a lista
  getById: async (id: string): Promise<Medication> => {
    const response = await apiClient.get<Medication>(`/medications/${id}`)
    return response.data
  },

  // backend.yml: PUT /medications/{id}
  update: async (id: string, data: Partial<Medication>): Promise<Medication> => {
    const response = await apiClient.put<Medication>(`/medications/${id}`, { id, ...data })
    return response.data
  },

  // backend.yml: DELETE /medications/{id}
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/medications/${id}`)
  },

  // backend.yml: GET /medications/{id}/doses
  getDoses: async (id: string): Promise<DoseEvent[]> => {
    const response = await apiClient.get<DoseEvent[]>(`/medications/${id}/doses`)
    return response.data
  },

  // backend.yml: POST /medications/{id}/doses/ad-hoc
  registerAdHocDose: async (id: string): Promise<DoseEvent> => {
    const response = await apiClient.post<DoseEvent>(`/medications/${id}/doses/ad-hoc`)
    return response.data
  },
}
