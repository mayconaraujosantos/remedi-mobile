import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { doseEventService } from '@/api/dose-event.service'

// ─── Queries ──────────────────────────────────────────────────────────────────

export const useDoseEvents = (params: {
  from: Date
  to: Date
  status?: string
  prescription_id?: string
  page?: number
  per_page?: number
}) => {
  return useQuery({
    queryKey: ['doseEvents', params],
    queryFn: () =>
      doseEventService.list({
        ...params,
        from: params.from.toISOString(),
        to: params.to.toISOString(),
      }),
  })
}

export const useDoseEvent = (id: string) => {
  return useQuery({
    queryKey: ['doseEvent', id],
    queryFn: () => doseEventService.getById(id),
    enabled: !!id,
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export const useTakeDose = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => doseEventService.take(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
      queryClient.invalidateQueries({ queryKey: ['adherence'] })
    },
  })
}

export const useSkipDose = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => doseEventService.skip(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
      queryClient.invalidateQueries({ queryKey: ['adherence'] })
    },
  })
}

export const useSnoozeDose = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, minutes }: { id: string; minutes: number }) =>
      doseEventService.snooze(id, minutes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
    },
  })
}
