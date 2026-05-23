import React, { useState } from 'react'
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  type TextInputProps,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTheme, spacing, radius, typography } from '@/theme'

interface AuthInputProps extends TextInputProps {
  icon?: keyof typeof Ionicons.glyphMap
  isPassword?: boolean
  hasError?: boolean
}

export function AuthInput({
  icon,
  isPassword = false,
  hasError = false,
  style,
  ...props
}: AuthInputProps) {
  const [showPassword, setShowPassword] = useState(false)
  const { authColors } = useTheme()

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: authColors.inputBg, borderColor: authColors.border },
        hasError && { borderColor: authColors.borderError, backgroundColor: authColors.errorLight },
        style as object,
      ]}
    >
      {icon && (
        <Ionicons name={icon} size={20} color={authColors.textMuted} style={styles.icon} />
      )}
      <TextInput
        style={[styles.input, { color: authColors.text }]}
        placeholderTextColor={authColors.textMuted}
        secureTextEntry={isPassword && !showPassword}
        {...props}
      />
      {isPassword && (
        <TouchableOpacity
          onPress={() => setShowPassword(!showPassword)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={authColors.textMuted}
          />
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    height: 52,
  },
  icon: { marginRight: spacing.sm },
  input: { flex: 1, fontSize: typography.size.md },
})
