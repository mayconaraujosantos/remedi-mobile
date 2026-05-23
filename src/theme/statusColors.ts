import { colors } from './index'

export const STATUS_COLORS: Record<string, string> = {
  PENDING: colors.warning,
  NOTIFIED: colors.info,
  TAKEN: colors.success,
  SKIPPED: colors.gray,
  MISSED: colors.error,
  SNOOZED: colors.purple,
}

export const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  NOTIFIED: 'Notificada',
  TAKEN: 'Tomada',
  SKIPPED: 'Pulada',
  MISSED: 'Perdida',
  SNOOZED: 'Adiada',
}
