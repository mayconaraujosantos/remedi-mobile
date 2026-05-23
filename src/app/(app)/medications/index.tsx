import React, { useState, useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Switch,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useMedications, useDeleteMedication, useCreateMedication } from '@/hooks/useMedications'
import { useCategories } from '@/hooks/useCategories'
import { useTheme, spacing, radius, typography, shadows } from '@/theme'
import type { Medication } from '@/types/api'

const AVATAR_COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899']

function getMedicineColor(name: string): string {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]
}

// ─── Add Medicine Modal ───────────────────────────────────────────────────────

function AddMedicineModal({
  visible,
  onClose,
  onSubmit,
  isLoading,
  themeColors,
}: {
  visible: boolean
  onClose: () => void
  onSubmit: (name: string, description: string) => void
  isLoading: boolean
  themeColors: ReturnType<typeof useTheme>['colors']
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState(15)
  const [reminderOnEmpty, setReminderOnEmpty] = useState(true)
  const [selectedType, setSelectedType] = useState(0)

  const typeIcons: Array<{ icon: keyof typeof Ionicons.glyphMap }> = [
    { icon: 'pricetag' },
    { icon: 'ban-outline' },
    { icon: 'pricetag-outline' },
    { icon: 'lock-closed-outline' },
  ]

  function handleSubmit() {
    if (!name.trim()) {
      Alert.alert('Campo obrigatório', 'Informe o nome do medicamento.')
      return
    }
    onSubmit(name.trim(), description.trim())
    setName('')
    setDescription('')
    setQuantity(15)
  }

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={modalStyles.overlay}>
        <View style={[modalStyles.sheet, { backgroundColor: themeColors.surface }]}>
          <View style={modalStyles.header}>
            <Text style={[modalStyles.title, { color: themeColors.text }]}>Adicionar medicamento</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={themeColors.text} />
            </TouchableOpacity>
          </View>

          <Text style={[modalStyles.label, { color: themeColors.textMuted }]}>Nome</Text>
          <TextInput
            style={[modalStyles.input, { borderColor: themeColors.border, color: themeColors.text }]}
            value={name}
            onChangeText={setName}
            placeholder="Rabeprazole 20mg"
            placeholderTextColor={themeColors.textMuted}
          />

          <Text style={[modalStyles.label, { color: themeColors.textMuted }]}>Tipo</Text>
          <View style={modalStyles.typeRow}>
            {typeIcons.map((t, idx) => (
              <TouchableOpacity
                key={idx}
                style={[
                  modalStyles.typeBtn,
                  { borderColor: themeColors.border },
                  selectedType === idx && { backgroundColor: themeColors.primary, borderColor: themeColors.primary },
                ]}
                onPress={() => setSelectedType(idx)}
              >
                <Ionicons
                  name={t.icon}
                  size={20}
                  color={selectedType === idx ? '#FFFFFF' : themeColors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[modalStyles.label, { color: themeColors.textMuted }]}>Indicação</Text>
          <TextInput
            style={[modalStyles.input, { borderColor: themeColors.border, color: themeColors.text }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Ex: Infecção estomacal"
            placeholderTextColor={themeColors.textMuted}
          />

          <View style={modalStyles.row}>
            <View style={modalStyles.quantitySection}>
              <Text style={[modalStyles.label, { color: themeColors.textMuted }]}>Quantidade</Text>
              <View style={modalStyles.quantityRow}>
                <TouchableOpacity
                  style={[modalStyles.quantityBtn, { borderColor: themeColors.border }]}
                  onPress={() => setQuantity(Math.max(0, quantity + 1))}
                >
                  <Ionicons name="add" size={18} color={themeColors.text} />
                </TouchableOpacity>
                <Text style={[modalStyles.quantityValue, { color: themeColors.text }]}>{quantity}</Text>
                <TouchableOpacity
                  style={[modalStyles.quantityBtn, { borderColor: themeColors.border }]}
                  onPress={() => setQuantity(Math.max(0, quantity - 1))}
                >
                  <Ionicons name="remove" size={18} color={themeColors.text} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={modalStyles.reminderSection}>
              <Text style={[modalStyles.label, { color: themeColors.textMuted }]}>Lembrar quando acabar</Text>
              <Switch
                value={reminderOnEmpty}
                onValueChange={setReminderOnEmpty}
                trackColor={{ true: themeColors.primary, false: themeColors.border }}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[modalStyles.submitBtn, { backgroundColor: themeColors.primary }, isLoading && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={modalStyles.submitText}>Adicionar medicamento</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  title: { fontSize: typography.size.xl, fontWeight: typography.weight.semibold },
  label: { fontSize: typography.size.sm, marginBottom: spacing.xs, marginTop: spacing.md },
  input: { borderWidth: 1, borderRadius: radius.sm, padding: spacing.md, fontSize: typography.size.md },
  typeRow: { flexDirection: 'row', gap: spacing.sm },
  typeBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: spacing.sm },
  quantitySection: { flex: 1 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  quantityBtn: { width: 32, height: 32, borderWidth: 1, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  quantityValue: { fontSize: typography.size.lg, fontWeight: typography.weight.semibold, minWidth: 30, textAlign: 'center' },
  reminderSection: { alignItems: 'flex-end' },
  submitBtn: { borderRadius: radius.full, padding: spacing.md, alignItems: 'center', marginTop: spacing.lg },
  submitText: { color: '#FFFFFF', fontSize: typography.size.md, fontWeight: typography.weight.semibold },
})

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function MedicationsScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { colors } = useTheme()
  const { data: medications, isLoading, isError, refetch, isFetching } = useMedications()
  const { data: categories } = useCategories()
  const createMutation = useCreateMedication()
  const deleteMutation = useDeleteMedication()

  const [search, setSearch] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)

  const categoryMap = Object.fromEntries((categories ?? []).map((c) => [c.id, c]))

  const filteredMedications = useMemo(() => {
    const list = medications ?? []
    if (!search.trim()) return list
    const q = search.toLowerCase()
    return list.filter((m) => m.name.toLowerCase().includes(q))
  }, [medications, search])

  function handleDelete(med: Medication) {
    Alert.alert('Remover medicamento', `Deseja remover "${med.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: () => deleteMutation.mutate(med.id) },
    ])
  }

  async function handleAddMedicine(name: string, description: string) {
    try {
      await createMutation.mutateAsync({
        name,
        doseAmount: null,
        doseUnit: null,
        dosageForm: null,
        imageUrl: null,
        color: null,
        instructions: null,
        description: description || undefined,
        schedule: { type: 'DAILY', times: ['08:00'], startDate: new Date().toISOString() },
      })
      setShowAddModal(false)
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string }
      Alert.alert('Erro', error.response?.data?.message ?? error.message ?? 'Tente novamente.')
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
          <Text style={styles.avatarText}>EM</Text>
        </View>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Remédios</Text>
        <TouchableOpacity>
          <Ionicons name="notifications-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={[styles.searchInput, { backgroundColor: colors.surfaceAlt }]}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchText, { color: colors.text }]}
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar"
            placeholderTextColor={colors.textMuted}
          />
        </View>
        <TouchableOpacity style={[styles.filterBtn, { borderColor: colors.border }]}>
          <Ionicons name="options-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* List */}
      <FlatList
        data={filteredMedications}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const category = item.categoryId ? categoryMap[item.categoryId] : null
          const avatarColor = getMedicineColor(item.name)

          return (
            <TouchableOpacity
              style={styles.medCard}
              onPress={() => router.push(`/(app)/medications/${item.id}/edit`)}
              onLongPress={() => handleDelete(item)}
              activeOpacity={0.7}
            >
              <View style={[styles.medAvatar, { backgroundColor: avatarColor }]}>
                <Text style={styles.medAvatarText}>{item.name[0].toUpperCase()}</Text>
              </View>
              <View style={styles.medInfo}>
                <Text style={[styles.medName, { color: colors.text }]}>{item.name}</Text>
                <View style={styles.medMeta}>
                  <Ionicons name={category ? 'pricetag' : 'ban-outline'} size={12} color={colors.textMuted} />
                  <Text style={[styles.medCategory, { color: colors.textMuted }]}>
                    {category?.name ?? item.description ?? 'Sem categoria'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.medQuantity, { color: colors.text }]}>
                {item.doseAmount
                  ? `${item.doseAmount}${item.doseUnit ? ' ' + item.doseUnit : ''}`
                  : item.dosage ?? '—'}
              </Text>
            </TouchableOpacity>
          )
        }}
        ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: colors.border }]} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="medkit-outline" size={48} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Nenhum medicamento</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              Toque no + para adicionar seu primeiro medicamento.
            </Text>
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 80, backgroundColor: colors.primary }]}
        onPress={() => setShowAddModal(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      <AddMedicineModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddMedicine}
        isLoading={createMutation.isPending}
        themeColors={colors}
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

  searchRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
  searchInput: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: radius.sm, paddingHorizontal: spacing.md, height: 40, gap: spacing.sm },
  searchText: { flex: 1, fontSize: typography.size.base },
  filterBtn: { width: 40, height: 40, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },

  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  medCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  medAvatar: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  medAvatarText: { color: '#FFF', fontSize: typography.size.lg, fontWeight: typography.weight.bold },
  medInfo: { flex: 1, marginLeft: spacing.md },
  medName: { fontSize: typography.size.md, fontWeight: typography.weight.semibold },
  medMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  medCategory: { fontSize: typography.size.sm },
  medQuantity: { fontSize: typography.size.lg, fontWeight: typography.weight.medium },
  separator: { height: 1 },

  fab: {
    position: 'absolute', right: spacing.lg, width: 56, height: 56, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center', ...shadows.md,
  },

  emptyState: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyTitle: { fontSize: typography.size.xl, fontWeight: typography.weight.semibold, marginTop: spacing.md },
  emptySubtitle: { fontSize: typography.size.base, marginTop: spacing.xs, textAlign: 'center' },
})
