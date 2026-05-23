import React, { useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { startOfDay, endOfDay, format } from 'date-fns'
import { useAuthStore } from '@/store/auth.store'
import { useDoseEvents } from '@/hooks/useDoseEvents'
import { useMedications } from '@/hooks/useMedications'
import { useTheme, spacing, radius, typography } from '@/theme'
import type { DoseEvent, Medication } from '@/types/api'

const DAY_LABELS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB']

function getTimePeriod(hour: number): string {
  if (hour < 6) return 'Madrugada'
  if (hour < 9) return 'Manhã cedo'
  if (hour < 12) return 'Manhã'
  if (hour < 18) return 'Tarde'
  return 'Noite'
}

function getFrequencyLabel(med: Medication): string {
  const s = med.schedule
  switch (s.type) {
    case 'DAILY': return 'Todo dia'
    case 'WEEKLY': return (s.daysOfWeek ?? []).map((d) => DAY_LABELS[d]).join('  ')
    case 'INTERVAL': return `A cada ${s.intervalHours}h`
    case 'ONCE': return 'Dose única'
    default: return ''
  }
}

export default function ScheduleScreen() {
  const insets = useSafeAreaInsets()
  const { user } = useAuthStore()
  const { colors } = useTheme()
  const today = new Date()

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

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.fullName ?? 'U').substring(0, 2).toUpperCase()}
          </Text>
        </View>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Agenda</Text>
        <TouchableOpacity>
          <Ionicons name="notifications-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.listContent}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{section.title}</Text>
            <View style={[styles.sectionLine, { backgroundColor: colors.border }]} />
          </View>
        )}
        renderItem={({ item }) => {
          const med = medicationMap[item.prescriptionId]
          const medName = med?.name ?? 'Medicamento'
          const doseDisplay = med?.doseAmount
            ? `${med.doseAmount}${med.doseUnit ? ' ' + med.doseUnit : ''}`
            : med?.dosage ?? ''
          const frequencyLabel = med ? getFrequencyLabel(med) : ''
          const isWeekly = med?.schedule.type === 'WEEKLY'
          const weekDays = med?.schedule.daysOfWeek ?? []

          return (
            <View style={[styles.scheduleCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <View style={styles.cardLeft}>
                <Text style={[styles.cardTime, { color: colors.text }]}>
                  {format(new Date(item.scheduledAt), 'h:mm a')}
                </Text>
                <Ionicons name="notifications-outline" size={16} color={colors.textMuted} style={{ marginTop: 4 }} />
              </View>

              <View style={styles.cardContent}>
                <Text style={[styles.cardMedName, { color: colors.text }]}>{medName}</Text>
                <Text style={[styles.cardDosage, { color: colors.textMuted }]}>
                  {doseDisplay || 'Comprimido'} | Após refeição
                </Text>

                {isWeekly ? (
                  <View style={styles.daysRow}>
                    {DAY_LABELS.map((label, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.dayChip,
                          { backgroundColor: colors.surfaceAlt },
                          weekDays.includes(idx) && { backgroundColor: colors.primary },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayChipText,
                            { color: colors.textMuted },
                            weekDays.includes(idx) && { color: '#FFFFFF' },
                          ]}
                        >
                          {label}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={[styles.frequencyBadge, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.frequencyText, { color: colors.textMuted }]}>{frequencyLabel}</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity style={styles.cardBell}>
                <Ionicons name="notifications" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          )
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Nenhum agendamento</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              Adicione medicamentos para ver sua agenda.
            </Text>
          </View>
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
  },
  avatar: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#E91E63',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#FFF', fontSize: typography.size.sm, fontWeight: typography.weight.bold },
  headerTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.semibold },

  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { fontSize: typography.size.md, fontWeight: typography.weight.medium, marginRight: spacing.sm },
  sectionLine: { flex: 1, height: 1 },

  scheduleCard: {
    flexDirection: 'row', borderWidth: 1, borderRadius: radius.md,
    padding: spacing.md, marginBottom: spacing.sm,
  },
  cardLeft: { width: 70, alignItems: 'center' },
  cardTime: { fontSize: typography.size.sm, fontWeight: typography.weight.medium },
  cardContent: { flex: 1, paddingLeft: spacing.sm },
  cardMedName: { fontSize: typography.size.md, fontWeight: typography.weight.semibold },
  cardDosage: { fontSize: typography.size.sm, marginTop: 2 },
  daysRow: { flexDirection: 'row', gap: 4, marginTop: spacing.sm },
  dayChip: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  dayChipText: { fontSize: typography.size.xs, fontWeight: typography.weight.medium },
  frequencyBadge: { alignSelf: 'flex-start', borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 2, marginTop: spacing.sm },
  frequencyText: { fontSize: typography.size.xs, fontWeight: typography.weight.medium },
  cardBell: { justifyContent: 'center', paddingLeft: spacing.sm },

  emptyState: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyTitle: { fontSize: typography.size.xl, fontWeight: typography.weight.semibold, marginTop: spacing.md },
  emptySubtitle: { fontSize: typography.size.base, marginTop: spacing.xs },
})
