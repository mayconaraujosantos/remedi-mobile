import { useMutation } from '@tanstack/react-query'
import { authService } from '@/api/auth.service'
import { useAuthStore } from '@/store/auth.store'

export const useUpdateProfile = () => {
  const loadUser = useAuthStore((s) => s.loadUser)

  return useMutation({
    mutationFn: (data: {
      fullName?: string
      phone?: string
      timezone?: string
      locale?: string
    }) => authService.updateMe(data),
    // Recarrega o usuário no store após salvar
    onSuccess: () => loadUser(),
  })
}
