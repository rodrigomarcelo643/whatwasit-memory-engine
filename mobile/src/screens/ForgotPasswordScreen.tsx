import React, { useState } from 'react'
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react-native'
import { BaseButton, BaseInput } from '../components/ui'
import { mobileApi, MobileApiError } from '../services/api'
import { mainLogo } from '../assets'

interface ForgotPasswordScreenProps {
  onBackToLogin: () => void
}

export function ForgotPasswordScreen({ onBackToLogin }: ForgotPasswordScreenProps) {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  async function handleRequestOtp() {
    setErrorMessage(null)
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.')
      return
    }
    setIsSubmitting(true)
    try {
      const res = await mobileApi.forgotPassword(cleanEmail)
      setInfoMessage(res.message || 'A 6-digit reset code has been sent to your email.')
      setStep('reset')
    } catch (err) {
      setErrorMessage(
        err instanceof MobileApiError ? err.message : 'Unable to send reset code right now.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResetPassword() {
    setErrorMessage(null)
    if (otp.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit code sent to your email.')
      return
    }
    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters.')
      return
    }
    setIsSubmitting(true)
    try {
      await mobileApi.resetPassword(email.trim().toLowerCase(), otp.trim(), newPassword)
      setStep('done')
    } catch (err) {
      setErrorMessage(
        err instanceof MobileApiError ? err.message : 'Could not reset password. Check your code.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <View className="h-14 flex-row items-center justify-between border-b border-slate-200/80 bg-white px-4">
          <Pressable
            onPress={onBackToLogin}
            className="h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white"
          >
            <ArrowLeft size={17} color="#334155" />
          </Pressable>
          <View className="flex-row items-center gap-2">
            <Image source={mainLogo} className="h-7 w-7 rounded-lg" resizeMode="contain" />
            <Text className="font-display-bold text-base text-slate-950">Reset Password</Text>
          </View>
          <View className="w-9" />
        </View>

        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
          keyboardShouldPersistTaps="handled"
          className="px-6 py-8"
        >
          <View className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            {errorMessage && (
              <View className="mb-4 flex-row items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <AlertCircle size={15} color="#e11d48" />
                <Text className="font-sans-semibold flex-1 text-xs text-rose-700">
                  {errorMessage}
                </Text>
              </View>
            )}

            {infoMessage && step === 'reset' && (
              <View className="mb-4 flex-row items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                <CheckCircle2 size={15} color="#059669" />
                <Text className="font-sans-semibold flex-1 text-xs text-emerald-800">
                  {infoMessage}
                </Text>
              </View>
            )}

            {step === 'request' && (
              <View>
                <Text className="font-display-bold text-2xl text-slate-950">Forgot password?</Text>
                <Text className="font-sans mt-1.5 text-sm text-slate-500">
                  Enter your account email and we will send a 6-digit recovery code.
                </Text>

                <BaseInput
                  value={email}
                  onChangeText={setEmail}
                  label="Email Address"
                  required
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  icon={<Mail size={16} color="#94a3b8" />}
                  className="mt-6"
                />

                <BaseButton
                  label="Send Reset Code"
                  loading={isSubmitting}
                  size="lg"
                  onPress={() => void handleRequestOtp()}
                  className="mt-7"
                />
              </View>
            )}

            {step === 'reset' && (
              <View>
                <Text className="font-display-bold text-2xl text-slate-950">Set new password</Text>
                <Text className="font-sans mt-1 text-xs text-slate-500">
                  Enter the 6-digit code sent to {email.trim()} and choose a new password.
                </Text>

                <BaseInput
                  value={otp}
                  onChangeText={setOtp}
                  label="6-Digit Code"
                  required
                  placeholder="000000"
                  digitsOnly
                  maxLength={6}
                  icon={<KeyRound size={16} color="#94a3b8" />}
                  inputClassName="font-display-bold text-lg tracking-[6px]"
                  className="mt-5"
                />

                <BaseInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  label="New Password"
                  required
                  placeholder="Minimum 8 characters"
                  secureTextEntry
                  icon={<Lock size={16} color="#94a3b8" />}
                  className="mt-5"
                />

                <BaseButton
                  label="Update Password"
                  loading={isSubmitting}
                  size="lg"
                  onPress={() => void handleResetPassword()}
                  className="mt-6"
                />
              </View>
            )}

            {step === 'done' && (
              <View className="items-center py-4">
                <View className="h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                  <CheckCircle2 size={28} color="#059669" />
                </View>
                <Text className="font-display-bold mt-4 text-xl text-slate-950">
                  Password Updated
                </Text>
                <Text className="font-sans mt-1.5 text-center text-xs text-slate-500">
                  You can now sign in to your WhatWasIT? vault with your new password.
                </Text>
                <BaseButton
                  label="Return to Sign In"
                  size="lg"
                  onPress={onBackToLogin}
                  className="mt-6 w-full"
                />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
