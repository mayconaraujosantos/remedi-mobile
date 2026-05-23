import React, { useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { startOfDay, endOfDay, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useAuthStore } from '@/store/auth.store'
import { useDoseEvents } from '@/hooks/useDoseEvents'
import { useMedications } from '@/hooks/useMedications'
import { useOfflineTakeDose, useOfflineSkipDose, useOfflineSnoozeDose } from '@/hooks/useOfflineActions'
import { doseEventService } from '@/api/dose-event.service'
import { useQueryClient } from '@tanstack/react-query'
import { colors, spacing, radius, typography, shadows } from '@/theme'
import { STATUS_COLORS, STATUS_LABELS } from '@/theme/statusColors'
import type { DoseEvent } from '@/types/api'

export default function HomeScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const { user } = useAuthStore()
  const today = new Date()

  // Timezone-aware range: convert local midnight to UTC correctly
  const tzOffset = today.getTimezoneOffset() * 60 * 1000
  const fromWithTz = new Date(startOfDay(today).getTime() + tzOffset)
  const toWithTz = new Date(endOfDay(today).getTime() + tzOffset)

  const { data, isLoading, isError, error, refetch, isFetching } = useDoseEvents({
    from: fromWithTz,
    to: toWithTz,
    per_page: 100,
  })

  // Fetch medications to resolve names from prescriptionId
  const { data: medications } = useMedications()
  const medicationMap = useMemo(() => {
    const map: Record<string, string> = {}
    medications?.forEach((m) => { map[m.id] = m.name })
    return map
  }, [medications])

  const takeDose = useOfflineTakeDose()
  const skipDose = useOfflineSkipDose()
  const snoozeDose = useOfflineSnoozeDose()

  const pendingDoses = useMemo(
    () =>
      data?.items.filter(
        (d) => d.status === 'PENDING' || d.status === 'NOTIFIED' || d.status === 'SNOOZED'
      ) ?? [],
    [data]
  )

  function handleSnooze(dose: DoseEvent) {
    Alert.alert('Adiar dose', 'Por quanto tempo?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: '15 min', onPress: () => snoozeDose.mutate({ doseId: dose.id, minutes: 15 }) },
      { text: '30 min', onPress: () => snoozeDose.mutate({ doseId: dose.id, minutes: 30 }) },
      { text: '1 hora', onPress: () => snoozeDose.mutate({ doseId: dose.id, minutes: 60 }) },
    ])
  }

  function handleMarkAll() {
    Alert.alert(
      'Marcar todas como tomadas',
      `Confirmar ${pendingDoses.length} doses?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              await doseEventService.batchAction(
                pendingDoses.map((d) => ({ id: d.id, action: 'took' as const }))
              )
              queryClient.invalidateQueries({ queryKey: ['doseEvents'] })
              queryClient.invalidateQueries({ queryKey: ['adherence'] })
            } catch {
              Alert.alert('Erro', 'Não foi possível registrar todas as doses.')
            }
          },
        },
      ]
    )
  }

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Erro ao carregar doses:{'\n'}
          {(error as Error)?.message ?? 'Verifique a conexão com o servidor.'}
        </Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
          <Text style={styles.retryBtnText}>Tentar novamente</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.greeting}>
            Olá, {user?.fullName.split(' ')[0] ?? 'usuário'}!
          </Text>
          <Text style={styles.date}>
            {format(today, "EEEE, dd 'de' MMMM", { locale: ptBR })}
          </Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/(app)/profile')}>
          <View style={styles.avatarBtn}>
            <Text style={styles.avatarInitial}>
              {(user?.fullName ?? 'U')[0].toUpperCase()}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <FlatList
        data={pendingDoses}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <>
            {/* ── Shortcuts ── */}
            <View style={styles.shortcutRow}>
              <View style={[styles.summaryCard, { flex: 1 }]}>
                <Text style={styles.summaryLabel}>Pendentes hoje</Text>
                <Text style={styles.summaryCount}>{pendingDoses.length}</Text>
                {pendingDoses.length > 1 && (
                  <TouchableOpacity style={styles.markAllBtn} onPress={handleMarkAll}>
                    <Text style={styles.markAllText}>Marcar todas</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.shortcutCol}>
                <TouchableOpacity
                  style={styles.shortcutBtn}
                  onPress={() => router.push('/(app)/medications')}
                >
                  <Text style={styles.shortcutIcon}>💊</Text>
                  <Text style={styles.shortcutText}>Medicamentos</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.shortcutBtn, { backgroundColor: colors.headerBgDark }]}
                  onPress={() => router.push('/(app)/adherence')}
                >
                  <Text style={styles.shortcutIcon}>📊</Text>
                  <Text style={styles.shortcutText}>Aderência</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ── Section title ── */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Próximas doses</Text>
              <TouchableOpacity onPress={() => router.push('/(app)/categories')}>
                <Text style={styles.sectionLink}>🏷️ Categorias</Text>
              </TouchableOpacity>
            </View>
          </>
        }
        contentContainerStyle={
          pendingDoses.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎉</Text>
            <Text style={styles.emptyTitle}>Tudo em dia!</Text>
            <Text style={styles.emptySubtitle}>Nenhuma dose pendente para hoje.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const medName = medicationMap[item.prescriptionId] ?? 'Medicamento'
          const statusColor = STATUS_COLORS[item.status] ?? colors.gray
          return (
            <View style={styles.doseCard}>
              <View style={styles.doseCardTop}>
                <Text style={styles.doseMedName} numberOfLines={1}>{medName}</Text>
                <Text style={styles.doseTime}>
                  {format(new Date(item.scheduledAt), 'HH:mm')}
                </Text>
              </View>
              <View style={styles.doseCardBottom}>
                <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
                  <Text style={[styles.statusText, { color: statusColor }]}>
                    {STATUS_LABELS[item.status] ?? item.status}
                  </Text>
                </View>
                <View style={styles.doseActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.successLight }]}
                    onPress={() => takeDose.mutate(item.id)}
                  >
                    <Text style={[styles.actionBtnText, { color: colors.success }]}>Tomei</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.purpleLight }]}
                    onPress={() => handleSnooze(item)}
                  >
                    <Text style={[styles.actionBtnText, { color: colors.purple }]}>Adiar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: colors.errorLight }]}
                    onPress={() => skipDose.mutate(item.id)}
                  >
                    <Text style={[styles.actionBtnText, { color: colors.error }]}>Pular</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.headerBg,
  },
  headerLeft: { flex: 1 },
  greeting: { fontSize: typography.size['2xl'], fontWeight: typography.weight.bold, color: colors.headerText },
  date: { fontSize: typography.size.sm, color: colors.headerMuted, marginTop: 2 },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: colors.textInverse, fontWeight: typography.weight.bold, fontSize: typography.size.lg },

  shortcutRow: { flexDirection: 'row', margin: spacing.md, gap: spacing.sm },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  summaryLabel: { fontSize: typography.size.sm, color: colors.textMuted },
  summaryCount: { fontSize: typography.size['6xl'], fontWeight: typography.weight.extrabold, color: colors.primary, marginTop: 2 },
  markAllBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  markAllText: { fontSize: typography.size.xs, color: colors.primary, fontWeight: typography.weight.semibold },
  shortcutCol: { gap: spacing.sm, width: 116 },
  shortcutBtn: {
    backgroundColor: colors.headerBg,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  shortcutIcon: { fontSize: 22, marginBottom: 4 },
  shortcutText: { fontSize: typography.size.xs, color: colors.headerMuted, fontWeight: typography.weight.semibold, textAlign: 'center' },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.semibold, color: colors.text },
  sectionLink: { fontSize: typography.size.sm, color: colors.primary, fontWeight: typography.weight.medium },

  listContent: { paddingBottom: spacing.xl },
  emptyContainer: { flex: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyIcon: { fontSize: 48, marginBottom: spacing.sm },
  emptyTitle: { fontSize: typography.size.xl, fontWeight: typography.weight.semibold, color: colors.text },
  emptySubtitle: { fontSize: typography.size.base, color: colors.textMuted, marginTop: spacing.xs },

  doseCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.md,
    ...shadows.sm,
  },
  doseCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  doseMedName: { fontSize: typography.size.md, fontWeight: typography.weight.semibold, color: colors.text, flex: 1, marginRight: spacing.sm },
  doseTime: { fontSize: typography.size['2xl'], fontWeight: typography.weight.bold, color: colors.text },
  doseCardBottom: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusBadge: { borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  statusText: { fontSize: typography.size.xs, fontWeight: typography.weight.semibold },
  doseActions: { flex: 1, flexDirection: 'row', gap: spacing.xs, justifyContent: 'flex-end' },
  actionBtn: { borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  actionBtnText: { fontSize: typography.size.sm, fontWeight: typography.weight.semibold },

  errorText: { color: colors.error, textAlign: 'center', fontSize: typography.size.base, marginBottom: spacing.sm },
  retryBtn: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  retryBtnText: { color: colors.textInverse, fontWeight: typography.weight.semibold },
})
