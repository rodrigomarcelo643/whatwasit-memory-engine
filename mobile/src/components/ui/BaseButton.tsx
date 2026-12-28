import React from 'react'
import { ActivityIndicator, Pressable, Text } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'

interface BaseButtonProps {
  label: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'danger' | 'dark'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  disabled?: boolean
  icon?: React.ReactNode
  className?: string
}

export function BaseButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  className = '',
}: BaseButtonProps) {
  const isDisabled = disabled || loading
  const padY = size === 'sm' ? 9 : size === 'lg' ? 14 : 12
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm'

  if (variant === 'primary') {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        className={`overflow-hidden rounded-xl active:opacity-90 ${isDisabled ? 'opacity-60' : ''} ${className}`}
      >
        <LinearGradient
          colors={['#1d4ed8', '#2563eb', '#a855f7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            paddingVertical: padY,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {loading ? <ActivityIndicator size="small" color="#ffffff" /> : icon}
          <Text className={`font-sans-bold text-white ${textSize}`}>{label}</Text>
        </LinearGradient>
      </Pressable>
    )
  }

  const styleMap = {
    secondary: 'border border-slate-200 bg-slate-50 active:bg-slate-100',
    danger: 'border border-rose-200 bg-rose-50 active:bg-rose-100',
    dark: 'bg-slate-900 active:bg-slate-800',
  }

  const textMap = {
    secondary: 'text-slate-700',
    danger: 'text-rose-700',
    dark: 'text-white',
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={{ paddingVertical: padY, paddingHorizontal: 16 }}
      className={`flex-row items-center justify-center gap-2 rounded-xl ${styleMap[variant]} ${isDisabled ? 'opacity-60' : ''} ${className}`}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'dark' ? '#ffffff' : variant === 'danger' ? '#e11d48' : '#334155'}
        />
      ) : (
        icon
      )}
      <Text className={`font-sans-bold ${textSize} ${textMap[variant]}`}>{label}</Text>
    </Pressable>
  )
}
