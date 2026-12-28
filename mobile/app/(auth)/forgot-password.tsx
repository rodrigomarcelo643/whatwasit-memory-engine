import React from 'react'
import { useRouter } from 'expo-router'
import { ForgotPasswordScreen } from '../../src/screens/ForgotPasswordScreen'

export default function ForgotPasswordRoute() {
  const router = useRouter()
  return <ForgotPasswordScreen onBackToLogin={() => router.back()} />
}
