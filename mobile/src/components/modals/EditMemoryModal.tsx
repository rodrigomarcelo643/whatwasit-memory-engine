import React, { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useMobileVault } from '../../context/VaultContext'
import type { VaultMemory } from '../../types/vault'
import { BaseButton, BaseInput, BaseModal, BaseSelect } from '../ui'

interface EditMemoryModalProps {
  memory: VaultMemory | null
  onClose: () => void
}

export function EditMemoryModal({ memory, onClose }: EditMemoryModalProps) {
  const { spaces, updateMemory } = useMobileVault()
  const [title, setTitle] = useState('')
  const [space, setSpace] = useState('Galleries')
  const [notes, setNotes] = useState('')
  const [tagsRaw, setTagsRaw] = useState('')

  useEffect(() => {
    if (memory) {
      setTitle(memory.title)
      setSpace(memory.category)
      setNotes(memory.notes)
      setTagsRaw(memory.tags.join(', '))
    }
  }, [memory])

  if (!memory) return null

  async function handleSave() {
    if (!memory || !title.trim()) return
    await updateMemory(memory.id, {
      title: title.trim(),
      category: space,
      notes: notes.trim(),
      tags: tagsRaw
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean),
    })
    onClose()
  }

  return (
    <BaseModal visible={Boolean(memory)} title="Edit Memory" onClose={onClose}>
      <View className="gap-4">
        <BaseInput
          value={title}
          onChangeText={setTitle}
          label="Title"
          autoCapitalize="sentences"
        />

        <BaseSelect
          label="Space"
          value={space}
          onChange={setSpace}
          options={spaces.map((s) => ({ value: s, label: s }))}
        />

        <BaseInput
          value={notes}
          onChangeText={setNotes}
          label="Notes"
          autoCapitalize="sentences"
          multiline
        />

        <BaseInput value={tagsRaw} onChangeText={setTagsRaw} label="Tags" />

        <BaseButton label="Save Changes" onPress={() => void handleSave()} size="lg" />
      </View>
    </BaseModal>
  )
}
