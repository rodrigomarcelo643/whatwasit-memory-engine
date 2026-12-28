import React, { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Plus,
  Smartphone,
  User,
} from 'lucide-react-native'
import {
  mobileApi,
  MobileApiError,
  setAuthToken,
  setGuestMode,
  setSavedDisplayName,
} from '../services/api'
import type { MobileUser, PlanId } from '../types/vault'
import { mainLogo } from '../assets'

interface SignUpScreenProps {
  onBackToLogin: () => void
  onSignUpSuccess: (user: MobileUser) => void
}

const DEFAULT_PICKS = ['Galleries', 'Food', 'Shopping', 'Study', 'Receipts', 'Ideas', 'Travel']

const PLANS: Array<{
  id: PlanId
  name: string
  price: string
  quota: string
  summary: string
}> = [
  {
    id: 'free',
    name: 'Free Vault',
    price: '₱0 / mo',
    quota: '250 MB Cloud Sync · Unlimited Local',
    summary: 'Unlimited offline captures on this device with starter cloud backup.',
  },
  {
    id: 'plus',
    name: 'Vault Plus',
    price: '₱129 / mo',
    quota: '5 GB Cloud Sync · Unlimited Devices',
    summary: 'Cloud Smart AI assistant + cross-device sync and private sharing.',
  },
  {
    id: 'max',
    name: 'Vault Max',
    price: '₱299 / mo',
    quota: '20 GB Cloud Sync · Power Users',
    summary: 'Heavy photo libraries, study archives, and maximum cloud headroom.',
  },
]

