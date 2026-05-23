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
import { format, isToday, isYesterday, startOfDay, subDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useAuthStore } from '@/store/auth.store'
import { useAdherenceHistory } from '@/hooks/useAdherence'
import { useTheme, spacing, radius, typography } from '@/theme'
import type { AdherenceLog } from '@/types/api'

function getDayLabel(dateStr: string): string {
  const date = new Date(dateStr)
  if (isToday(date)) return 'Hoje'
  if (isYesterday(date)) return 'Ontem'
  return format(date, "EEEE, dd 'de' MMMM", { locale: ptBR })
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets()
  const { user } = useAuthStore()
  const { colors } = useTheme()

  const { from, to } = useMemo(() => ({
    from: startOfDay(subDays(new Date(), 7)),
    to: new Date(),
  }), [])

  const { data, isLoading, refetch, isFetching } = useAdherenceHistory({ from, to, per_page: 100 })

  const sections = useMemo(() => {
    const items = data?.items ?? []
    const grouped: Record<string, AdherenceLog[]> = {}
    items.forEach((item) => {
      const dayKey = format(new Date(item.scheduledAt), 'yyyy-MM-dd')
      if (!grouped[dayKey]) grouped[dayKey] = []
      grouped[dayKey].push(item)
    })
    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([, logs]) => ({
        title: getDayLabel(logs[0].scheduledAt),
        data: logs.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()),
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Histórico</Text>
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
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{section.title}</Text>
        )}
        renderItem={({ item }) => {
          const isTaken = item.status === 'TAKEN'
          const statusColor = isTaken ? colors.success : colors.error
          const statusIcon = isTaken ? 'checkmark' : 'close'

          return (
            <View style={[styles.historyCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <View style={styles.cardInfo}>
                <Text style={[styles.cardTime, { color: colors.textMuted }]}>
                  {format(new Date(item.scheduledAt), 'h:mm a')}
                </Text>
                <Text style={[styles.cardMedName, { color: colors.text }]}>
                  {item.prescriptionName ?? 'Medicamento'}
                </Text>
                <Text style={[styles.cardDosage, { color: colors.textMuted }]}>
                  {isTaken ? '1 comprimido' : '0 comprimido'}
                </Text>
              </View>

              <View style={[styles.statusCircle, { backgroundColor: statusColor }]}>
                <Ionicons name={statusIcon} size={22} color="#FFFFFF" />
              </View>
            </View>
          )
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="time-outline" size={48} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Sem histórico</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              Seu histórico de medicamentos aparecerá aqui.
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
  sectionTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.bold, marginTop: spacing.lg, marginBottom: spacing.sm },

  historyCard: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1,
    borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm,
  },
  cardInfo: { flex: 1 },
  cardTime: { fontSize: typography.size.sm, fontWeight: typography.weight.medium },
  cardMedName: { fontSize: typography.size.md, fontWeight: typography.weight.semibold, marginTop: 2 },
  cardDosage: { fontSize: typography.size.sm, marginTop: 2 },
  statusCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },

  emptyState: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyTitle: { fontSize: typography.size.xl, fontWeight: typography.weight.semibold, marginTop: spacing.md },
  emptySubtitle: { fontSize: typography.size.base, marginTop: spacing.xs },
})
