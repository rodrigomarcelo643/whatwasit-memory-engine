import React, { useMemo, useState } from 'react'
import { Image, ScrollView, Text, View } from 'react-native'
import { BookOpen } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { BaseSelect } from '../../components/ui'
import { getMemoryImageSource } from '../tabs/MemoryFeedTab'

export function MemoryBookView() {
  const { user, memories } = useMobileVault()
  const [order, setOrder] = useState<'newest' | 'chronological'>('newest')

  const pages = useMemo(
    () => (order === 'chronological' ? [...memories].reverse() : memories),
    [memories, order],
  )

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-xs">
        <View className="flex-row items-center gap-2">
          <BookOpen size={18} color="#1d4ed8" />
          <Text className="font-display-bold text-lg text-slate-950">
            {user.displayName}’s Memory Book
          </Text>
        </View>
        <Text className="font-sans mt-1 text-xs text-slate-500">
          Compiled chapters from your saved moments ({pages.length} pages).
        </Text>

        <BaseSelect
          value={order}
          onChange={setOrder}
          options={[
            { value: 'newest', label: 'Newest First' },
            { value: 'chronological', label: 'Chronological' },
          ]}
          className="mt-3"
        />
      </View>

      <View className="mt-4 gap-4">
        {pages.map((m, i) => (
          <View
            key={m.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
          >
            <Image
              source={getMemoryImageSource(m)}
              className="h-44 w-full"
              resizeMode="cover"
            />
            <View className="p-4">
              <Text className="font-sans-bold text-[10px] tracking-widest text-brand-indigo uppercase">
                Page {i + 1} · {m.category}
              </Text>
              <Text className="font-display-bold mt-1 text-base text-slate-950">{m.title}</Text>
              <Text className="font-sans mt-1 text-xs leading-5 text-slate-600">{m.notes}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
