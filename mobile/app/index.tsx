import React, { useCallback } from 'react'
import { useRouter } from 'expo-router'
import { BrandSplashScreen } from '../src/components/BrandSplashScreen'
import { useAuthSession } from '../src/context/AuthSessionContext'

export default function SplashEntryRoute() {
  const router = useRouter()
  const { hasExistingSession, triggerVaultOpening } = useAuthSession()

  const handleSplashFinish = useCallback(() => {
    if (hasExistingSession) {
      triggerVaultOpening()
      router.replace('/(tabs)/feed')
    } else {
      router.replace('/(auth)/login')
    }
  }, [hasExistingSession, router, triggerVaultOpening])

  return <BrandSplashScreen onFinish={handleSplashFinish} />
}
