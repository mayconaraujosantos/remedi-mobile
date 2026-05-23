import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { apiClient } from '@/api/client'
import {
  useAdherenceSummary,
  useAdherenceHistory,
  periodToDates,
  type PeriodPreset,
} from '@/hooks/useAdherence'
import { colors, spacing, radius, typography, shadows } from '@/theme'
import { STATUS_COLORS, STATUS_LABELS } from '@/theme/statusColors'
import type { AdherenceLog } from '@/types/api'

const PERIOD_OPTIONS: Array<{ value: PeriodPreset; label: string }> = [
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
]

// ─── Barra de progresso ───────────────────────────────────────────────────────

function AdherenceBar({ rate }: { rate: number }) {
  const pct = Math.round(rate * 100)
  const barColor = pct >= 80 ? colors.success : pct >= 50 ? colors.warning : colors.error
  return (
    <View style={barStyles.track}>
      <View style={[barStyles.fill, { width: `${pct}%` as any, backgroundColor: barColor }]} />
    </View>
  )
}

const barStyles = StyleSheet.create({
  track: { height: 10, backgroundColor: colors.border, borderRadius: radius.full, overflow: 'hidden', marginTop: spacing.sm },
  fill: { height: '100%', borderRadius: radius.full },
})

// ─── Item do histórico ────────────────────────────────────────────────────────

function HistoryItem({ item }: { item: AdherenceLog }) {
  const color = STATUS_COLORS[item.status] ?? colors.gray
  return (
    <View style={styles.historyItem}>
      <View style={[styles.historyDot, { backgroundColor: color }]} />
      <View style={styles.historyContent}>
        <Text style={styles.historyName} numberOfLines={1}>
          {item.prescriptionName ?? item.prescriptionId}
        </Text>
        <Text style={styles.historyTime}>
          {format(new Date(item.scheduledAt), "dd/MM · HH:mm", { locale: ptBR })}
        </Text>
      </View>
      <View style={[styles.historyBadge, { backgroundColor: color + '20' }]}>
        <Text style={[styles.historyBadgeText, { color }]}>
          {STATUS_LABELS[item.status] ?? item.status}
        </Text>
      </View>
    </View>
  )
}

// ─── Breakdown item ───────────────────────────────────────────────────────────

function BreakdownItem({ label, value, color: c }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.breakdownItem}>
      <Text style={[styles.breakdownValue, { color: c }]}>{value}</Text>
      <Text style={styles.breakdownLabel}>{label}</Text>
    </View>
  )
}

// ─── Tela principal ───────────────────────────────────────────────────────────

