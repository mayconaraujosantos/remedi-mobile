import React from 'react'
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MedicationForm, type MedicationFormValues } from '@/components/MedicationForm'
import { useCreateMedication } from '@/hooks/useMedications'
import { parseDoseAmount } from '@/components/medication-form-utils'
import { colors, spacing, typography } from '@/theme'

export default function NewMedicationScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const createMutation = useCreateMedication()

  async function handleSubmit(values: MedicationFormValues) {
    try {
      const doseAmount = parseDoseAmount(values.doseAmount)
      await createMutation.mutateAsync({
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
      })
      Alert.alert('Medicamento criado', 'As doses serão agendadas automaticamente.', [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string }
      Alert.alert('Erro ao salvar', error.response?.data?.message ?? error.message ?? 'Tente novamente.')
    }
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Novo medicamento</Text>
        <View style={{ width: 60 }} />
      </View>
      <MedicationForm onSubmit={handleSubmit} submitLabel="Criar medicamento" />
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
})
