import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useCreateCategory } from '@/hooks/useCategories'
import { colors, spacing, radius, typography } from '@/theme'

const PRESET_COLORS = [
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#64748B',
]

export default function NewCategoryScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const createMutation = useCreateCategory()

  const [name, setName] = useState('')
  const [selectedColor, setSelectedColor] = useState<string>(PRESET_COLORS[0])

  async function handleSubmit() {
    if (!name.trim()) {
      Alert.alert('Campo obrigatório', 'Informe o nome da categoria.')
      return
    }
    try {
      await createMutation.mutateAsync({ name: name.trim(), color: selectedColor })
      router.back()
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string }
      Alert.alert(
        'Erro ao criar',
        error.response?.data?.message ?? error.message ?? 'Tente novamente.'
      )
    }
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nova categoria</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.fieldLabel}>Nome *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ex: Cardíaco, Vitaminas..."
          placeholderTextColor={colors.textMuted}
          autoFocus
        />

        <Text style={[styles.fieldLabel, { marginTop: spacing.lg }]}>Cor</Text>
        <View style={styles.colorRow}>
          {PRESET_COLORS.map((c) => (
            <TouchableOpacity
              key={c}
              style={[
                styles.colorSwatch,
                { backgroundColor: c },
                selectedColor === c && styles.colorSwatchSelected,
              ]}
              onPress={() => setSelectedColor(c)}
            >
              {selectedColor === c && (
                <Text style={styles.colorCheck}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Preview */}
        <View style={styles.previewRow}>
          <View style={[styles.previewDot, { backgroundColor: selectedColor }]} />
          <Text style={styles.previewText}>{name || 'Nome da categoria'}</Text>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, createMutation.isPending && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? (
            <ActivityIndicator color={'#FFFFFF'} />
          ) : (
            <Text style={styles.submitBtnText}>Criar categoria</Text>
          )}
        </TouchableOpacity>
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
  backBtn: { padding: spacing.xs },
  backText: { color: '#93C5FD', fontSize: typography.size.md },
  headerTitle: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: '#FFFFFF',
  },
  content: { padding: spacing.md + 4, paddingBottom: 40 },
  fieldLabel: {
    fontSize: typography.size.sm + 1,
    fontWeight: typography.weight.semibold,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm + 2,
    padding: radius.md,
    fontSize: typography.size.base,
    color: colors.text,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 4,
    marginTop: spacing.xs,
  },
  colorSwatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatchSelected: {
    borderWidth: 3,
    borderColor: colors.text,
  },
  colorCheck: {
    color: '#FFFFFF',
    fontWeight: typography.weight.bold,
    fontSize: typography.size.lg,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewDot: { width: 14, height: 14, borderRadius: 7 },
  previewText: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.text,
  },
  submitBtn: {
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
  },
})
