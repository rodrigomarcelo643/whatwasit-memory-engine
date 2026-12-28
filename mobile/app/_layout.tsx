import '../global.css'
import React, { useEffect } from 'react'
import { Stack, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import {
  useFonts as useOutfitFonts,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
} from '@expo-google-fonts/outfit'
import {
  useFonts as useJakartaFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans'
import { AuthSessionProvider, useAuthSession } from '../src/context/AuthSessionContext'
import { VaultProvider } from '../src/context/VaultContext'
import { VaultOpeningLoader } from '../src/components/VaultOpeningLoader'
import {
  EditMemoryModal,
  LogoutConfirmModal,
  QuickCaptureModal,
  ShareMemoryModal,
} from '../src/components/modals'

void SplashScreen.preventAutoHideAsync()

function RootShell() {
  const router = useRouter()
  const {
    user,
    isGuest,
    isVaultOpening,
    vaultGreeting,
    finishVaultOpening,
    captureOpen,
    setCaptureOpen,
    editingMemory,
    setEditingMemory,
    sharingMemory,
    setSharingMemory,
    logoutModalOpen,
    setLogoutModalOpen,
    signOut,
  } = useAuthSession()

  return (
    <VaultProvider key={`${user.id}-${isGuest ? 'g' : 'u'}`} initialUser={user} isGuest={isGuest}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="workspace/[module]" options={{ animation: 'slide_from_right' }} />
      </Stack>

      {isVaultOpening && (
        <VaultOpeningLoader greeting={vaultGreeting} onDone={finishVaultOpening} />
      )}

      <QuickCaptureModal visible={captureOpen} onClose={() => setCaptureOpen(false)} />
      <EditMemoryModal memory={editingMemory} onClose={() => setEditingMemory(null)} />
      <ShareMemoryModal memory={sharingMemory} onClose={() => setSharingMemory(null)} />
      <LogoutConfirmModal
        visible={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={async () => {
          await signOut()
          router.replace('/(auth)/login')
        }}
      />
    </VaultProvider>
  )
}

export default function RootLayout() {
  const [outfitLoaded] = useOutfitFonts({
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
  })
  const [jakartaLoaded] = useJakartaFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  })

  const fontsReady = outfitLoaded && jakartaLoaded

  useEffect(() => {
    if (fontsReady) {
      void SplashScreen.hideAsync()
    }
  }, [fontsReady])

  if (!fontsReady) {
    return null
  }

  return (
    <SafeAreaProvider>
      <AuthSessionProvider>
        <RootShell />
      </AuthSessionProvider>
    </SafeAreaProvider>
  )
}
