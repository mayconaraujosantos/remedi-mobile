import React, { useMemo, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { startOfDay, endOfDay, format } from 'date-fns'
import { useAuthStore } from '@/store/auth.store'
import { useDoseEvents } from '@/hooks/useDoseEvents'
import { useMedications } from '@/hooks/useMedications'
import { useOfflineTakeDose, useOfflineSkipDose, useOfflineSnoozeDose } from '@/hooks/useOfflineActions'
import { useTheme, spacing, radius, typography } from '@/theme'
import type { DoseEvent, Medication } from '@/types/api'
import type { AppColors } from '@/theme/colors'

// ─── Reminder Alert Modal ─────────────────────────────────────────────────────

function ReminderAlert({
  visible,
  dose,
  medName,
  doseDisplay,
  onDone,
  onSkip,
  onSnooze,
  colors,
}: {
  visible: boolean
  dose: DoseEvent | null
  medName: string
  doseDisplay: string
  onDone: () => void
  onSkip: () => void
  onSnooze: () => void
  colors: AppColors
}) {
  if (!dose) return null

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={alertStyles.overlay}>
        <View style={[alertStyles.card, { backgroundColor: colors.surface }]}>
          <Ionicons name="notifications-outline" size={40} color={colors.textMuted} />
          <Text style={[alertStyles.greeting, { color: colors.text }]}>
            Olá, são {format(new Date(dose.scheduledAt), 'HH:mm')}
          </Text>
          <Text style={[alertStyles.label, { color: colors.textMuted }]}>Tomar</Text>
          <Text style={[alertStyles.medName, { color: colors.primary }]}>{medName}</Text>
          <Text style={[alertStyles.dosage, { color: colors.textMuted }]}>
            {doseDisplay || '1 comprimido'}
          </Text>

          <View style={alertStyles.actions}>
            <TouchableOpacity style={[alertStyles.btnOutline, { borderColor: colors.border }]} onPress={onSkip}>
              <Text style={[alertStyles.btnOutlineText, { color: colors.textSecondary }]}>Pular</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[alertStyles.btnOutline, { borderColor: colors.border }]} onPress={onSnooze}>
              <Text style={[alertStyles.btnOutlineText, { color: colors.textSecondary }]}>Adiar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[alertStyles.btnPrimary, { backgroundColor: colors.primary }]} onPress={onDone}>
              <Text style={alertStyles.btnPrimaryText}>Feito</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const alertStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
  },
  greeting: { fontSize: typography.size.md, marginTop: spacing.md },
  label: { fontSize: typography.size.sm, marginTop: spacing.md },
  medName: { fontSize: typography.size['2xl'], fontWeight: typography.weight.bold, marginTop: spacing.xs },
  dosage: { fontSize: typography.size.base, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  btnOutline: {
    borderWidth: 1.5,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  btnOutlineText: { fontSize: typography.size.base, fontWeight: typography.weight.medium },
  btnPrimary: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  btnPrimaryText: { fontSize: typography.size.base, color: '#FFFFFF', fontWeight: typography.weight.semibold },
})

// ─── Time period helpers ──────────────────────────────────────────────────────

