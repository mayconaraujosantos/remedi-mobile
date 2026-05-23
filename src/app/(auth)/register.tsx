import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuthStore } from '@/store/auth.store'
import { useTheme, spacing, radius, typography } from '@/theme'
import { AuthInput, AuthButton } from '@/components/auth'

export default function RegisterScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { register, isLoading } = useAuthStore()
  const { authColors } = useTheme()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')

  async function handleRegister() {
    setPasswordError('')
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha todos os campos.')
      return
    }
    if (password !== confirmPassword) {
      setPasswordError('As senhas não coincidem!')
      return
    }
    if (password.length < 8) {
      setPasswordError('A senha deve ter no mínimo 8 caracteres.')
      return
    }
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password, timezone: 'America/Sao_Paulo', locale: 'pt-BR' })
      router.replace('/(app)/reminders')
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { message?: string } }; message?: string; code?: string }
      const status = error.response?.status
      const msg = error.response?.data?.message ?? error.message ?? 'Erro desconhecido.'
      Alert.alert('Erro ao registrar', `[${status ?? error.code}] ${msg}`)
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: authColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoArea}>
          <View style={[styles.logoIcon, { backgroundColor: authColors.primaryLight }]}>
            <Text style={styles.logoEmoji}>💊</Text>
          </View>
        </View>

        <Text style={[styles.title, { color: authColors.text }]}>
          Crie sua conta{'\n'}agora mesmo.
        </Text>

        <Text style={[styles.label, { color: authColors.text }]}>Nome</Text>
        <AuthInput icon="mail-outline" value={fullName} onChangeText={setFullName} placeholder="Seu nome completo" autoCapitalize="words" returnKeyType="next" />

        <Text style={[styles.label, { color: authColors.text, marginTop: spacing.md }]}>Email</Text>
        <AuthInput icon="mail-outline" value={email} onChangeText={setEmail} placeholder="seu@email.com" autoCapitalize="none" keyboardType="email-address" returnKeyType="next" />

        <Text style={[styles.label, { color: authColors.text, marginTop: spacing.md }]}>Senha</Text>
        <AuthInput icon="lock-closed-outline" isPassword value={password} onChangeText={(t) => { setPassword(t); setPasswordError('') }} placeholder="••••••••••••" hasError={!!passwordError} returnKeyType="next" />

        <Text style={[styles.label, { color: authColors.text, marginTop: spacing.md }]}>Confirmação de senha</Text>
        <AuthInput icon="lock-closed-outline" isPassword value={confirmPassword} onChangeText={(t) => { setConfirmPassword(t); setPasswordError('') }} placeholder="••••••••••••" hasError={!!passwordError} returnKeyType="done" onSubmitEditing={handleRegister} />

        {!!passwordError && (
          <View style={[styles.errorBanner, { backgroundColor: authColors.errorLight }]}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={[styles.errorText, { color: authColors.error }]}>{passwordError}</Text>
          </View>
        )}

        <AuthButton title="Criar conta" icon="arrow-forward" onPress={handleRegister} loading={isLoading} style={{ marginTop: spacing.lg }} />

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: authColors.textSecondary }]}>Já tem uma conta? </Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={[styles.footerLink, { color: authColors.primary }]}>Entrar</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: insets.bottom + spacing.lg }} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flexGrow: 1, paddingHorizontal: spacing.lg },
  logoArea: { marginBottom: spacing.lg },
  logoIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  logoEmoji: { fontSize: 24 },
  title: { fontSize: typography.size['3xl'], fontWeight: typography.weight.bold, lineHeight: 34, marginBottom: spacing.xl },
  label: { fontSize: typography.size.sm, fontWeight: typography.weight.medium, marginBottom: spacing.sm },
  errorBanner: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.sm, padding: spacing.md, marginTop: spacing.md },
  errorIcon: { fontSize: 16, marginRight: spacing.sm },
  errorText: { fontSize: typography.size.sm, fontWeight: typography.weight.medium, flex: 1 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerText: { fontSize: typography.size.base },
  footerLink: { fontSize: typography.size.base, fontWeight: typography.weight.semibold, textDecorationLine: 'underline' },
})
