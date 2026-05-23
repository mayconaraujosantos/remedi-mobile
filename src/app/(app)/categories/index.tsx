import React from 'react'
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
import { useCategories, useDeleteCategory } from '@/hooks/useCategories'
import { colors, spacing, radius, typography, shadows } from '@/theme'
import type { Category } from '@/types/api'

export default function CategoriesScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { data: categories, isLoading, isError, refetch, isRefetching } = useCategories()
  const deleteMutation = useDeleteCategory()

  function handleDelete(cat: Category) {
    Alert.alert(
      'Remover categoria',
      `Deseja remover "${cat.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: () => deleteMutation.mutate(cat.id),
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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Categorias</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/(app)/categories/new')}
        >
          <Text style={styles.addBtnText}>+ Nova</Text>
        </TouchableOpacity>
      </View>

      {isError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Erro ao carregar categorias.</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
            <Text style={styles.retryBtnText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={categories ?? []}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          contentContainerStyle={
            (categories ?? []).length === 0 ? styles.emptyContainer : styles.listContent
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🏷️</Text>
              <Text style={styles.emptyTitle}>Nenhuma categoria</Text>
              <Text style={styles.emptySubtitle}>
                Crie categorias para organizar seus medicamentos.
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => router.push('/(app)/categories/new')}
              >
                <Text style={styles.emptyBtnText}>Criar categoria</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.colorDot,
                    { backgroundColor: item.color ?? colors.textMuted },
                  ]}
                />
                <Text style={styles.catName}>{item.name}</Text>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(item)}
                >
                  <Text style={styles.deleteBtnText}>Remover</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.headerBg,
  },
  backBtn: { padding: spacing.xs },
  backText: { color: '#93C5FD', fontSize: typography.size.md },
  headerTitle: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: '#FFFFFF',
  },
  addBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.sm + 1,
  },
  listContent: { padding: spacing.md, gap: spacing.sm },
  emptyContainer: { flex: 1 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyIcon: { fontSize: 48, marginBottom: radius.md },
  emptyTitle: {
    fontSize: typography.size.xl + 2,
    fontWeight: typography.weight.semibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: typography.size.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  emptyBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm + 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: radius.md,
  },
  emptyBtnText: { color: '#FFFFFF', fontWeight: typography.weight.semibold },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.sm,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  colorDot: { width: 14, height: 14, borderRadius: 7 },
  catName: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.text,
  },
  cardActions: { flexDirection: 'row', gap: spacing.sm },
  deleteBtn: {
    backgroundColor: '#FEE2E2',
    borderRadius: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  deleteBtnText: {
    fontSize: typography.size.sm,
    color: colors.error,
    fontWeight: typography.weight.bold,
  },
  errorText: {
    color: colors.error,
    textAlign: 'center',
    fontSize: typography.size.md,
    marginBottom: spacing.sm,
  },
  retryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md + 4,
    paddingVertical: 10,
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: typography.weight.semibold },
})
