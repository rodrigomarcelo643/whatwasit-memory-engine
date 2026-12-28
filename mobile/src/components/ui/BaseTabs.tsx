import React from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { formatBadgeCount } from '../../types/vault'

export interface TabOption<T extends string = string> {
  id: T
  label: string
  count?: number
}

interface BaseTabsProps<T extends string> {
  tabs: ReadonlyArray<TabOption<T>>
  activeId: T
  onChange: (id: T) => void
  scrollable?: boolean
  className?: string
}

export function BaseTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  scrollable = false,
  className = '',
}: BaseTabsProps<T>) {
  const content = (
    <View className="flex-row border-b border-slate-200">
      {tabs.map((tab) => {
        const active = tab.id === activeId
        return (
          <Pressable
            key={tab.id}
            onPress={() => onChange(tab.id)}
            className={`mr-5 flex-row items-center gap-1.5 border-b-2 pb-2.5 ${
              active ? 'border-brand-indigo' : 'border-transparent'
            }`}
          >
            <Text
              className={`text-xs ${
                active ? 'font-sans-bold text-brand-deep' : 'font-sans-semibold text-slate-500'
              }`}
            >
              {tab.label}
            </Text>
            {!!tab.count && tab.count > 0 && (
              <View className="rounded-full bg-emerald-100 px-1.5 py-0.5">
                <Text className="font-sans-bold text-[10px] text-emerald-700">
                  {formatBadgeCount(tab.count)}
                </Text>
              </View>
            )}
          </Pressable>
        )
      })}
    </View>
  )

  if (scrollable) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className={className}>
        {content}
      </ScrollView>
    )
  }

  return <View className={className}>{content}</View>
}
