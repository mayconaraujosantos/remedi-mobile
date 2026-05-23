import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTheme, spacing, radius, typography } from '@/theme'

interface ResetOption {
  id: string
  icon: keyof typeof Ionicons.glyphMap
  iconColor: string
  iconBg: string
  title: string
  description: string
}

const resetOptions: ResetOption[] = [
  { id: 'email', icon: 'mail', iconColor: '#FFFFFF', iconBg: '#2CBAA0', title: 'Email', description: 'Redefinir senha via Email' },
  { id: '2fa', icon: 'lock-closed', iconColor: '#FFFFFF', iconBg: '#F59E0B', title: 'Autenticação 2FA', description: 'Redefinir senha via autenticação de 2 fatores' },
  { id: 'google', icon: 'shield-checkmark', iconColor: '#FFFFFF', iconBg: '#10B981', title: 'Google Auth', description: 'Redefinir senha via Google Auth' },
]

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { authColors } = useTheme()

  function handleOptionPress(option: ResetOption) {
    Alert.alert('Em breve', `A recuperação via ${option.title} estará disponível em breve.`)
  }

  return (
    <View style={[styles.container, { backgroundColor: authColors.background, paddingTop: insets.top + spacing.md }]}>
      <TouchableOpacity
        style={[styles.backButton, { borderColor: authColors.border }]}
        onPress={() => router.back()}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="chevron-back" size={24} color={authColors.text} />
      </TouchableOpacity>

      <Text style={[styles.title, { color: authColors.text }]}>Esqueceu a senha?</Text>
      <Text style={[styles.subtitle, { color: authColors.textSecondary }]}>
        Esqueceu sua senha? Então vamos redefinir sua senha 🔑
      </Text>

      <View style={styles.optionsList}>
        {resetOptions.map((option) => (
          <TouchableOpacity
            key={option.id}
            style={[styles.optionCard, { backgroundColor: authColors.primaryLight, borderColor: authColors.primaryMuted }]}
            onPress={() => handleOptionPress(option)}
            activeOpacity={0.7}
          >
            <View style={[styles.optionIcon, { backgroundColor: option.iconBg }]}>
              <Ionicons name={option.icon} size={22} color={option.iconColor} />
            </View>
            <View style={styles.optionContent}>
              <Text style={[styles.optionTitle, { color: authColors.text }]}>{option.title}</Text>
              <Text style={[styles.optionDescription, { color: authColors.textSecondary }]}>{option.description}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={authColors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ height: insets.bottom + spacing.lg }} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
  backButton: { width: 40, height: 40, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  title: { fontSize: typography.size['3xl'], fontWeight: typography.weight.bold, marginBottom: spacing.sm },
  subtitle: { fontSize: typography.size.base, lineHeight: 22, marginBottom: spacing.xl },
  optionsList: { gap: spacing.md },
  optionCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, padding: spacing.md, borderWidth: 1 },
  optionIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  optionContent: { flex: 1 },
  optionTitle: { fontSize: typography.size.md, fontWeight: typography.weight.semibold, marginBottom: 2 },
  optionDescription: { fontSize: typography.size.sm },
})
