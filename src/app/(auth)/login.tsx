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
import { Ionicons } from '@expo/vector-icons'
import { useAuthStore } from '@/store/auth.store'
import { useTheme, spacing, radius, typography } from '@/theme'
import { AuthInput, AuthButton, SocialButton } from '@/components/auth'

export default function LoginScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { login, isLoading } = useAuthStore()
  const { authColors } = useTheme()

  const [email, setEmail] = useState('test@remedi.com')
  const [password, setPassword] = useState('Test@1234')
  const [rememberMe, setRememberMe] = useState(false)

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha email e senha.')
      return
    }
    try {
      await login(email.trim(), password)
      router.replace('/(app)/reminders')
    } catch (err: unknown) {
      const error = err as {
        response?: { status?: number; data?: { message?: string } }
        message?: string
        code?: string
      }
      const status = error.response?.status
      const msg = error.response?.data?.message ?? error.message ?? 'Erro desconhecido.'
      Alert.alert('Erro ao entrar', `[${status ?? error.code}] ${msg}`)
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
        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={[styles.logoIcon, { backgroundColor: authColors.primaryLight }]}>
            <Text style={styles.logoEmoji}>💊</Text>
          </View>
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: authColors.text }]}>
          Vamos entrar no{'\n'}
          <Text style={{ color: authColors.text }}>ReMedi</Text>
        </Text>

        {/* Email */}
        <Text style={[styles.label, { color: authColors.text }]}>Email</Text>
        <AuthInput
          icon="mail-outline"
          value={email}
          onChangeText={setEmail}
          placeholder="seu@email.com"
          autoCapitalize="none"
          keyboardType="email-address"
          returnKeyType="next"
        />

        {/* Password */}
        <Text style={[styles.label, { color: authColors.text, marginTop: spacing.md }]}>Senha</Text>
        <AuthInput
          icon="lock-closed-outline"
          isPassword
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••••••"
          returnKeyType="done"
          onSubmitEditing={handleLogin}
        />

        {/* Remember + Forgot */}
        <View style={styles.optionsRow}>
          <TouchableOpacity style={styles.rememberRow} onPress={() => setRememberMe(!rememberMe)} activeOpacity={0.7}>
            <View style={[styles.checkbox, { borderColor: authColors.border }, rememberMe && { backgroundColor: authColors.primary, borderColor: authColors.primary }]}>
              {rememberMe && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
            </View>
            <Text style={[styles.rememberText, { color: authColors.textSecondary }]}>Lembrar por 30 dias</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
            <Text style={[styles.forgotText, { color: authColors.primary }]}>Esqueceu a senha?</Text>
          </TouchableOpacity>
        </View>

        {/* Sign In Button */}
        <AuthButton title="Entrar" icon="arrow-forward" onPress={handleLogin} loading={isLoading} style={{ marginTop: spacing.lg }} />

        {/* Social Login */}
        <View style={styles.socialSection}>
          <View style={styles.socialButtons}>
            <SocialButton icon="logo-facebook" onPress={() => {}} />
            <SocialButton icon="logo-apple" onPress={() => {}} />
            <SocialButton icon="logo-google" onPress={() => {}} />
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: authColors.textSecondary }]}>Não tem uma conta? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
            <Text style={[styles.footerLink, { color: authColors.primary }]}>Criar conta</Text>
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

  title: { fontSize: typography.size['4xl'], fontWeight: typography.weight.bold, lineHeight: 40, marginBottom: spacing.xl },

  label: { fontSize: typography.size.sm, fontWeight: typography.weight.medium, marginBottom: spacing.sm },

  optionsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  rememberRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  rememberText: { fontSize: typography.size.sm },
  forgotText: { fontSize: typography.size.sm, fontWeight: typography.weight.semibold },

  socialSection: { marginTop: spacing.xl, alignItems: 'center' },
  socialButtons: { flexDirection: 'row', gap: spacing.md },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  footerText: { fontSize: typography.size.base },
  footerLink: { fontSize: typography.size.base, fontWeight: typography.weight.semibold, textDecorationLine: 'underline' },
})
