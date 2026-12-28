import React from 'react'
import { useRouter } from 'expo-router'
import { SignUpScreen } from '../../src/screens/SignUpScreen'
import { useAuthSession } from '../../src/context/AuthSessionContext'

export default function SignUpRoute() {
  const router = useRouter()
  const { completeAuth } = useAuthSession()

  return (
    <SignUpScreen
      onBackToLogin={() => router.back()}
      onSignUpSuccess={(user) => {
        completeAuth(user, false)
        router.replace('/(tabs)/feed')
      }}
    />
  )
}
