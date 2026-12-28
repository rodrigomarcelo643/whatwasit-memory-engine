import React, { useState } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { Camera, ImagePlus } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { BaseButton, BaseInput, BaseModal, BaseSelect } from '../ui'

interface QuickCaptureModalProps {
  visible: boolean
  onClose: () => void
}

export function QuickCaptureModal({ visible, onClose }: QuickCaptureModalProps) {
  const { spaces, addMemory } = useMobileVault()
  const [title, setTitle] = useState('')
  const [space, setSpace] = useState(spaces[0] || 'Galleries')
  const [notes, setNotes] = useState('')
  const [price, setPrice] = useState('')
  const [tagsRaw, setTagsRaw] = useState('')
  const [imageUri, setImageUri] = useState<string | undefined>(undefined)
  const [saving, setSaving] = useState(false)

  async function pickImage(fromCamera: boolean) {
    if (fromCamera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync()
      if (!perm.granted) return
      const res = await ImagePicker.launchCameraAsync({ quality: 0.8 })
      if (!res.canceled && res.assets[0]) setImageUri(res.assets[0].uri)
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!perm.granted) return
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      })
      if (!res.canceled && res.assets[0]) setImageUri(res.assets[0].uri)
    }
  }

  async function handleSave() {
    if (!title.trim()) return
    setSaving(true)
    await addMemory({
      title: title.trim(),
      category: space,
      notes: notes.trim(),
      price: price.trim() || undefined,
      tags: tagsRaw
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean),
      imageUri,
    })
    setSaving(false)
    setTitle('')
    setNotes('')
    setPrice('')
    setTagsRaw('')
    setImageUri(undefined)
    onClose()
  }

  return (
    <BaseModal visible={visible} title="Quick Capture" onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => void pickImage(true)}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-3"
          >
            <Camera size={16} color="#1d4ed8" />
            <Text className="font-sans-bold text-xs text-slate-800">Camera</Text>
          </Pressable>
          <Pressable
            onPress={() => void pickImage(false)}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-3"
          >
            <ImagePlus size={16} color="#1d4ed8" />
            <Text className="font-sans-bold text-xs text-slate-800">Gallery</Text>
          </Pressable>
        </View>

        {imageUri && (
          <Image
            source={{ uri: imageUri }}
            className="mt-3 h-40 w-full rounded-2xl"
            resizeMode="cover"
          />
        )}

        <BaseInput
          value={title}
          onChangeText={setTitle}
          label="Title"
          required
          placeholder="What are you saving?"
          autoCapitalize="sentences"
          className="mt-4"
        />

        <BaseSelect
          label="Space"
          value={space}
          onChange={setSpace}
          options={spaces.map((s) => ({ value: s, label: s }))}
          className="mt-4"
        />

        <BaseInput
          value={notes}
          onChangeText={setNotes}
          label="Notes"
          placeholder="Add helpful context to recall later..."
          autoCapitalize="sentences"
          multiline
          className="mt-4"
        />

        <View className="mt-4 flex-row gap-3">
          <BaseInput
            value={price}
            onChangeText={setPrice}
            label="Price (Optional)"
            placeholder="₱0"
            className="flex-1"
          />
          <BaseInput
            value={tagsRaw}
            onChangeText={setTagsRaw}
            label="Tags"
            placeholder="desk, receipt"
            className="flex-1"
          />
        </View>

        <BaseButton
          label={saving ? 'Saving...' : 'Save to Memory Vault'}
          loading={saving}
          onPress={() => void handleSave()}
          size="lg"
          className="mt-6"
        />
      </ScrollView>
    </BaseModal>
  )
}
