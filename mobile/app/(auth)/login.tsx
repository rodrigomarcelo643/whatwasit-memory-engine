import React from 'react'
import { useRouter } from 'expo-router'
import { LoginScreen } from '../../src/screens/LoginScreen'
import { useAuthSession } from '../../src/context/AuthSessionContext'

export default function LoginRoute() {
  const router = useRouter()
  const { completeAuth } = useAuthSession()

  return (
    <LoginScreen
      onLoginSuccess={(user, isGuest = false) => {
        completeAuth(user, isGuest)
        router.replace('/(tabs)/feed')
      }}
      onOpenSignUp={() => router.push('/(auth)/signup')}
      onOpenForgotPassword={() => router.push('/(auth)/forgot-password')}
    />
  )
}
