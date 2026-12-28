import React, { useState } from 'react'
import { Image, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import {
  Check,
  CloudUpload,
  FolderSync,
  ImagePlus,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
} from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { sampleKeyboard, sampleRamen, sampleSneakers } from '../../assets'

export function LocalVaultTab() {
  const {
    localFiles,
    nameRules,
    spaces,
    addNameRule,
    deleteNameRule,
    renameLocalFile,
    importLocalFile,
    syncLocalFileToCloud,
  } = useMobileVault()

  const [organizeMode, setOrganizeMode] = useState<'name-rules' | 'date' | 'default'>('name-rules')
  const [newKeyword, setNewKeyword] = useState('')
  const [newRuleSpace, setNewRuleSpace] = useState(spaces[0] || 'Galleries')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editSpace, setEditSpace] = useState('')

  async function handlePickFromDevice() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) return
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    })
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0]
      const fileName = asset.fileName || `IMG_${Date.now()}.jpg`
      importLocalFile(fileName, asset.uri)
    }
  }

  function handleSaveRule() {
    if (!newKeyword.trim()) return
    addNameRule(newKeyword, newRuleSpace)
    setNewKeyword('')
  }

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 118 }}>
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="font-display-bold text-xl text-slate-950">Local Device Vault</Text>
          <Text className="font-sans mt-0.5 text-xs text-slate-500">
            {Platform.OS === 'ios' ? 'iOS Photos & Local Folder' : 'Android Gallery & Screenshots'}
          </Text>
        </View>
        <Pressable
          onPress={() => void handlePickFromDevice()}
          className="flex-row items-center gap-1.5 rounded-xl bg-brand-indigo px-3 py-2"
        >
          <ImagePlus size={15} color="#ffffff" />
          <Text className="font-sans-bold text-xs text-white">Import</Text>
        </Pressable>
      </View>

      {/* Organization Mode Switcher (Name Rules / Date / Default) */}
      <View className="mt-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <View className="flex-row items-center gap-2">
          <Smartphone size={15} color="#1d4ed8" />
          <Text className="font-display-bold text-sm text-slate-900">
            Organize Device Files By
          </Text>
        </View>
        <View className="mt-3 flex-row gap-2">
          {(
            [
              { id: 'name-rules', label: 'Name Rules' },
              { id: 'date', label: 'Date / Month' },
              { id: 'default', label: 'Default' },
            ] as const
          ).map((m) => {
            const active = organizeMode === m.id
            return (
              <Pressable
                key={m.id}
                onPress={() => setOrganizeMode(m.id)}
                className={`flex-1 items-center rounded-xl border py-2 ${
                  active ? 'border-brand-indigo bg-brand-ice' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <Text
                  className={`text-xs ${
                    active ? 'font-sans-bold text-brand-deep' : 'font-sans-semibold text-slate-600'
                  }`}
                >
                  {m.label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        {/* Custom Name-Based Rules Editor */}
        {organizeMode === 'name-rules' && (
          <View className="mt-4 border-t border-slate-100 pt-3">
            <Text className="font-sans-bold text-[11px] text-slate-500 uppercase">
              Custom Filename Rules
            </Text>
            <View className="mt-2 flex-row items-center gap-2">
              <TextInput
                value={newKeyword}
                onChangeText={setNewKeyword}
                placeholder="Filename contains (e.g. invoice)"
                placeholderTextColor="#94a3b8"
                className="font-sans-medium flex-1 border-b border-slate-200 pb-1.5 text-xs text-slate-900"
              />
              <Pressable
                onPress={handleSaveRule}
                className="flex-row items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5"
              >
                <Plus size={13} color="#ffffff" />
                <Text className="font-sans-bold text-xs text-white">Rule</Text>
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2.5">
              <View className="flex-row gap-1.5">
                {spaces.map((sp) => (
                  <Pressable
                    key={sp}
                    onPress={() => setNewRuleSpace(sp)}
                    className={`rounded-full px-2.5 py-1 ${
                      newRuleSpace === sp
                        ? 'bg-brand-indigo'
                        : 'border border-slate-200 bg-slate-50'
                    }`}
                  >
                    <Text
                      className={`text-[11px] ${
                        newRuleSpace === sp
                          ? 'font-sans-bold text-white'
                          : 'font-sans-semibold text-slate-600'
                      }`}
                    >
                      → {sp}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <View className="mt-3 gap-1.5">
              {nameRules.map((r) => (
                <View
                  key={r.id}
                  className="flex-row items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                >
                  <Text className="font-sans-semibold text-xs text-slate-700">
                    “{r.keyword}” → <Text className="text-brand-deep">{r.targetSpace}</Text>
                  </Text>
                  <Pressable onPress={() => deleteNameRule(r.id)}>
                    <Trash2 size={14} color="#e11d48" />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Local Device Files List with Custom Editing */}
      <View className="mt-4 gap-3">
        {localFiles.map((f) => {
          const isEditing = editingId === f.id
          const imgSrc = f.imageUri
            ? { uri: f.imageUri }
            : f.sampleImage === 'ramen'
              ? sampleRamen
              : f.sampleImage === 'sneakers'
                ? sampleSneakers
                : sampleKeyboard

          return (
            <View
              key={f.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs"
            >
              <View className="flex-row gap-3">
                <Image source={imgSrc} className="h-16 w-16 rounded-xl" resizeMode="cover" />
                <View className="flex-1">
                  {isEditing ? (
                    <View className="gap-2">
                      <TextInput
                        value={editName}
                        onChangeText={setEditName}
                        className="font-sans-semibold border-b border-brand-indigo pb-1 text-xs text-slate-900"
                      />
                      <TextInput
                        value={editSpace}
                        onChangeText={setEditSpace}
                        placeholder="Space name"
                        className="font-sans-medium border-b border-slate-200 pb-1 text-xs text-slate-700"
                      />
                      <Pressable
                        onPress={() => {
                          renameLocalFile(f.id, editName, editSpace || f.space)
                          setEditingId(null)
                        }}
                        className="self-start rounded-lg bg-emerald-600 px-3 py-1"
                      >
                        <Text className="font-sans-bold text-[11px] text-white">Save Edit</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <>
                      <Text
                        className="font-display-bold text-sm text-slate-950"
                        numberOfLines={1}
                      >
                        {f.fileName}
                      </Text>
                      <Text className="font-sans text-[11px] text-slate-500">
                        {f.folder} · {f.sizeKb} KB · {f.space}
                      </Text>
                      <Text className="font-sans-semibold mt-0.5 text-[10px] text-brand-indigo">
                        {f.ruleMatched}
                      </Text>
                    </>
                  )}
                </View>
              </View>

              {!isEditing && (
                <View className="mt-3 flex-row items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                  <Pressable
                    onPress={() => {
                      setEditingId(f.id)
                      setEditName(f.fileName)
                      setEditSpace(f.space)
                    }}
                    className="flex-row items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5"
                  >
                    <Pencil size={12} color="#475569" />
                    <Text className="font-sans-semibold text-[11px] text-slate-700">Edit</Text>
                  </Pressable>

                  {f.syncedToCloud ? (
                    <View className="flex-row items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5">
                      <Check size={12} color="#059669" />
                      <Text className="font-sans-bold text-[11px] text-emerald-700">Synced</Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => void syncLocalFileToCloud(f.id)}
                      className="flex-row items-center gap-1 rounded-lg bg-brand-indigo px-2.5 py-1.5"
                    >
                      <CloudUpload size={12} color="#ffffff" />
                      <Text className="font-sans-bold text-[11px] text-white">Sync to Cloud</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          )
        })}

        {localFiles.length === 0 && (
          <View className="items-center rounded-2xl border border-slate-200 bg-white p-8">
            <FolderSync size={24} color="#94a3b8" />
            <Text className="font-display-bold mt-2 text-sm text-slate-800">
              No local files imported yet
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  )
}
