import React, { useState } from 'react'
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native'
import {
  BellRing,
  CheckCircle2,
  Cloud,
  DoorOpen,
  Lock,
  Shield,
  Tags,
} from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import type { PlanId } from '../../types/vault'

interface ProfileSettingsTabProps {
  onRequestLogout: () => void
}

export function ProfileSettingsTab({ onRequestLogout }: ProfileSettingsTabProps) {
  const {
    user,
    isGuest,
    isOfflineMode,
    toggleOfflineMode,
    updatePlanLocal,
    updateProfileLocal,
  } = useMobileVault()

  const [displayName, setDisplayName] = useState(user.displayName)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [vaultLock, setVaultLock] = useState(Boolean(user.vaultLockEnabled))

  const quotaPct = Math.min(
    100,
    Math.round(((user.cloudUsedMb || 0) / Math.max(1, user.cloudQuotaMb || 250)) * 100),
  )

  async function handleSaveProfile() {
    await updateProfileLocal({ displayName: displayName.trim() || user.displayName })
    setSavedNotice('Vault profile saved.')
    setTimeout(() => setSavedNotice(null), 2500)
  }

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 118 }}>
      <Text className="font-display-bold text-xl text-slate-950">Vault Settings</Text>
      <Text className="font-sans mt-0.5 text-xs text-slate-500">
        Manage your profile, cloud sync, subscription plan, and device security.
      </Text>

      {savedNotice && (
        <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
          <CheckCircle2 size={15} color="#059669" />
          <Text className="font-sans-semibold text-xs text-emerald-800">{savedNotice}</Text>
        </View>
      )}

      {/* Profile Card */}
      <View className="mt-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-brand-indigo">
            <Text className="font-display-bold text-lg text-white">
              {(user.displayName || 'W').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <Text className="font-display-bold text-base text-slate-950">{user.displayName}</Text>
            <Text className="font-sans text-xs text-slate-500">
              {isGuest ? 'Offline Guest Vault' : user.email}
            </Text>
          </View>
        </View>

        <View className="mt-4">
          <Text className="font-sans-semibold text-xs text-slate-500">Display Name</Text>
          <View className="mt-1 flex-row items-center gap-2">
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              className="font-sans-medium flex-1 border-b border-slate-200 pb-1.5 text-sm text-slate-900"
            />
            <Pressable
              onPress={() => void handleSaveProfile()}
              className="rounded-xl bg-slate-900 px-3.5 py-2"
            >
              <Text className="font-sans-bold text-xs text-white">Save</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Cloud Sync & Storage */}
      <View className="mt-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <Cloud size={18} color="#2563eb" />
            <View>
              <Text className="font-display-bold text-sm text-slate-950">Cloud Sync</Text>
              <Text className="font-sans text-[11px] text-slate-500">
                {isOfflineMode ? 'Paused — saving locally only' : 'Active across devices'}
              </Text>
            </View>
          </View>
          <Switch
            value={!isOfflineMode}
            onValueChange={toggleOfflineMode}
            trackColor={{ false: '#cbd5e1', true: '#6366f1' }}
            thumbColor="#ffffff"
          />
        </View>

        <View className="mt-4">
          <View className="flex-row items-center justify-between">
            <Text className="font-sans-semibold text-xs text-slate-600">Cloud Storage</Text>
            <Text className="font-sans-bold text-xs text-slate-900">
              {(user.cloudUsedMb || 0).toFixed(1)} / {user.cloudQuotaMb || 250} MB
            </Text>
          </View>
          <View className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <View
              className="h-full rounded-full bg-brand-indigo"
              style={{ width: `${Math.max(4, quotaPct)}%` }}
            />
          </View>
        </View>
      </View>

      {/* Plan Switcher */}
      <View className="mt-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <View className="flex-row items-center gap-2">
          <Tags size={16} color="#1d4ed8" />
          <Text className="font-display-bold text-sm text-slate-950">Vault Plan</Text>
        </View>
        <View className="mt-3 flex-row gap-2">
          {(['free', 'plus', 'max'] as PlanId[]).map((pid) => {
            const active = user.planId === pid
            return (
              <Pressable
                key={pid}
                onPress={() => void updatePlanLocal(pid)}
                className={`flex-1 items-center rounded-xl border py-2.5 ${
                  active ? 'border-brand-indigo bg-brand-ice' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <Text
                  className={`text-xs uppercase ${
                    active ? 'font-sans-bold text-brand-deep' : 'font-sans-semibold text-slate-600'
                  }`}
                >
                  {pid}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      {/* Security & Resurfacing */}
      <View className="mt-4 gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <Lock size={17} color="#475569" />
            <View>
              <Text className="font-display-bold text-sm text-slate-950">Vault Lock</Text>
              <Text className="font-sans text-[11px] text-slate-500">
                Require unlock when reopening app
              </Text>
            </View>
          </View>
          <Switch
            value={vaultLock}
            onValueChange={(v) => {
              setVaultLock(v)
              void updateProfileLocal({ vaultLockEnabled: v })
            }}
            trackColor={{ false: '#cbd5e1', true: '#6366f1' }}
            thumbColor="#ffffff"
          />
        </View>

        <View className="h-px bg-slate-100" />

        <View className="flex-row items-center gap-2.5">
          <BellRing size={17} color="#475569" />
          <View className="flex-1">
            <Text className="font-display-bold text-sm text-slate-950">
              On-Device Reminders
            </Text>
            <Text className="font-sans text-[11px] text-slate-500">
              Resurfacing frequency: {user.resurfacingFrequency || 'Weekly'}
            </Text>
          </View>
          <Shield size={16} color="#10b981" />
        </View>
      </View>

      {/* Prominent Log Out Button */}
      <Pressable
        onPress={onRequestLogout}
        className="mt-5 flex-row items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-3.5 active:bg-rose-100"
      >
        <DoorOpen size={17} color="#e11d48" />
        <Text className="font-sans-bold text-sm text-rose-700">Log Out</Text>
      </Pressable>
    </ScrollView>
  )
}
