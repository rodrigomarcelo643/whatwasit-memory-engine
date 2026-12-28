import React, { useMemo, useState } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'
import { useMobileVault } from '../../context/VaultContext'
import { BaseSelect } from '../../components/ui'
import { getMemoryImageSource } from '../tabs/MemoryFeedTab'
import type { VaultMemory } from '../../types/vault'

interface LibraryBoardViewProps {
  mode: 'library' | 'board'
  initialSpace?: string
  onEditMemory: (memory: VaultMemory) => void
}

export function LibraryBoardView({ mode, initialSpace, onEditMemory }: LibraryBoardViewProps) {
  const { spaces, memories } = useMobileVault()
  const [selectedSpace, setSelectedSpace] = useState(initialSpace || 'All')

  const filtered = useMemo(
    () =>
      selectedSpace === 'All'
        ? memories
        : memories.filter((m) => m.category === selectedSpace),
    [memories, selectedSpace],
  )

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 100 }}>
      <BaseSelect
        value={selectedSpace}
        onChange={setSelectedSpace}
        options={['All', ...spaces].map((sp) => ({ value: sp, label: sp }))}
        className="mb-4"
      />

      <View className="flex-row flex-wrap justify-between gap-y-3">
        {filtered.map((m, idx) => (
          <Pressable
            key={m.id}
            onPress={() => onEditMemory(m)}
            style={{ width: '48.5%' }}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs"
          >
            <Image
              source={getMemoryImageSource(m)}
              className={mode === 'board' && idx % 2 === 0 ? 'h-40 w-full' : 'h-32 w-full'}
              resizeMode="cover"
            />
            <View className="p-3">
              <Text className="font-display-bold text-xs text-slate-950" numberOfLines={1}>
                {m.title}
              </Text>
              <Text className="font-sans mt-0.5 text-[11px] text-slate-500" numberOfLines={1}>
                {m.category}
                {m.price ? ` · ${m.price}` : ''}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  )
}
