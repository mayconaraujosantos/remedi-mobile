import React from 'react'
import { TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTheme, spacing, radius } from '@/theme'

interface SocialButtonProps {
  icon: keyof typeof Ionicons.glyphMap
  onPress: () => void
}

export function SocialButton({ icon, onPress }: SocialButtonProps) {
  const { authColors } = useTheme()

  return (
    <TouchableOpacity
      style={[styles.button, { borderColor: authColors.border, backgroundColor: authColors.background }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons name={icon} size={24} color={authColors.text} />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  button: {
    width: 56, height: 56, borderRadius: radius.sm, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
})
