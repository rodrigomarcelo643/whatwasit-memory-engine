import React from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import { ArrowLeft } from 'lucide-react-native'
import { VaultAiView } from './workspace/VaultAiView'
import { LibraryBoardView } from './workspace/LibraryBoardView'
import { MemoryBookView } from './workspace/MemoryBookView'
import { CollectionsView } from './workspace/CollectionsView'
import { ConnectionsView } from './workspace/ConnectionsView'
import { ResurfacingView } from './workspace/ResurfacingView'
import { DeviceFilesView } from './workspace/DeviceFilesView'
import type { VaultMemory, WorkspaceModuleId } from '../types/vault'

interface WorkspaceModuleScreenProps {
  moduleId: WorkspaceModuleId
  initialSpace?: string
  onBack: () => void
  onEditMemory: (memory: VaultMemory) => void
}

const MODULE_TITLES: Record<WorkspaceModuleId, string> = {
  library: 'Memory Library',
  board: 'Vault Board',
  book: 'Memory Book',
  collections: 'Collections',
  connections: 'Connections',
  resurfacing: 'Resurfacing',
  'device-files': Platform.OS === 'ios' ? 'iOS Device Files' : 'Android Device Files',
  ai: 'Vault AI Assistant',
}

export function WorkspaceModuleScreen({
  moduleId,
  initialSpace,
  onBack,
  onEditMemory,
}: WorkspaceModuleScreenProps) {
  return (
    <View className="flex-1 bg-slate-50">
      <View className="h-14 flex-row items-center justify-between border-b border-slate-200/80 bg-white px-4">
        <Pressable
          onPress={onBack}
          className="h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white"
        >
          <ArrowLeft size={17} color="#334155" />
        </Pressable>
        <Text className="font-display-bold text-base text-slate-950">
          {MODULE_TITLES[moduleId]}
        </Text>
        <View className="w-9" />
      </View>

      {moduleId === 'ai' && <VaultAiView />}
      {(moduleId === 'library' || moduleId === 'board') && (
        <LibraryBoardView mode={moduleId} initialSpace={initialSpace} onEditMemory={onEditMemory} />
      )}
      {moduleId === 'book' && <MemoryBookView />}
      {moduleId === 'collections' && <CollectionsView />}
      {moduleId === 'connections' && <ConnectionsView />}
      {moduleId === 'resurfacing' && <ResurfacingView />}
      {moduleId === 'device-files' && <DeviceFilesView />}
    </View>
  )
}
