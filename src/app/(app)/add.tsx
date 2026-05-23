import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTheme, spacing, radius, typography } from '@/theme'

export default function AddScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { colors } = useTheme()

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, paddingTop: insets.top }]}>
      <Text style={[styles.title, { color: colors.text }]}>Adicionar</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>O que você gostaria de adicionar?</Text>

      <View style={styles.optionsGrid}>
        <TouchableOpacity
          style={[styles.optionCard, { borderColor: colors.border }]}
          onPress={() => router.push('/(app)/medications/new')}
          activeOpacity={0.7}
        >
          <View style={styles.optionIcon}>
            <Ionicons name="notifications" size={32} color="#FFFFFF" />
            <View style={styles.plusBadge}>
              <Ionicons name="add" size={12} color="#FFFFFF" />
            </View>
          </View>
          <Text style={[styles.optionTitle, { color: colors.text }]}>Novo Lembrete</Text>
          <Text style={[styles.optionDesc, { color: colors.textMuted }]}>
            Agendar um lembrete para tomar medicamento
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionCard, { borderColor: colors.border }]}
          onPress={() => router.push('/(app)/medications/new')}
          activeOpacity={0.7}
        >
          <View style={styles.optionIcon}>
            <Ionicons name="medkit" size={32} color="#FFFFFF" />
            <View style={styles.plusBadge}>
              <Ionicons name="add" size={12} color="#FFFFFF" />
            </View>
          </View>
          <Text style={[styles.optionTitle, { color: colors.text }]}>Novo Medicamento</Text>
          <Text style={[styles.optionDesc, { color: colors.textMuted }]}>
            Cadastrar um novo medicamento no seu estoque
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
  title: { fontSize: typography.size['3xl'], fontWeight: typography.weight.bold, marginTop: spacing.xl },
  subtitle: { fontSize: typography.size.base, marginTop: spacing.xs, marginBottom: spacing.xl },
  optionsGrid: { gap: spacing.md },
  optionCard: {
    borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center',
  },
  optionIcon: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: '#4B5563',
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
  },
  plusBadge: {
    position: 'absolute', bottom: 2, right: 2, width: 18, height: 18,
    borderRadius: 9, backgroundColor: '#9CA3AF', alignItems: 'center', justifyContent: 'center',
  },
  optionTitle: { fontSize: typography.size.lg, fontWeight: typography.weight.semibold, marginBottom: spacing.xs },
  optionDesc: { fontSize: typography.size.sm, textAlign: 'center' },
})