function getTimePeriod(hour: number): string {
  if (hour < 6) return 'Madrugada'
  if (hour < 9) return 'Manhã cedo'
  if (hour < 12) return 'Manhã'
  if (hour < 14) return 'Tarde (antes do almoço)'
  if (hour < 18) return 'Tarde'
  return 'Noite'
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function RemindersScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { user } = useAuthStore()
  const { colors } = useTheme()
  const today = new Date()

  const [alertDose, setAlertDose] = useState<DoseEvent | null>(null)

  const { data, isLoading, refetch, isFetching } = useDoseEvents({
    from: startOfDay(today),
    to: endOfDay(today),
    per_page: 100,
  })

  const { data: medications } = useMedications()
  const medicationMap = useMemo(() => {
    const map: Record<string, Medication> = {}
    medications?.forEach((m) => { map[m.id] = m })
    return map
  }, [medications])

  const takeDose = useOfflineTakeDose()
  const skipDose = useOfflineSkipDose()
  const snoozeDose = useOfflineSnoozeDose()

  const sections = useMemo(() => {
    const items = data?.items ?? []
    const grouped: Record<string, DoseEvent[]> = {}
    items.forEach((dose) => {
      const hour = new Date(dose.scheduledAt).getHours()
      const period = getTimePeriod(hour)
      if (!grouped[period]) grouped[period] = []
      grouped[period].push(dose)
    })
    return Object.entries(grouped).map(([title, doseList]) => ({
      title,
      data: doseList.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
    }))
  }, [data])

  function getStatusIndicator(status: string) {
    switch (status) {
      case 'TAKEN':
        return { color: colors.success, icon: 'checkmark' as const }
      case 'SKIPPED':
      case 'MISSED':
        return { color: colors.error, icon: 'close' as const }
      default:
        return { color: colors.textMuted, icon: null }
    }
  }

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.fullName ?? 'U').substring(0, 2).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Lembretes</Text>
        <TouchableOpacity>
          <Ionicons name="notifications-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* User greeting */}
      <View style={styles.greetingSection}>
        <Text style={[styles.greetingName, { color: colors.text }]}>
          {user?.fullName.split(' ')[0] ?? 'Usuário'}
        </Text>
        <Text style={[styles.greetingSubtitle, { color: colors.text }]}>Lembretes</Text>
      </View>

      <Text style={[styles.todayLabel, { color: colors.primary }]}>Hoje</Text>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.listContent}
        renderSectionHeader={({ section }) => (
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{section.title}</Text>
        )}
        renderItem={({ item }) => {
          const med = medicationMap[item.prescriptionId]
          const medName = med?.name ?? 'Medicamento'
          const doseDisplay = med?.doseAmount
            ? `${med.doseAmount}${med.doseUnit ? ' ' + med.doseUnit : ''}`
            : med?.dosage ?? ''
          const status = getStatusIndicator(item.status)
          const isPending = item.status === 'PENDING' || item.status === 'NOTIFIED' || item.status === 'SNOOZED'

          return (
            <View style={styles.timelineRow}>
              <View style={styles.timelineDotCol}>
                <View style={[styles.timelineDot, { backgroundColor: status.color }]} />
                <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
              </View>

              <TouchableOpacity
                style={[styles.doseCard, { borderColor: colors.border, backgroundColor: colors.surface }]}
                activeOpacity={0.7}
                onPress={() => isPending && setAlertDose(item)}
              >
                <View style={styles.doseCardContent}>
                  <View style={styles.doseInfo}>
                    <Text style={[styles.doseTime, { color: colors.textMuted }]}>
                      {format(new Date(item.scheduledAt), 'h:mm a')}
                    </Text>
                    <Text style={[styles.doseMedName, { color: colors.text }]}>{medName}</Text>
                    <Text style={[styles.doseDosage, { color: colors.textMuted }]}>
                      {doseDisplay ? `Tomar ${doseDisplay}` : 'Tomar 1 comprimido'}
                    </Text>
                  </View>

                  {isPending ? (
                    <View style={styles.doseActions}>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.error }]}
                        onPress={() => skipDose.mutate(item.id)}
                      >
                        <Ionicons name="close" size={20} color="#FFFFFF" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.success }]}
                        onPress={() => takeDose.mutate(item.id)}
                      >
                        <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  ) : status.icon ? (
                    <View style={[styles.statusCircle, { backgroundColor: status.color }]}>
                      <Ionicons name={status.icon} size={20} color="#FFFFFF" />
                    </View>
                  ) : null}
                </View>
              </TouchableOpacity>
            </View>
          )
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎉</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Tudo em dia!</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>Nenhum lembrete para hoje.</Text>
          </View>
        }
      />

      <ReminderAlert
        visible={!!alertDose}
        dose={alertDose}
        medName={alertDose ? (medicationMap[alertDose.prescriptionId]?.name ?? 'Medicamento') : ''}
        doseDisplay={(() => {
          if (!alertDose) return ''
          const med = medicationMap[alertDose.prescriptionId]
          if (med?.doseAmount) return `${med.doseAmount}${med.doseUnit ? ' ' + med.doseUnit : ''}`
          return med?.dosage ?? ''
        })()}
        onDone={() => { if (alertDose) takeDose.mutate(alertDose.id); setAlertDose(null) }}
        onSkip={() => { if (alertDose) skipDose.mutate(alertDose.id); setAlertDose(null) }}
        onSnooze={() => { if (alertDose) snoozeDose.mutate({ doseId: alertDose.id, minutes: 15 }); setAlertDose(null) }}
        colors={colors}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  avatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#E91E63',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#FFF', fontSize: typography.size.sm, fontWeight: typography.weight.bold },
  headerTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.semibold },

  greetingSection: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  greetingName: { fontSize: typography.size['3xl'], fontWeight: typography.weight.bold },
  greetingSubtitle: { fontSize: typography.size['2xl'], fontWeight: typography.weight.bold },

  todayLabel: { fontSize: typography.size.lg, fontWeight: typography.weight.medium, paddingHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: spacing.sm },

  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  sectionTitle: { fontSize: typography.size.md, fontWeight: typography.weight.semibold, marginTop: spacing.md, marginBottom: spacing.sm },

  timelineRow: { flexDirection: 'row', marginBottom: spacing.sm },
  timelineDotCol: { width: 24, alignItems: 'center', paddingTop: spacing.md },
  timelineDot: { width: 12, height: 12, borderRadius: 6 },
  timelineLine: { width: 2, flex: 1, marginTop: 4 },

  doseCard: { flex: 1, borderRadius: radius.md, borderWidth: 1, padding: spacing.md, marginLeft: spacing.sm },
  doseCardContent: { flexDirection: 'row', alignItems: 'center' },
  doseInfo: { flex: 1 },
  doseTime: { fontSize: typography.size.sm, marginBottom: 2 },
  doseMedName: { fontSize: typography.size.md, fontWeight: typography.weight.semibold },
  doseDosage: { fontSize: typography.size.sm, marginTop: 2 },

  doseActions: { flexDirection: 'row', gap: spacing.sm },
  actionBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  statusCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },

  emptyState: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyIcon: { fontSize: 48, marginBottom: spacing.sm },
  emptyTitle: { fontSize: typography.size.xl, fontWeight: typography.weight.semibold },
  emptySubtitle: { fontSize: typography.size.base, marginTop: spacing.xs },
})
