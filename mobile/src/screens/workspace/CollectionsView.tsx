import React, { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { FolderKanban, Plus, Trash2 } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { BaseButton, BaseInput } from '../../components/ui'

export function CollectionsView() {
  const { collections, addCollection, deleteCollection } = useMobileVault()
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <Text className="font-display-bold text-sm text-slate-950">New Collection</Text>
        <BaseInput
          value={name}
          onChangeText={setName}
          placeholder="Collection name (e.g. Weekend Trip)"
          autoCapitalize="sentences"
        />
        <BaseInput
          value={desc}
          onChangeText={setDesc}
          placeholder="Short description"
          autoCapitalize="sentences"
        />
        <BaseButton
          label="Create Collection"
          size="sm"
          icon={<Plus size={14} color="#ffffff" />}
          onPress={() => {
            addCollection(name, desc)
            setName('')
            setDesc('')
          }}
        />
      </View>

      <View className="mt-4 gap-3">
        {collections.map((c) => (
          <View
            key={c.id}
            className="flex-row items-start justify-between rounded-2xl border border-slate-200 bg-white p-4"
          >
            <View className="flex-1 pr-3">
              <View className="flex-row items-center gap-2">
                <FolderKanban size={15} color="#2563eb" />
                <Text className="font-display-bold text-sm text-slate-950">{c.name}</Text>
              </View>
              <Text className="font-sans mt-1 text-xs text-slate-500">{c.description}</Text>
              <Text className="font-sans-semibold mt-2 text-[11px] text-brand-deep">
                {c.memoryIds.length} linked memories
              </Text>
            </View>
            <Pressable onPress={() => deleteCollection(c.id)}>
              <Trash2 size={15} color="#e11d48" />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
