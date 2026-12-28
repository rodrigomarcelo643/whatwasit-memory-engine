import React from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { WorkspaceModuleScreen } from '../../src/screens/WorkspaceModuleScreen'
import { useAuthSession } from '../../src/context/AuthSessionContext'
import type { WorkspaceModuleId } from '../../src/types/vault'

const VALID_MODULES: WorkspaceModuleId[] = [
  'library',
  'board',
  'book',
  'collections',
  'connections',
  'resurfacing',
  'device-files',
  'ai',
]

export default function WorkspaceModuleRoute() {
  const router = useRouter()
  const { setEditingMemory } = useAuthSession()
  const params = useLocalSearchParams<{ module?: string; space?: string }>()

  const rawModule = typeof params.module === 'string' ? params.module : 'library'
  const moduleId: WorkspaceModuleId = VALID_MODULES.includes(rawModule as WorkspaceModuleId)
    ? (rawModule as WorkspaceModuleId)
    : 'library'

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <WorkspaceModuleScreen
        moduleId={moduleId}
        initialSpace={typeof params.space === 'string' ? params.space : undefined}
        onBack={() => router.back()}
        onEditMemory={(m) => setEditingMemory(m)}
      />
    </SafeAreaView>
  )
}
