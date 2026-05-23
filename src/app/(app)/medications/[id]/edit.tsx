import React from 'react'
import { View, Text, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MedicationForm, type MedicationFormValues } from '@/components/MedicationForm'
import { useMedications, useUpdateMedication } from '@/hooks/useMedications'
import { parseDoseAmount } from '@/components/medication-form-utils'
import { colors, spacing, typography } from '@/theme'

export default function EditMedicationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const insets = useSafeAreaInsets()

  // Use the list instead of GET /medications/{id} (not in spec)
  const { data: medications, isLoading } = useMedications()
  const medication = medications?.find((m) => m.id === id)
  const updateMutation = useUpdateMedication()

  async function handleSubmit(values: MedicationFormValues) {
    try {
      const doseAmount = parseDoseAmount(values.doseAmount)
      await updateMutation.mutateAsync({
        id,
        data: {
          name: values.name,
          doseAmount,
          doseUnit: doseAmount ? (values.doseUnit || null) : null,
          dosageForm: values.dosageForm,
          imageUrl: values.imageUrl,
          color: values.color,
          instructions: values.instructions,
          description: values.description || undefined,
          categoryId: values.categoryId || undefined,
          schedule: values.schedule,
        },
      })
      Alert.alert('Medicamento atualizado', 'As doses futuras foram reagendadas.', [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string }
      Alert.alert('Erro ao atualizar', error.response?.data?.message ?? error.message ?? 'Tente novamente.')
    }
  }

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  if (!medication) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Medicamento não encontrado.</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => router.back()}>
          <Text style={styles.retryBtnText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Editar medicamento</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>{medication.name}</Text>
        </View>
        <View style={{ width: 60 }} />
      </View>
      <MedicationForm
        initialValues={medication}
        onSubmit={handleSubmit}
        submitLabel="Salvar alterações"
      />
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
  backText: { color: colors.headerMuted, fontSize: typography.size.base, width: 60 },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: typography.size.xl, fontWeight: typography.weight.bold, color: colors.headerText },
  headerSubtitle: { fontSize: typography.size.sm, color: colors.headerMuted, marginTop: 2 },
  errorText: { color: colors.error, textAlign: 'center', fontSize: typography.size.base, marginBottom: spacing.sm },
  retryBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  retryBtnText: { color: colors.textInverse, fontWeight: typography.weight.semibold },
})
