import React, { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AlertCircle, Lock, Mail } from 'lucide-react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { BaseButton, BaseInput } from '../components/ui'
import {
  mobileApi,
  MobileApiError,
  setAuthToken,
  setGuestMode,
  setSavedDisplayName,
} from '../services/api'
import type { MobileUser } from '../types/vault'
import { mainLogo } from '../assets'

interface LoginScreenProps {
  onLoginSuccess: (user: MobileUser, isGuest?: boolean) => void
  onOpenSignUp: () => void
  onOpenForgotPassword: () => void
}

export function LoginScreen({
  onLoginSuccess,
  onOpenSignUp,
  onOpenForgotPassword,
}: LoginScreenProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSignIn() {
    setErrorMessage(null)
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both your email address and password.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await mobileApi.login(trimmedEmail, password)
      const displayName = res.user.displayName || trimmedEmail.split('@')[0] || 'Member'
      await setGuestMode(false)
      await setAuthToken(res.token)
      await setSavedDisplayName(displayName)
      onLoginSuccess(res.user, false)
    } catch (err) {
      setErrorMessage(
        err instanceof MobileApiError
          ? err.message
          : 'Unable to sign in right now. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleContinueAsGuest() {
    setErrorMessage(null)
    await setAuthToken(null)
    await setGuestMode(true)
    await setSavedDisplayName('Guest')
    onLoginSuccess(
      {
        id: 0,
        displayName: 'Guest',
        email: 'Offline Device Vault',
        planId: 'free',
        cloudQuotaMb: 250,
        cloudUsedMb: 0,
        isSyncEnabled: false,
        primaryDevice: Platform.OS === 'ios' ? 'iOS' : 'Android',
      },
      true,
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          keyboardShouldPersistTaps="handled"
          className="px-6 py-8"
        >
          <Animated.View entering={FadeInDown.duration(480)} className="mb-7 items-center">
            <View className="h-16 w-16 items-center justify-center rounded-2xl border border-indigo-100 bg-white p-2 shadow-sm">
              <Image source={mainLogo} className="h-full w-full rounded-xl" resizeMode="contain" />
            </View>
            <View className="mt-3 flex-row items-baseline">
              <Text className="font-display-bold text-2xl tracking-tight text-slate-950">
                WhatWas
              </Text>
              <Text className="font-display-bold text-2xl tracking-tight text-brand-indigo">
                IT?
              </Text>
            </View>
            <Text className="font-sans-medium mt-1 text-xs text-slate-500">
              Unsa Gani To? · Personal Memory Vault
            </Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(100).duration(500)}
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
          >
            <Text className="font-display-bold text-2xl tracking-tight text-slate-950">
              Sign in
            </Text>
            <Text className="font-sans mt-1 text-sm text-slate-500">
              to open your personal memory vault
            </Text>

            {errorMessage && (
              <View className="mt-4 flex-row items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3">
                <AlertCircle size={16} color="#e11d48" style={{ marginTop: 1 }} />
                <Text className="font-sans-medium flex-1 text-xs leading-4 text-rose-700">
                  {errorMessage}
                </Text>
              </View>
            )}

            <BaseInput
              value={email}
              onChangeText={setEmail}
              label="Email Address"
              required
              placeholder="you@example.com"
              keyboardType="email-address"
              editable={!isSubmitting}
              icon={<Mail size={16} color="#94a3b8" />}
              className="mt-6"
            />

            <BaseInput
              value={password}
              onChangeText={setPassword}
              label="Password"
              required
              placeholder="Enter your password"
              secureTextEntry
              editable={!isSubmitting}
              icon={<Lock size={16} color="#94a3b8" />}
              onSubmitEditing={() => void handleSignIn()}
              className="mt-5"
            />

            <View className="mt-3 items-end">
              <Pressable onPress={onOpenForgotPassword} hitSlop={8}>
                <Text className="font-sans-semibold text-xs text-brand-deep">
                  Forgot password?
                </Text>
              </Pressable>
            </View>

            <BaseButton
              label={isSubmitting ? 'Signing in...' : 'Sign in'}
              loading={isSubmitting}
              size="lg"
              onPress={() => void handleSignIn()}
              className="mt-5"
            />

            <View className="my-5 flex-row items-center gap-3">
              <View className="h-px flex-1 bg-slate-200" />
              <Text className="font-sans-medium text-xs text-slate-400">or</Text>
              <View className="h-px flex-1 bg-slate-200" />
            </View>

            <BaseButton
              label="Continue as Guest (Offline Vault)"
              variant="secondary"
              disabled={isSubmitting}
              onPress={() => void handleContinueAsGuest()}
            />

            <View className="mt-5 flex-row items-center justify-center gap-1.5">
              <Text className="font-sans text-xs text-slate-500">New to WhatWasIT?</Text>
              <Pressable onPress={onOpenSignUp} hitSlop={8}>
                <Text className="font-sans-bold text-xs text-brand-deep">Create an account</Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
