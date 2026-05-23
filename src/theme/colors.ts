// ─── Types ────────────────────────────────────────────────────────────────────

export interface AppColors {
  primary: string
  primaryDark: string
  primaryLight: string
  primaryMuted: string
  headerBg: string
  headerBgDark: string
  headerText: string
  headerMuted: string
  background: string
  surface: string
  surfaceAlt: string
  text: string
  textSecondary: string
  textMuted: string
  textInverse: string
  border: string
  borderLight: string
  success: string
  successLight: string
  warning: string
  warningLight: string
  error: string
  errorLight: string
  info: string
  infoLight: string
  purple: string
  purpleLight: string
  gray: string
  grayLight: string
}

export interface AuthColors {
  primary: string
  primaryDark: string
  primaryLight: string
  primaryMuted: string
  background: string
  surface: string
  inputBg: string
  text: string
  textSecondary: string
  textMuted: string
  textInverse: string
  border: string
  borderFocus: string
  borderError: string
  error: string
  errorLight: string
  success: string
  warning: string
}

// ─── Light Colors ─────────────────────────────────────────────────────────────

export const lightColors: AppColors = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primaryLight: '#EFF6FF',
  primaryMuted: '#DBEAFE',
  headerBg: '#1E3A5F',
  headerBgDark: '#0F2942',
  headerText: '#FFFFFF',
  headerMuted: '#93C5FD',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  text: '#1E293B',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  success: '#10B981',
  successLight: '#DCFCE7',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#EFF6FF',
  purple: '#8B5CF6',
  purpleLight: '#EDE9FE',
  gray: '#6B7280',
  grayLight: '#F1F5F9',
}

// ─── Dark Colors ──────────────────────────────────────────────────────────────

export const darkColors: AppColors = {
  primary: '#3B82F6',
  primaryDark: '#2563EB',
  primaryLight: '#1E293B',
  primaryMuted: '#1E3A5F',
  headerBg: '#0F172A',
  headerBgDark: '#020617',
  headerText: '#F1F5F9',
  headerMuted: '#64748B',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceAlt: '#334155',
  text: '#F1F5F9',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  textInverse: '#0F172A',
  border: '#334155',
  borderLight: '#1E293B',
  success: '#34D399',
  successLight: '#064E3B',
  warning: '#FBBF24',
  warningLight: '#78350F',
  error: '#F87171',
  errorLight: '#7F1D1D',
  info: '#60A5FA',
  infoLight: '#1E3A5F',
  purple: '#A78BFA',
  purpleLight: '#2E1065',
  gray: '#9CA3AF',
  grayLight: '#374151',
}

// ─── Auth Colors ──────────────────────────────────────────────────────────────

export const lightAuthColors: AuthColors = {
  primary: '#2CBAA0',
  primaryDark: '#1FA88E',
  primaryLight: '#E8F8F4',
  primaryMuted: '#B8EDE2',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  inputBg: '#F7F8FA',
  text: '#1A1D26',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  textInverse: '#FFFFFF',
  border: '#E5E7EB',
  borderFocus: '#2CBAA0',
  borderError: '#EF4444',
  error: '#EF4444',
  errorLight: '#FEF2F2',
  success: '#10B981',
  warning: '#F59E0B',
}

export const darkAuthColors: AuthColors = {
  primary: '#34D399',
  primaryDark: '#2CBAA0',
  primaryLight: '#064E3B',
  primaryMuted: '#065F46',
  background: '#0F172A',
  surface: '#1E293B',
  inputBg: '#334155',
  text: '#F1F5F9',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  textInverse: '#0F172A',
  border: '#334155',
  borderFocus: '#34D399',
  borderError: '#F87171',
  error: '#F87171',
  errorLight: '#7F1D1D',
  success: '#34D399',
  warning: '#FBBF24',
}
