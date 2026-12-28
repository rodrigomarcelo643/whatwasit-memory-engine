import React from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
}

interface BaseSelectProps<T extends string> {
  label?: string
  options: ReadonlyArray<SelectOption<T>>
  value: T
  onChange: (value: T) => void
  tone?: 'brand' | 'dark'
  wrap?: boolean
  className?: string
}

export function BaseSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  tone = 'brand',
  wrap = false,
  className = '',
}: BaseSelectProps<T>) {
  const activeBg = tone === 'dark' ? 'bg-slate-900 border-slate-900' : 'bg-brand-deep border-brand-deep'

  const pills = (
    <View className={wrap ? 'flex-row flex-wrap gap-2' : 'flex-row gap-2'}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            className={`rounded-full border px-3 py-1.5 ${
              active ? activeBg : 'border-slate-200 bg-white'
            }`}
          >
            <Text
              className={`text-xs ${
                active ? 'font-sans-bold text-white' : 'font-sans-semibold text-slate-600'
              }`}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )

  return (
    <View className={className}>
      {!!label && (
        <Text className="font-sans-semibold mb-2 text-xs text-slate-500">{label}</Text>
      )}
      {wrap ? pills : <ScrollView horizontal showsHorizontalScrollIndicator={false}>{pills}</ScrollView>}
    </View>
  )
}
