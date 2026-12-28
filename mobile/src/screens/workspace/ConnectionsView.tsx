import React, { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Network, Trash2 } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { BaseButton, BaseInput } from '../../components/ui'

export function ConnectionsView() {
  const { memories, connections, addConnection, deleteConnection } = useMobileVault()
  const [title, setTitle] = useState('')
  const [reason, setReason] = useState('')

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <Text className="font-display-bold text-sm text-slate-950">Link Memories</Text>
        <BaseInput
          value={title}
          onChangeText={setTitle}
          placeholder="Connection title"
          autoCapitalize="sentences"
        />
        <BaseInput
          value={reason}
          onChangeText={setReason}
          placeholder="Why are these memories connected?"
          autoCapitalize="sentences"
        />
        <BaseButton
          label="Save Connection"
          size="sm"
          icon={<Network size={14} color="#ffffff" />}
          onPress={() => {
            addConnection(
              title,
              reason,
              memories.slice(0, 2).map((m) => m.id),
            )
            setTitle('')
            setReason('')
          }}
        />
      </View>

      <View className="mt-4 gap-3">
        {connections.map((conn) => (
          <View
            key={conn.id}
            className="flex-row items-start justify-between rounded-2xl border border-slate-200 bg-white p-4"
          >
            <View className="flex-1 pr-3">
              <Text className="font-display-bold text-sm text-slate-950">{conn.title}</Text>
              <Text className="font-sans mt-1 text-xs text-slate-500">{conn.reason}</Text>
              <Text className="font-sans-semibold mt-2 text-[11px] text-teal-700">
                {conn.memoryIds.length} connected items
              </Text>
            </View>
            <Pressable onPress={() => deleteConnection(conn.id)}>
              <Trash2 size={15} color="#e11d48" />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
