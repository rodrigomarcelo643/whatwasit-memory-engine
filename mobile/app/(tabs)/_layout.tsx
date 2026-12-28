import React, { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { Tabs, usePathname, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import {
  BellRing,
  CircleUserRound,
  Clapperboard,
  FolderSync,
  Plus,
  Search,
  X,
} from 'lucide-react-native'
import { useMobileVault } from '../../src/context/VaultContext'
import { useAuthSession } from '../../src/context/AuthSessionContext'
import { AllAppsLauncherModal } from '../../src/components/modals'
import { formatBadgeCount, type WorkspaceModuleId } from '../../src/types/vault'
import { mainLogo } from '../../src/assets'

export default function TabsLayout() {
  const router = useRouter()
  const pathname = usePathname()
  const { user, resurfacing } = useMobileVault()
  const { setCaptureOpen } = useAuthSession()
  const [launcherOpen, setLauncherOpen] = useState(false)

  const activeRemindersCount = resurfacing.filter((r) => r.status === 'active').length
  const isFeed = pathname.endsWith('/feed') || pathname === '/(tabs)'
  const isRecall = pathname.endsWith('/recall')
  const isLocal = pathname.endsWith('/local')
  const isProfile = pathname.endsWith('/profile')

  function openWorkspace(id: WorkspaceModuleId, space?: string) {
    router.push({
      pathname: '/workspace/[module]',
      params: space ? { module: id, space } : { module: id },
    })
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top', 'bottom']}>
      {/* Sticky Single-Line Mobile Header */}
      <View className="h-14 flex-row items-center justify-between gap-2.5 border-b border-slate-200/80 bg-white px-4">
        <Pressable
          onPress={() => router.replace('/(tabs)/feed')}
          className="h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white p-1"
        >
          <Image source={mainLogo} className="h-full w-full rounded-lg" resizeMode="contain" />
        </Pressable>

        <Pressable
          onPress={() => router.replace('/(tabs)/recall')}
          className="h-9 flex-1 flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3"
        >
          <Search size={15} color="#94a3b8" />
          <Text className="font-sans ml-2 text-xs text-slate-400" numberOfLines={1}>
            Recall anything...
          </Text>
        </Pressable>

        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => openWorkspace('resurfacing')}
            className="relative h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white"
          >
            <BellRing size={16} color="#475569" />
            {activeRemindersCount > 0 && (
              <View className="absolute -top-1 -right-1 h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-indigo px-1">
                <Text className="font-sans-bold text-[9px] text-white">
                  {formatBadgeCount(activeRemindersCount)}
                </Text>
              </View>
            )}
          </Pressable>

          <Pressable
            onPress={() => router.replace('/(tabs)/profile')}
            className="h-9 w-9 items-center justify-center rounded-xl bg-brand-indigo"
          >
            <Text className="font-display-bold text-xs text-white">
              {(user.displayName || 'W').charAt(0).toUpperCase()}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Expo Router Tabs */}
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' },
        }}
      >
        <Tabs.Screen name="feed" />
        <Tabs.Screen name="recall" />
        <Tabs.Screen name="local" />
        <Tabs.Screen name="profile" />
      </Tabs>

      {/* Custom Curved 5-Slot Bottom Navigation Bar */}
      <View className="absolute right-0 bottom-0 left-0 flex-row items-center justify-around border-t border-slate-200/90 bg-white px-2 pt-2 pb-3">
        <Pressable onPress={() => router.replace('/(tabs)/feed')} className="items-center px-3 py-1">
          <Clapperboard size={20} color={isFeed ? '#1d4ed8' : '#64748b'} />
          <Text
            className={`mt-1 text-[10px] ${
              isFeed ? 'font-sans-bold text-brand-deep' : 'font-sans-medium text-slate-500'
            }`}
          >
            Feed
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/(tabs)/recall')}
          className="items-center px-3 py-1"
        >
          <Search size={20} color={isRecall ? '#1d4ed8' : '#64748b'} />
          <Text
            className={`mt-1 text-[10px] ${
              isRecall ? 'font-sans-bold text-brand-deep' : 'font-sans-medium text-slate-500'
            }`}
          >
            Recall
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setLauncherOpen((prev) => !prev)}
          className="-mt-7 overflow-hidden rounded-full border-4 border-white shadow-lg"
        >
          <LinearGradient
            colors={['#1d4ed8', '#2563eb', '#a855f7']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 54, height: 54, alignItems: 'center', justifyContent: 'center' }}
          >
            {launcherOpen ? <X size={24} color="#ffffff" /> : <Plus size={24} color="#ffffff" />}
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/(tabs)/local')}
          className="items-center px-3 py-1"
        >
          <FolderSync size={20} color={isLocal ? '#1d4ed8' : '#64748b'} />
          <Text
            className={`mt-1 text-[10px] ${
              isLocal ? 'font-sans-bold text-brand-deep' : 'font-sans-medium text-slate-500'
            }`}
          >
            Local
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace('/(tabs)/profile')}
          className="items-center px-3 py-1"
        >
          <CircleUserRound size={20} color={isProfile ? '#1d4ed8' : '#64748b'} />
          <Text
            className={`mt-1 text-[10px] ${
              isProfile ? 'font-sans-bold text-brand-deep' : 'font-sans-medium text-slate-500'
            }`}
          >
            Profile
          </Text>
        </Pressable>
      </View>

      <AllAppsLauncherModal
        visible={launcherOpen}
        onClose={() => setLauncherOpen(false)}
        onOpenCapture={() => setCaptureOpen(true)}
        onOpenModule={openWorkspace}
      />
    </SafeAreaView>
  )
}