export function SignUpScreen({ onBackToLogin, onSignUpSuccess }: SignUpScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [displayName, setDisplayName] = useState('')
  const [primaryDevice, setPrimaryDevice] = useState<'Android' | 'iOS'>(
    Platform.OS === 'ios' ? 'iOS' : 'Android',
  )
  const [resurfacingFrequency, setResurfacingFrequency] = useState<'daily' | 'weekly' | 'off'>(
    'weekly',
  )

  const [bestPicks, setBestPicks] = useState<string[]>(['Galleries', 'Food', 'Receipts'])
  const [customCategory, setCustomCategory] = useState('')
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('free')

  const [awaitingVerification, setAwaitingVerification] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resending, setResending] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const hasMinLen = password.length >= 8
  const hasUpper = /[A-Z]/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasSpecial = /[^A-Za-z0-9]/.test(password)

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearTimeout(timer)
  }, [resendCooldown])

  function handleNextStep() {
    setErrorMessage(null)
    if (step === 1) {
      const cleanEmail = email.trim().toLowerCase()
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setErrorMessage('Please enter a valid email address.')
        return
      }
      if (!hasMinLen || !hasUpper || !hasLower || !hasSpecial) {
        setErrorMessage('Please satisfy all 4 password requirements.')
        return
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.')
        return
      }
      if (!displayName.trim()) {
        const prefix = cleanEmail.split('@')[0] || 'Member'
        setDisplayName(prefix.charAt(0).toUpperCase() + prefix.slice(1))
      }
      setStep(2)
      return
    }
    if (step === 2) {
      if (!displayName.trim()) {
        setErrorMessage('Please enter your display name.')
        return
      }
      setStep(3)
      return
    }
    if (step === 3) {
      setStep(4)
    }
  }

  function togglePick(item: string) {
    setBestPicks((prev) =>
      prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item],
    )
  }

  function handleAddCustomPick() {
    const clean = customCategory.trim()
    if (!clean) return
    if (!bestPicks.includes(clean)) {
      setBestPicks((prev) => [...prev, clean])
    }
    setCustomCategory('')
  }

  async function handleFinishSignUp() {
    setErrorMessage(null)
    setInfoMessage(null)
    setIsSubmitting(true)
    try {
      const res = await mobileApi.register({
        displayName: displayName.trim(),
        email: email.trim().toLowerCase(),
        password,
        primaryDevice,
        resurfacingFrequency,
        bestPicks,
      })

      if (res.requiresVerification) {
        setAwaitingVerification(true)
        setResendCooldown(60)
        setInfoMessage('We sent a 6-digit verification code to your email.')
      } else if (res.token && res.user) {
        await setGuestMode(false)
        await setAuthToken(res.token)
        await setSavedDisplayName(res.user.displayName)
        if (selectedPlan !== 'free') {
          try {
            await mobileApi.updatePlan(selectedPlan)
          } catch {
            // Keep default if offline
          }
        }
        onSignUpSuccess({ ...res.user, planId: selectedPlan })
      }
    } catch (err) {
      setErrorMessage(
        err instanceof MobileApiError ? err.message : 'Unable to complete registration.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleVerifyOtp() {
    setErrorMessage(null)
    if (otpCode.trim().length !== 6) {
      setErrorMessage('Please enter the 6-digit verification code.')
      return
    }
    setIsSubmitting(true)
    try {
      const res = await mobileApi.verifyEmail(email.trim().toLowerCase(), otpCode.trim())
      await setGuestMode(false)
      await setAuthToken(res.token)
      await setSavedDisplayName(res.user.displayName)
      if (selectedPlan !== 'free') {
        try {
          await mobileApi.updatePlan(selectedPlan)
        } catch {
          // Ignore plan upgrade error
        }
      }
      onSignUpSuccess({ ...res.user, planId: selectedPlan })
    } catch (err) {
      setErrorMessage(
        err instanceof MobileApiError ? err.message : 'Invalid or expired verification code.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResendCode() {
    if (resendCooldown > 0 || resending) return
    setResending(true)
    setErrorMessage(null)
    try {
      await mobileApi.resendVerification(email.trim().toLowerCase())
      setResendCooldown(60)
      setInfoMessage('A fresh 6-digit verification code has been sent.')
    } catch (err) {
      setErrorMessage(err instanceof MobileApiError ? err.message : 'Could not resend code.')
    } finally {
      setResending(false)
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {/* Top Bar */}
        <View className="h-14 flex-row items-center justify-between border-b border-slate-200/80 bg-white px-4">
          <Pressable
            onPress={() => {
              if (awaitingVerification) {
                setAwaitingVerification(false)
              } else if (step > 1) {
                setStep((s) => (s - 1) as 1 | 2 | 3 | 4)
              } else {
                onBackToLogin()
              }
            }}
            className="h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white"
          >
            <ArrowLeft size={17} color="#334155" />
          </Pressable>

          <View className="flex-row items-center gap-2">
            <Image
              source={mainLogo}
              className="h-7 w-7 rounded-lg"
              resizeMode="contain"
            />
            <Text className="font-display-bold text-base text-slate-950">
              WhatWas<Text className="text-brand-indigo">IT?</Text>
            </Text>
          </View>

          <Pressable onPress={onBackToLogin}>
            <Text className="font-sans-bold text-xs text-brand-deep">Sign In</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          className="px-5 pt-6"
        >
          {/* Verification Screen */}
          {awaitingVerification ? (
            <View className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <View className="mb-4 h-12 w-12 items-center justify-center rounded-2xl bg-brand-ice">
                <Mail size={22} color="#1d4ed8" />
              </View>
              <Text className="font-display-bold text-2xl text-slate-950">
                Authorize your email
              </Text>
              <Text className="font-sans mt-1.5 text-sm leading-5 text-slate-500">
                Enter the 6-digit verification code sent to{' '}
                <Text className="font-sans-bold text-slate-800">{email.trim()}</Text>.
              </Text>

              {infoMessage && (
                <View className="mt-4 flex-row items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                  <CheckCircle2 size={15} color="#059669" />
                  <Text className="font-sans-semibold flex-1 text-xs text-emerald-800">
                    {infoMessage}
                  </Text>
                </View>
              )}

              {errorMessage && (
                <View className="mt-4 flex-row items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                  <AlertCircle size={15} color="#e11d48" />
                  <Text className="font-sans-semibold flex-1 text-xs text-rose-700">
                    {errorMessage}
                  </Text>
                </View>
              )}

              <View className="mt-6">
                <Text className="font-sans-semibold text-xs text-slate-500">
                  6-Digit Verification Code *
                </Text>
                <View className="mt-1 flex-row items-center border-b border-slate-200 pb-2">
                  <KeyRound size={16} color="#94a3b8" />
                  <TextInput
                    value={otpCode}
                    onChangeText={(v) => setOtpCode(v.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    placeholderTextColor="#94a3b8"
                    keyboardType="number-pad"
                    maxLength={6}
                    className="font-display-bold ml-3 flex-1 text-lg tracking-[6px] text-slate-900"
                  />
                </View>
              </View>

              <Pressable
                onPress={handleVerifyOtp}
                disabled={isSubmitting}
                className="mt-6 overflow-hidden rounded-xl"
              >
                <LinearGradient
                  colors={['#1d4ed8', '#2563eb', '#a855f7']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ paddingVertical: 14, alignItems: 'center' }}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text className="font-sans-bold text-sm text-white">Verify &amp; Unlock Vault</Text>
                  )}
                </LinearGradient>
              </Pressable>

              <View className="mt-5 flex-row items-center justify-center gap-3">
                <Pressable
                  onPress={handleResendCode}
                  disabled={resendCooldown > 0 || resending}
                >
                  <Text
                    className={`font-sans-bold text-xs ${
                      resendCooldown > 0 || resending ? 'text-slate-400' : 'text-brand-deep'
                    }`}
                  >
                    {resending
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : 'Resend code'}
                  </Text>
                </Pressable>
                <Text className="text-slate-300">·</Text>
                <Pressable onPress={() => setAwaitingVerification(false)}>
                  <Text className="font-sans-semibold text-xs text-slate-500">Change email</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              {/* Step Indicator */}
              <View className="mb-5 flex-row items-center justify-between px-1">
                {(['Account', 'Details', 'Best Picks', 'Plan'] as const).map((label, idx) => {
                  const num = (idx + 1) as 1 | 2 | 3 | 4
                  const active = step === num
                  const done = step > num
                  return (
                    <View key={label} className="items-center">
                      <View
                        className={`h-7 w-7 items-center justify-center rounded-full ${
                          done
                            ? 'bg-emerald-500'
                            : active
                              ? 'bg-brand-indigo'
                              : 'bg-slate-200'
                        }`}
                      >
                        {done ? (
                          <Check size={14} color="#ffffff" />
                        ) : (
                          <Text
                            className={`font-sans-bold text-xs ${
                              active ? 'text-white' : 'text-slate-500'
                            }`}
                          >
                            {num}
                          </Text>
                        )}
                      </View>
                      <Text
                        className={`mt-1 text-[10px] ${
                          active
                            ? 'font-sans-bold text-slate-900'
                            : 'font-sans-medium text-slate-400'
                        }`}
                      >
                        {label}
                      </Text>
                    </View>
                  )
                })}
              </View>

              {/* Step Card */}
              <View className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                {errorMessage && (
                  <View className="mb-4 flex-row items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                    <AlertCircle size={15} color="#e11d48" />
                    <Text className="font-sans-semibold flex-1 text-xs text-rose-700">
                      {errorMessage}
                    </Text>
                  </View>
                )}

                {/* STEP 1: ACCOUNT */}
                {step === 1 && (
                  <View>
                    <Text className="font-display-bold text-2xl text-slate-950">
                      Create your account
                    </Text>
                    <Text className="font-sans mt-1 text-xs text-slate-500">
                      Sign up to start organizing your personal memory vault.
                    </Text>

                    <View className="mt-5">
                      <Text className="font-sans-semibold text-xs text-slate-500">
                        Email Address *
                      </Text>
                      <View className="mt-1 flex-row items-center border-b border-slate-200 pb-2">
                        <Mail size={16} color="#94a3b8" />
                        <TextInput
                          value={email}
                          onChangeText={setEmail}
                          placeholder="you@example.com"
                          placeholderTextColor="#94a3b8"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          className="font-sans-medium ml-2.5 flex-1 text-sm text-slate-900"
                        />
                      </View>
                    </View>

                    <View className="mt-5">
                      <Text className="font-sans-semibold text-xs text-slate-500">Password *</Text>
                      <View className="mt-1 flex-row items-center border-b border-slate-200 pb-2">
                        <Lock size={16} color="#94a3b8" />
                        <TextInput
                          value={password}
                          onChangeText={setPassword}
                          placeholder="Create a strong password"
                          placeholderTextColor="#94a3b8"
                          secureTextEntry={!showPassword}
                          autoCapitalize="none"
                          className="font-sans-medium ml-2.5 flex-1 text-sm text-slate-900"
                        />
                        <Pressable onPress={() => setShowPassword((p) => !p)}>
                          {showPassword ? (
                            <EyeOff size={17} color="#64748b" />
                          ) : (
                            <Eye size={17} color="#64748b" />
                          )}
                        </Pressable>
                      </View>
                      <View className="mt-2.5 gap-1">
                        {[
                          { ok: hasMinLen, label: 'At least 8 characters' },
                          { ok: hasUpper, label: '1 uppercase letter (A-Z)' },
                          { ok: hasLower, label: '1 lowercase letter (a-z)' },
                          { ok: hasSpecial, label: '1 special character (!@#$...)' },
                        ].map((r) => (
                          <View key={r.label} className="flex-row items-center gap-1.5">
                            <CheckCircle2 size={13} color={r.ok ? '#10b981' : '#cbd5e1'} />
                            <Text
                              className={`font-sans text-[11px] ${
                                r.ok ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {r.label}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>

                    <View className="mt-4">
                      <Text className="font-sans-semibold text-xs text-slate-500">
                        Confirm Password *
                      </Text>
                      <View className="mt-1 flex-row items-center border-b border-slate-200 pb-2">
                        <Lock size={16} color="#94a3b8" />
                        <TextInput
                          value={confirmPassword}
                          onChangeText={setConfirmPassword}
                          placeholder="Re-enter password"
                          placeholderTextColor="#94a3b8"
                          secureTextEntry={!showPassword}
                          autoCapitalize="none"
                          className="font-sans-medium ml-2.5 flex-1 text-sm text-slate-900"
                        />
                      </View>
                    </View>
                  </View>
                )}

                {/* STEP 2: DETAILS */}
                {step === 2 && (
                  <View>
                    <Text className="font-display-bold text-2xl text-slate-950" numberOfLines={2}>
                      Hi, {displayName || 'there'}
                    </Text>
                    <Text className="font-sans mt-1 text-xs text-slate-500">
                      Tailor how WhatWasIT? captures and resurfaces your memories.
                    </Text>

                    <View className="mt-5">
                      <Text className="font-sans-semibold text-xs text-slate-500">
                        Display Name *
                      </Text>
                      <View className="mt-1 flex-row items-center border-b border-slate-200 pb-2">
                        <User size={16} color="#94a3b8" />
                        <TextInput
                          value={displayName}
                          onChangeText={setDisplayName}
                          placeholder="Your name"
                          placeholderTextColor="#94a3b8"
                          className="font-sans-medium ml-2.5 flex-1 text-sm text-slate-900"
                        />
                      </View>
                    </View>

                    <Text className="font-sans-bold mt-6 text-[11px] tracking-wider text-slate-400 uppercase">
                      Primary Capture Device
                    </Text>
                    <View className="mt-2.5 gap-2.5">
                      {(
                        [
                          { id: 'Android', sub: 'Share menu + device gallery organizer' },
                          { id: 'iOS', sub: 'Share Sheet + authorized Photos import' },
                        ] as const
                      ).map((dev) => {
                        const active = primaryDevice === dev.id
                        return (
                          <Pressable
                            key={dev.id}
                            onPress={() => setPrimaryDevice(dev.id)}
                            className={`flex-row items-center justify-between rounded-xl border p-3.5 ${
                              active
                                ? 'border-brand-indigo bg-brand-ice/60'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <View className="flex-row items-center gap-3">
                              <View className="h-9 w-9 items-center justify-center rounded-xl bg-brand-indigo">
                                <Smartphone size={17} color="#ffffff" />
                              </View>
                              <View>
                                <Text className="font-sans-bold text-sm text-slate-900">
                                  {dev.id}
                                </Text>
                                <Text className="font-sans text-[11px] text-slate-500">
                                  {dev.sub}
                                </Text>
                              </View>
                            </View>
                            {active && <CheckCircle2 size={18} color="#6366f1" />}
                          </Pressable>
                        )
                      })}
                    </View>

                    <Text className="font-sans-bold mt-5 text-[11px] tracking-wider text-slate-400 uppercase">
                      Memory Resurfacing
                    </Text>
                    <View className="mt-2 flex-row gap-2">
                      {(['daily', 'weekly', 'off'] as const).map((freq) => {
                        const active = resurfacingFrequency === freq
                        return (
                          <Pressable
                            key={freq}
                            onPress={() => setResurfacingFrequency(freq)}
                            className={`flex-1 items-center rounded-xl border py-2.5 ${
                              active
                                ? 'border-brand-indigo bg-brand-ice'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <Text
                              className={`text-xs capitalize ${
                                active
                                  ? 'font-sans-bold text-brand-deep'
                                  : 'font-sans-semibold text-slate-600'
                              }`}
                            >
                              {freq}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </View>
                  </View>
                )}

                {/* STEP 3: BEST PICKS */}
                {step === 3 && (
                  <View>
                    <Text className="font-display-bold text-2xl text-slate-950">
                      Pick your starter spaces
                    </Text>
                    <Text className="font-sans mt-1 text-xs text-slate-500">
                      Choose the categories you save most often. You can add or rename anytime.
                    </Text>

                    <View className="mt-5 flex-row flex-wrap gap-2">
                      {Array.from(new Set([...DEFAULT_PICKS, ...bestPicks])).map((pick) => {
                        const active = bestPicks.includes(pick)
                        return (
                          <Pressable
                            key={pick}
                            onPress={() => togglePick(pick)}
                            className={`rounded-full border px-3.5 py-2 ${
                              active
                                ? 'border-brand-indigo bg-brand-indigo'
                                : 'border-slate-200 bg-slate-50'
                            }`}
                          >
                            <Text
                              className={`text-xs ${
                                active
                                  ? 'font-sans-bold text-white'
                                  : 'font-sans-semibold text-slate-700'
                              }`}
                            >
                              {pick}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </View>

                    <View className="mt-5 flex-row items-center gap-2">
                      <View className="flex-1 flex-row items-center border-b border-slate-200 pb-2">
                        <Plus size={15} color="#94a3b8" />
                        <TextInput
                          value={customCategory}
                          onChangeText={setCustomCategory}
                          placeholder="Add custom space (e.g. Recipes)"
                          placeholderTextColor="#94a3b8"
                          onSubmitEditing={handleAddCustomPick}
                          className="font-sans-medium ml-2 flex-1 text-xs text-slate-900"
                        />
                      </View>
                      <Pressable
                        onPress={handleAddCustomPick}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2"
                      >
                        <Text className="font-sans-bold text-xs text-slate-800">Add</Text>
                      </Pressable>
                    </View>
                  </View>
                )}

                {/* STEP 4: STORAGE & PLAN (Clean standard cards, no sparkling icons) */}
                {step === 4 && (
                  <View>
                    <Text className="font-display-bold text-2xl text-slate-950">
                      Choose your vault plan
                    </Text>
                    <Text className="font-sans mt-1 text-xs text-slate-500">
                      Start free locally or unlock Cloud Sync and Smart AI across devices.
                    </Text>

                    <View className="mt-5 gap-3">
                      {PLANS.map((plan) => {
                        const active = selectedPlan === plan.id
                        return (
                          <Pressable
                            key={plan.id}
                            onPress={() => setSelectedPlan(plan.id)}
                            className={`rounded-xl border p-4 ${
                              active
                                ? 'border-brand-indigo bg-brand-ice/50'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <View className="flex-row items-center justify-between">
                              <Text className="font-display-bold text-base text-slate-950">
                                {plan.name}
                              </Text>
                              <Text className="font-sans-bold text-sm text-brand-deep">
                                {plan.price}
                              </Text>
                            </View>
                            <Text className="font-sans-semibold mt-1 text-[11px] text-slate-600">
                              {plan.quota}
                            </Text>
                            <Text className="font-sans mt-1 text-xs text-slate-500">
                              {plan.summary}
                            </Text>
                          </Pressable>
                        )
                      })}
                    </View>
                  </View>
                )}

                {/* Navigation CTA */}
                <Pressable
                  onPress={step < 4 ? handleNextStep : handleFinishSignUp}
                  disabled={isSubmitting}
                  className="mt-6 overflow-hidden rounded-xl"
                >
                  <LinearGradient
                    colors={['#1d4ed8', '#2563eb', '#a855f7']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ paddingVertical: 14, alignItems: 'center' }}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text className="font-sans-bold text-sm text-white">
                        {step < 4 ? 'Continue' : 'Finish Setup & Open Vault'}
                      </Text>
                    )}
                  </LinearGradient>
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
