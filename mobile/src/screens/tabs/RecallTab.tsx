import React, { useMemo, useState } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'
import { Cloud, HardDrive, Search } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { BaseInput, BaseSelect, BaseTabs } from '../../components/ui'
import { getMemoryImageSource } from './MemoryFeedTab'
import type { VaultMemory } from '../../types/vault'

interface RecallTabProps {
  onEditMemory: (memory: VaultMemory) => void
}

export function RecallTab({ onEditMemory }: RecallTabProps) {
  const { memories, spaces } = useMobileVault()
  const [query, setQuery] = useState('')
  const [timeframe, setTimeframe] = useState<'any' | 'today' | 'week' | 'month'>('any')
  const [spaceFilter, setSpaceFilter] = useState<string>('All')

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const now = Date.now()
    return memories.filter((m) => {
      if (spaceFilter !== 'All' && m.category !== spaceFilter) return false
      if (timeframe !== 'any') {
        const ageHrs = (now - new Date(m.createdAt).getTime()) / (1000 * 60 * 60)
        if (timeframe === 'today' && ageHrs > 24) return false
        if (timeframe === 'week' && ageHrs > 24 * 7) return false
        if (timeframe === 'month' && ageHrs > 24 * 30) return false
      }
      if (!q) return true
      return (
        m.title.toLowerCase().includes(q) ||
        m.notes.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.location || '').toLowerCase().includes(q) ||
        (m.price || '').toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [memories, query, spaceFilter, timeframe])

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 118 }}>
      <Text className="font-display-bold text-xl text-slate-950">Recall Search</Text>
      <Text className="font-sans mt-0.5 text-xs text-slate-500">
        Search by keywords, notes, tags, prices, or rough dates.
      </Text>

      <BaseInput
        value={query}
        onChangeText={setQuery}
        placeholder='Try "keyboard", "ramen", "₱4,200"...'
        icon={<Search size={17} color="#6366f1" />}
        clearable
        className="mt-4"
      />

      <BaseTabs
        activeId={timeframe}
        onChange={setTimeframe}
        tabs={[
          { id: 'any', label: 'Any Time' },
          { id: 'today', label: 'Today' },
          { id: 'week', label: 'This Week' },
          { id: 'month', label: 'This Month' },
        ]}
        className="mt-3"
      />

      <BaseSelect
        value={spaceFilter}
        onChange={setSpaceFilter}
        tone="dark"
        options={['All', ...spaces].map((sp) => ({ value: sp, label: sp }))}
        className="mt-3"
      />

      <View className="mt-4 gap-3">
        {results.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => onEditMemory(m)}
            className="flex-row gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs"
          >
            <Image
              source={getMemoryImageSource(m)}
              className="h-20 w-20 rounded-xl"
              resizeMode="cover"
            />
            <View className="flex-1 justify-between">
              <View>
                <View className="flex-row items-center justify-between gap-2">
                  <Text
                    className="font-display-bold flex-1 text-sm text-slate-950"
                    numberOfLines={1}
                  >
                    {m.title}
                  </Text>
                  {m.isSynced ? (
                    <Cloud size={13} color="#059669" />
                  ) : (
                    <HardDrive size={13} color="#d97706" />
                  )}
                </View>
                <Text className="font-sans mt-0.5 text-xs text-slate-500" numberOfLines={2}>
                  {m.notes}
                </Text>
              </View>
              <Text className="font-sans-semibold text-[11px] text-brand-deep">
                {m.category}
                {m.price ? ` · ${m.price}` : ''}
              </Text>
            </View>
          </Pressable>
        ))}

        {results.length === 0 && (
          <View className="items-center rounded-2xl border border-slate-200 bg-white p-8">
            <Text className="font-display-bold text-sm text-slate-800">No matches found</Text>
            <Text className="font-sans mt-1 text-center text-xs text-slate-500">
              Try a different keyword, tag, or timeframe filter.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  )
}
