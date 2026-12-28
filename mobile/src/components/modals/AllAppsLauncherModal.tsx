import React, { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import {
  BellRing,
  BookOpen,
  Bot,
  Cloud,
  FolderKanban,
  HardDrive,
  LayoutGrid,
  Network,
  Plus,
  Scan,
  Vault,
  WifiOff,
} from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { formatBadgeCount, type WorkspaceModuleId } from '../../types/vault'
import { BaseButton, BaseInput, BaseModal } from '../ui'

interface AllAppsLauncherModalProps {
  visible: boolean
  onClose: () => void
  onOpenCapture: () => void
  onOpenModule: (id: WorkspaceModuleId, space?: string) => void
}

export function AllAppsLauncherModal({
  visible,
  onClose,
  onOpenCapture,
  onOpenModule,
}: AllAppsLauncherModalProps) {
  const { spaces, isOfflineMode, toggleOfflineMode, resurfacing, addSpace } = useMobileVault()
  const [newSpace, setNewSpace] = useState('')
  const activeResurfacingCount = resurfacing.filter((r) => r.status === 'active').length

  const tiles: Array<{
    id: WorkspaceModuleId
    label: string
    sub: string
    icon: typeof LayoutGrid
    badge?: number
  }> = [
    { id: 'library', label: 'Library', sub: 'Grid view', icon: LayoutGrid },
    { id: 'board', label: 'Vault Board', sub: 'Pinboard', icon: Vault },
    { id: 'book', label: 'Memory Book', sub: 'Pages', icon: BookOpen },
    { id: 'collections', label: 'Collections', sub: 'Sets', icon: FolderKanban },
    { id: 'connections', label: 'Connections', sub: 'Linked', icon: Network },
    { id: 'device-files', label: 'Device Files', sub: 'Folders', icon: HardDrive },
    {
      id: 'resurfacing',
      label: 'Resurfacing',
      sub: 'Nudges',
      icon: BellRing,
      badge: activeResurfacingCount,
    },
  ]

  return (
    <BaseModal visible={visible} title="WhatWasIT? Apps" onClose={onClose}>
      <View className="flex-row gap-2.5">
        <BaseButton
          label="Quick Capture"
          icon={<Scan size={15} color="#ffffff" />}
          onPress={() => {
            onClose()
            onOpenCapture()
          }}
          className="flex-1"
        />
        <BaseButton
          label="Vault AI"
          variant="secondary"
          icon={<Bot size={15} color="#1d4ed8" />}
          onPress={() => {
            onClose()
            onOpenModule('ai')
          }}
          className="flex-1"
        />
      </View>

      <Pressable
        onPress={toggleOfflineMode}
        className="mt-3 flex-row items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
      >
        <View className="flex-row items-center gap-2">
          {isOfflineMode ? (
            <WifiOff size={15} color="#d97706" />
          ) : (
            <Cloud size={15} color="#059669" />
          )}
          <Text className="font-sans-bold text-xs text-slate-800">
            {isOfflineMode ? 'Local Only Mode' : 'Cloud Sync Active'}
          </Text>
        </View>
        <Text className="font-sans-semibold text-[11px] text-brand-deep">Tap to toggle</Text>
      </Pressable>

      <View className="mt-4 flex-row flex-wrap justify-between gap-y-2.5">
        {tiles.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => {
              onClose()
              onOpenModule(t.id)
            }}
            style={{ width: '31.5%' }}
            className="relative items-center rounded-2xl border border-slate-200/80 bg-slate-50/70 px-2 py-3"
          >
            {!!t.badge && t.badge > 0 && (
              <View className="absolute top-1.5 right-1.5 rounded-full bg-brand-indigo px-1.5 py-0.5">
                <Text className="font-sans-bold text-[9px] text-white">
                  {formatBadgeCount(t.badge)}
                </Text>
              </View>
            )}
            <t.icon size={19} color="#1d4ed8" />
            <Text className="font-sans-bold mt-1.5 text-[11px] text-slate-900" numberOfLines={1}>
              {t.label}
            </Text>
            <Text className="font-sans text-[10px] text-slate-400">{t.sub}</Text>
          </Pressable>
        ))}
      </View>

      <View className="mt-4 border-t border-slate-100 pt-3">
        <View className="flex-row items-end gap-2">
          <BaseInput
            value={newSpace}
            onChangeText={setNewSpace}
            placeholder="Add new space..."
            autoCapitalize="words"
            className="flex-1"
          />
          <BaseButton
            label="Space"
            variant="dark"
            size="sm"
            icon={<Plus size={12} color="#ffffff" />}
            onPress={() => {
              if (!newSpace.trim()) return
              void addSpace(newSpace)
              setNewSpace('')
            }}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2.5">
          <View className="flex-row gap-1.5">
            {spaces.map((sp) => (
              <Pressable
                key={sp}
                onPress={() => {
                  onClose()
                  onOpenModule('library', sp)
                }}
                className="rounded-full border border-slate-200 bg-white px-3 py-1"
              >
                <Text className="font-sans-semibold text-[11px] text-slate-700">#{sp}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
    </BaseModal>
  )
}
