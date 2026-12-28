import React, { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { CheckCircle2, Search, Send } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { mobileApi, MobileApiError } from '../../services/api'
import type { ShareUserProfile, VaultMemory } from '../../types/vault'
import { BaseButton, BaseInput, BaseModal } from '../ui'

interface ShareMemoryModalProps {
  memory: VaultMemory | null
  onClose: () => void
}

export function ShareMemoryModal({ memory, onClose }: ShareMemoryModalProps) {
  const { isGuest, syncMemoryToCloud, refreshFromCloud } = useMobileVault()
  const [query, setQuery] = useState('')
  const [note, setNote] = useState('')
  const [results, setResults] = useState<ShareUserProfile[]>([])
  const [searching, setSearching] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  if (!memory) return null

  async function handleSearch(text: string) {
    setQuery(text)
    setStatusMsg(null)
    if (text.trim().length < 2 || isGuest) {
      setResults([])
      return
    }
    setSearching(true)
    try {
      const res = await mobileApi.searchShareUsers(text.trim())
      setResults(res.users)
    } catch {
      setResults([])
    } finally {
      setSearching(false)
    }
  }

  async function handleShareToUser(u: ShareUserProfile) {
    if (!memory) return
    try {
      await mobileApi.shareMemoryWithUser(memory.id, u.id, note.trim() || undefined)
      setStatusMsg(`Shared privately with ${u.displayName}.`)
      await refreshFromCloud()
    } catch (err) {
      setStatusMsg(err instanceof MobileApiError ? err.message : 'Unable to share right now.')
    }
  }

  return (
    <BaseModal visible={Boolean(memory)} title="Private Cloud Share" onClose={onClose}>
      <Text className="font-sans text-xs text-slate-500">
        Share <Text className="font-sans-bold text-slate-800">{memory.title}</Text> directly with a
        specific verified member.
      </Text>

      {!memory.isSynced ? (
        <View className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <Text className="font-sans-bold text-xs text-amber-900">
            This memory is currently Local Only
          </Text>
          <Text className="font-sans mt-1 text-xs text-amber-800">
            Sync it to Cloud first so you can share it privately.
          </Text>
          <BaseButton
            label="Sync to Cloud Now"
            size="sm"
            onPress={() => void syncMemoryToCloud(memory.id)}
            className="mt-3"
          />
        </View>
      ) : (
        <View className="mt-4 gap-3">
          <BaseInput
            value={query}
            onChangeText={(t) => void handleSearch(t)}
            placeholder="Search member by name or email..."
            icon={<Search size={15} color="#94a3b8" />}
            clearable
          />

          <BaseInput
            value={note}
            onChangeText={setNote}
            placeholder="Optional note for recipient..."
            autoCapitalize="sentences"
          />

          {statusMsg && (
            <View className="flex-row items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2">
              <CheckCircle2 size={14} color="#059669" />
              <Text className="font-sans-semibold text-xs text-emerald-800">{statusMsg}</Text>
            </View>
          )}

          {searching && <ActivityIndicator size="small" color="#6366f1" />}

          <View className="gap-2">
            {results.map((u) => (
              <View
                key={u.id}
                className="flex-row items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5"
              >
                <View className="flex-1 pr-2">
                  <Text className="font-sans-bold text-xs text-slate-900">{u.displayName}</Text>
                  <Text className="font-sans text-[11px] text-slate-500">{u.email}</Text>
                </View>
                <Pressable
                  onPress={() => void handleShareToUser(u)}
                  className="flex-row items-center gap-1 rounded-lg bg-brand-indigo px-3 py-1.5"
                >
                  <Send size={12} color="#ffffff" />
                  <Text className="font-sans-bold text-xs text-white">Share</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}
    </BaseModal>
  )
}
