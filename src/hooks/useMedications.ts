import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { medicationService } from '@/api/medication.service'
import type { Medication } from '@/types/api'

export const useMedications = () =>
  useQuery({
    queryKey: ['medications'],
    queryFn: medicationService.list,
  })

export const useMedication = (id: string) =>
  useQuery({
    queryKey: ['medication', id],
    queryFn: () => medicationService.getById(id),
    enabled: !!id,
  })

export const useCreateMedication = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Omit<Medication, 'id' | 'active'>) =>
      medicationService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] })
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
    },
  })
}

export const useUpdateMedication = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Medication> }) =>
      medicationService.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['medications'] })
      queryClient.invalidateQueries({ queryKey: ['medication', id] })
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
    },
  })
}

export const useDeleteMedication = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => medicationService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] })
      queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
    },
  })
}
