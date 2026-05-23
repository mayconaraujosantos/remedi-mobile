import { useQuery } from '@tanstack/react-query'
import { adherenceService } from '@/api/adherence.service'
import { subDays, startOfDay, endOfDay } from 'date-fns'

// ─── Summary ──────────────────────────────────────────────────────────────────

export const useAdherenceSummary = (params: {
  from: Date
  to: Date
  prescription_id?: string
}) =>
  useQuery({
    queryKey: ['adherence', 'summary', params],
    queryFn: () =>
      adherenceService.getSummary(
        params.from.toISOString(),
        params.to.toISOString(),
        params.prescription_id
      ),
  })

// ─── History ──────────────────────────────────────────────────────────────────

export const useAdherenceHistory = (params: {
  from: Date
  to: Date
  prescription_id?: string
  page?: number
  per_page?: number
}) =>
  useQuery({
    queryKey: ['adherence', 'history', params],
    queryFn: () =>
      adherenceService.getHistory({
        from: params.from.toISOString(),
        to: params.to.toISOString(),
        prescription_id: params.prescription_id,
        page: params.page ?? 1,
        per_page: params.per_page ?? 30,
      }),
  })

// ─── Preset de períodos ───────────────────────────────────────────────────────

export type PeriodPreset = '7d' | '30d' | '90d'

export function periodToDates(preset: PeriodPreset): { from: Date; to: Date } {
  const to = endOfDay(new Date())
  const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90
  return { from: startOfDay(subDays(new Date(), days - 1)), to }
}
