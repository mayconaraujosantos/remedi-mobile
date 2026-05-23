import React from 'react'
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  type ViewStyle,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTheme, spacing, radius, typography } from '@/theme'

interface AuthButtonProps {
  title: string
  onPress: () => void
  loading?: boolean
  disabled?: boolean
  variant?: 'primary' | 'outline'
  icon?: keyof typeof Ionicons.glyphMap
  style?: ViewStyle
}

export function AuthButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  icon,
  style,
}: AuthButtonProps) {
  const { authColors } = useTheme()
  const isPrimary = variant === 'primary'

  return (
    <TouchableOpacity
      style={[
        styles.button,
        isPrimary
          ? { backgroundColor: authColors.primary }
          : { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: authColors.primary },
        (disabled || loading) && styles.buttonDisabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? '#FFFFFF' : authColors.primary} />
      ) : (
        <>
          <Text
            style={[
              styles.buttonText,
              { color: isPrimary ? '#FFFFFF' : authColors.primary },
            ]}
          >
            {title}
          </Text>
          {icon && (
            <Ionicons
              name={icon}
              size={20}
              color={isPrimary ? '#FFFFFF' : authColors.primary}
              style={styles.icon}
            />
          )}
        </>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.lg,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { fontSize: typography.size.lg, fontWeight: typography.weight.semibold },
  icon: { marginLeft: spacing.sm },
})