export default function AdherenceScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [period, setPeriod] = useState<PeriodPreset>('7d')
  const { from, to } = periodToDates(period)

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
    isFetching: summaryFetching,
    refetch: refetchSummary,
  } = useAdherenceSummary({ from, to })

  const {
    data: history,
    isLoading: historyLoading,
    isError: historyError,
    isFetching: historyFetching,
    refetch: refetchHistory,
  } = useAdherenceHistory({ from, to, per_page: 50 })

  const isRefreshing = (summaryFetching || historyFetching) && !summaryLoading && !historyLoading

  function handleRefresh() {
    refetchSummary()
    refetchHistory()
  }

  function handleExport(fmt: 'csv' | 'pdf') {
    Alert.alert(
      'Exportar relatório',
      `Gerar relatório em ${fmt.toUpperCase()} para o período selecionado?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Exportar',
          onPress: async () => {
            try {
              await apiClient.get('/adherence/export', {
                params: { from: from.toISOString(), to: to.toISOString(), format: fmt },
              })
              Alert.alert('Relatório gerado', `O relatório ${fmt.toUpperCase()} foi gerado com sucesso.`)
            } catch {
              Alert.alert('Erro', 'Não foi possível gerar o relatório.')
            }
          },
        },
      ]
    )
  }

  function showExportOptions() {
    Alert.alert('Exportar', 'Escolha o formato:', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'CSV', onPress: () => handleExport('csv') },
      { text: 'PDF', onPress: () => handleExport('pdf') },
    ])
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Aderência</Text>
        <TouchableOpacity onPress={showExportOptions}>
          <Text style={styles.exportText}>Exportar</Text>
        </TouchableOpacity>
      </View>

      {/* Seletor de período */}
      <View style={styles.periodRow}>
        {PERIOD_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[styles.periodBtn, period === opt.value && styles.periodBtnActive]}
            onPress={() => setPeriod(opt.value)}
          >
            <Text style={[styles.periodBtnText, period === opt.value && styles.periodBtnTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Summary ── */}
        {summaryLoading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : summaryError || !summary ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>Erro ao carregar resumo.</Text>
            <TouchableOpacity onPress={() => refetchSummary()}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryPeriod}>
              {format(from, "dd/MM", { locale: ptBR })} – {format(to, "dd/MM/yyyy", { locale: ptBR })}
            </Text>
            <View style={styles.rateRow}>
              <Text style={styles.rateValue}>{(summary.adherenceRate * 100).toFixed(1)}%</Text>
              <Text style={styles.rateLabel}>de aderência</Text>
            </View>
            <AdherenceBar rate={summary.adherenceRate} />
            <View style={styles.breakdownRow}>
              <BreakdownItem label="Total" value={summary.total} color={colors.textSecondary} />
              <BreakdownItem label="Tomadas" value={summary.took} color={colors.success} />
              <BreakdownItem label="Puladas" value={summary.skipped} color={colors.gray} />
              <BreakdownItem label="Perdidas" value={summary.missed} color={colors.error} />
            </View>
          </View>
        )}

        {/* ── Histórico ── */}
        <Text style={styles.sectionTitle}>Histórico</Text>

        {historyLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} />
        ) : historyError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>Erro ao carregar histórico.</Text>
            <TouchableOpacity onPress={() => refetchHistory()}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : !history?.items.length ? (
          <Text style={styles.emptyText}>Nenhum registro encontrado para este período.</Text>
        ) : (
          <View style={styles.historyList}>
            {history.items.map((item) => (
              <HistoryItem key={item.id} item={item} />
            ))}
            {history.pagination.has_next && (
              <Text style={styles.moreText}>
                + {history.pagination.total - history.items.length} registros anteriores
              </Text>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.headerBg,
  },
  backText: { color: colors.headerMuted, fontSize: typography.size.base },
  headerTitle: { fontSize: typography.size.xl, fontWeight: typography.weight.bold, color: colors.headerText },
  exportText: { color: colors.headerMuted, fontSize: typography.size.base },

  periodRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  periodBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.sm, alignItems: 'center', backgroundColor: colors.surfaceAlt },
  periodBtnActive: { backgroundColor: colors.primary },
  periodBtnText: { fontSize: typography.size.sm, fontWeight: typography.weight.semibold, color: colors.textSecondary },
  periodBtnTextActive: { color: colors.textInverse },

  scrollContent: { padding: spacing.md, paddingBottom: spacing.xl },

  loadingCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center', marginBottom: spacing.md },
  errorCard: { backgroundColor: colors.errorLight, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', marginBottom: spacing.md },
  errorText: { color: colors.error, fontSize: typography.size.base, marginBottom: spacing.xs },
  retryText: { color: colors.primary, fontSize: typography.size.sm, fontWeight: typography.weight.semibold },

  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.md,
  },
  summaryPeriod: { fontSize: typography.size.sm, color: colors.textMuted, marginBottom: spacing.sm },
  rateRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  rateValue: { fontSize: typography.size['6xl'], fontWeight: typography.weight.extrabold, color: colors.text },
  rateLabel: { fontSize: typography.size.lg, color: colors.textMuted },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  breakdownItem: { alignItems: 'center', flex: 1 },
  breakdownValue: { fontSize: typography.size['3xl'], fontWeight: typography.weight.bold },
  breakdownLabel: { fontSize: typography.size.xs, color: colors.textMuted, marginTop: 2 },

  sectionTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.text, marginBottom: spacing.sm },
  emptyText: { textAlign: 'center', color: colors.textMuted, fontSize: typography.size.base, paddingVertical: spacing.xl },

  historyList: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadows.sm,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: spacing.sm,
  },
  historyDot: { width: 10, height: 10, borderRadius: radius.full },
  historyContent: { flex: 1 },
  historyName: { fontSize: typography.size.base, fontWeight: typography.weight.semibold, color: colors.text },
  historyTime: { fontSize: typography.size.sm, color: colors.textMuted, marginTop: 2 },
  historyBadge: { borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  historyBadgeText: { fontSize: typography.size.xs, fontWeight: typography.weight.semibold },
  moreText: { textAlign: 'center', color: colors.textMuted, fontSize: typography.size.sm, padding: spacing.sm },
})
