import React, { useState } from 'react'
import { Pressable, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native'
import { Eye, EyeOff, X } from 'lucide-react-native'

interface BaseInputProps {
  value: string
  onChangeText: (text: string) => void
  label?: string
  placeholder?: string
  required?: boolean
  secureTextEntry?: boolean
  keyboardType?: KeyboardTypeOptions
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  multiline?: boolean
  maxLength?: number
  digitsOnly?: boolean
  clearable?: boolean
  editable?: boolean
  icon?: React.ReactNode
  onSubmitEditing?: () => void
  inputClassName?: string
  className?: string
}

export function BaseInput({
  value,
  onChangeText,
  label,
  placeholder,
  required = false,
  secureTextEntry = false,
  keyboardType,
  autoCapitalize = 'none',
  multiline = false,
  maxLength,
  digitsOnly = false,
  clearable = false,
  editable = true,
  icon,
  onSubmitEditing,
  inputClassName = '',
  className = '',
}: BaseInputProps) {
  const [hidden, setHidden] = useState(secureTextEntry)
  const [focused, setFocused] = useState(false)

  function handleChange(text: string) {
    let next = digitsOnly ? text.replace(/\D/g, '') : text
    if (maxLength !== undefined) next = next.slice(0, maxLength)
    onChangeText(next)
  }

  return (
    <View className={className}>
      {!!label && (
        <Text className="font-sans-semibold text-xs text-slate-500">
          {label}
          {required ? <Text className="text-rose-500"> *</Text> : null}
        </Text>
      )}
      <View
        className={`mt-1 flex-row items-center border-b pb-2 ${
          focused ? 'border-brand-indigo' : 'border-slate-200'
        }`}
      >
        {icon && <View className="mr-2.5">{icon}</View>}
        <TextInput
          value={value}
          onChangeText={handleChange}
          placeholder={placeholder}
          placeholderTextColor="#94a3b8"
          secureTextEntry={secureTextEntry ? hidden : false}
          keyboardType={digitsOnly ? 'number-pad' : keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          multiline={multiline}
          maxLength={maxLength}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmitEditing}
          className={`font-sans-medium flex-1 text-sm text-slate-900 ${inputClassName}`}
        />

        {clearable && value.length > 0 && (
          <Pressable onPress={() => onChangeText('')} hitSlop={8}>
            <X size={16} color="#94a3b8" />
          </Pressable>
        )}

        {secureTextEntry && (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            {hidden ? <Eye size={17} color="#64748b" /> : <EyeOff size={17} color="#64748b" />}
          </Pressable>
        )}
      </View>
    </View>
  )
}
