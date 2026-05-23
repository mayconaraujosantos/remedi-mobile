import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuthStore } from '@/store/auth.store'
import { useUpdateProfile } from '@/hooks/useProfile'
import { colors, spacing, radius, typography, shadows } from '@/theme'

const TIMEZONES = [
  'America/Sao_Paulo',
  'America/Manaus',
  'America/Belem',
  'America/Fortaleza',
  'America/Recife',
  'America/Cuiaba',
  'America/Porto_Velho',
  'America/Boa_Vista',
  'America/Rio_Branco',
  'America/Noronha',
]

const LOCALES = [
  { value: 'pt-BR', label: 'Português (Brasil)' },
  { value: 'en-US', label: 'English (US)' },
  { value: 'es-ES', label: 'Español' },
]

export default function ProfileScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { user, logout } = useAuthStore()
  const updateProfile = useUpdateProfile()

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [timezone, setTimezone] = useState(user?.timezone ?? 'America/Sao_Paulo')
  const [locale, setLocale] = useState(user?.locale ?? 'pt-BR')
  const [showTimezones, setShowTimezones] = useState(false)
  const [showLocales, setShowLocales] = useState(false)

  useEffect(() => {
    if (user) {
      setFullName(user.fullName)
      setPhone(user.phone ?? '')
      setTimezone(user.timezone)
      setLocale(user.locale)
    }
  }, [user])

  async function handleSave() {
    if (!fullName.trim()) {
      Alert.alert('Campo obrigatório', 'Informe seu nome completo.')
      return
    }
    try {
      await updateProfile.mutateAsync({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        timezone,
        locale,
      })
      Alert.alert('Perfil atualizado', 'Suas informações foram salvas.')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string }
      Alert.alert('Erro ao salvar', error.response?.data?.message ?? error.message ?? 'Tente novamente.')
    }
  }

  async function handleLogout() {
    Alert.alert('Encerrar sessão', 'Deseja sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          await logout()
          router.replace('/(auth)/login')
        },
      },
    ])
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meu perfil</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitial}>{(user?.fullName ?? 'U')[0].toUpperCase()}</Text>
          </View>
          <Text style={styles.email}>{user?.email}</Text>
          <Text style={styles.memberSince}>
            Membro desde{' '}
            {user?.createdAt
              ? new Date(user.createdAt).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
              : '—'}
          </Text>
        </View>

        {/* Dados pessoais */}
        <Text style={styles.sectionTitle}>Dados pessoais</Text>

        <Text style={styles.label}>Nome completo *</Text>
        <TextInput
          style={styles.input}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Seu nome completo"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Telefone (opcional)</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="+55 11 99999-9999"
          placeholderTextColor={colors.textMuted}
          keyboardType="phone-pad"
        />

        {/* Preferências */}
        <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>Preferências</Text>

        <Text style={styles.label}>Fuso horário</Text>
        <TouchableOpacity
          style={styles.selectBtn}
          onPress={() => { setShowTimezones((v) => !v); setShowLocales(false) }}
        >
          <Text style={styles.selectBtnText}>{timezone}</Text>
          <Text style={styles.chevron}>{showTimezones ? '▲' : '▼'}</Text>
        </TouchableOpacity>
        {showTimezones && (
          <View style={styles.dropdown}>
            {TIMEZONES.map((tz) => (
              <TouchableOpacity
                key={tz}
                style={[styles.dropdownItem, timezone === tz && styles.dropdownItemActive]}
                onPress={() => { setTimezone(tz); setShowTimezones(false) }}
              >
                <Text style={[styles.dropdownItemText, timezone === tz && styles.dropdownItemTextActive]}>{tz}</Text>
                {timezone === tz && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.label}>Idioma</Text>
        <TouchableOpacity
          style={styles.selectBtn}
          onPress={() => { setShowLocales((v) => !v); setShowTimezones(false) }}
        >
          <Text style={styles.selectBtnText}>{LOCALES.find((l) => l.value === locale)?.label ?? locale}</Text>
          <Text style={styles.chevron}>{showLocales ? '▲' : '▼'}</Text>
        </TouchableOpacity>
        {showLocales && (
          <View style={styles.dropdown}>
            {LOCALES.map((l) => (
              <TouchableOpacity
                key={l.value}
                style={[styles.dropdownItem, locale === l.value && styles.dropdownItemActive]}
                onPress={() => { setLocale(l.value); setShowLocales(false) }}
              >
                <Text style={[styles.dropdownItemText, locale === l.value && styles.dropdownItemTextActive]}>{l.label}</Text>
                {locale === l.value && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Salvar */}
        <TouchableOpacity
          style={[styles.saveBtn, updateProfile.isPending && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={updateProfile.isPending}
        >
          {updateProfile.isPending
            ? <ActivityIndicator color={colors.textInverse} />
            : <Text style={styles.saveBtnText}>Salvar alterações</Text>
          }
        </TouchableOpacity>

        {/* Logout */}
        <View style={styles.dangerZone}>
          <Text style={styles.dangerTitle}>Sessão</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>Encerrar sessão</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: insets.bottom + spacing.lg }} />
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
  scrollContent: { padding: spacing.lg },
  avatarSection: { alignItems: 'center', marginBottom: spacing.lg },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarInitial: { fontSize: typography.size['4xl'], fontWeight: typography.weight.bold, color: colors.textInverse },
  email: { fontSize: typography.size.md, color: colors.text, fontWeight: typography.weight.medium },
  memberSince: { fontSize: typography.size.sm, color: colors.textMuted, marginTop: spacing.xs },
  sectionTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.xs,
  },
  label: { fontSize: typography.size.sm, fontWeight: typography.weight.semibold, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    fontSize: typography.size.md,
    color: colors.text,
  },
  selectBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectBtnText: { fontSize: typography.size.md, color: colors.text },
  chevron: { fontSize: typography.size.xs, color: colors.textMuted },
  dropdown: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  dropdownItemActive: { backgroundColor: colors.primaryLight },
  dropdownItemText: { fontSize: typography.size.base, color: colors.textSecondary },
  dropdownItemTextActive: { color: colors.primary, fontWeight: typography.weight.semibold },
  checkmark: { color: colors.primary, fontWeight: typography.weight.bold },
  saveBtn: {
    marginTop: spacing.xl,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: colors.textInverse, fontSize: typography.size.lg, fontWeight: typography.weight.bold },
  dangerZone: { marginTop: spacing.xl, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.lg },
  dangerTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  logoutBtn: { borderWidth: 1.5, borderColor: colors.error, borderRadius: radius.sm, padding: spacing.md, alignItems: 'center' },
  logoutBtnText: { color: colors.error, fontWeight: typography.weight.semibold, fontSize: typography.size.md },
})
