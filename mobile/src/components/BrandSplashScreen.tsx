import React, { useEffect } from 'react'
import { Image, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { mainLogo } from '../assets'

interface BrandSplashScreenProps {
  onFinish: () => void
}

export function BrandSplashScreen({ onFinish }: BrandSplashScreenProps) {
  const containerOpacity = useSharedValue(1)
  const logoScale = useSharedValue(0.68)
  const logoOpacity = useSharedValue(0)
  const ringScale = useSharedValue(0.85)
  const ringOpacity = useSharedValue(0)
  const titleTranslateY = useSharedValue(18)
  const titleOpacity = useSharedValue(0)
  const subtitleOpacity = useSharedValue(0)
  const barProgress = useSharedValue(0)

  useEffect(() => {
    // 1. Logo spring highlight entrance
    logoOpacity.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) })
    logoScale.value = withSpring(1, { damping: 13, stiffness: 120 })

    // 2. Soft breathing highlight halo around logo
    ringOpacity.value = withDelay(
      180,
      withRepeat(
        withSequence(
          withTiming(0.65, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.22, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      ),
    )
    ringScale.value = withDelay(
      180,
      withRepeat(
        withSequence(
          withTiming(1.16, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.96, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      ),
    )

    // 3. Brand name highlight reveal
    titleOpacity.value = withDelay(
      320,
      withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }),
    )
    titleTranslateY.value = withDelay(
      320,
      withTiming(0, { duration: 520, easing: Easing.out(Easing.cubic) }),
    )

    // 4. Tagline reveal + progress bar
    subtitleOpacity.value = withDelay(560, withTiming(1, { duration: 450 }))
    barProgress.value = withDelay(
      420,
      withTiming(1, { duration: 1550, easing: Easing.inOut(Easing.cubic) }),
    )

    // 5. Smooth dissolve into Login (or Vault Open if session exists)
    const timer = setTimeout(() => {
      containerOpacity.value = withTiming(
        0,
        { duration: 360, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(onFinish)()
          }
        },
      )
    }, 2150)

    return () => clearTimeout(timer)
  }, [
    barProgress,
    containerOpacity,
    logoOpacity,
    logoScale,
    onFinish,
    ringOpacity,
    ringScale,
    subtitleOpacity,
    titleOpacity,
    titleTranslateY,
  ])

  const rootStyle = useAnimatedStyle(() => ({ opacity: containerOpacity.value }))
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }))
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }))
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }))
  const subtitleStyle = useAnimatedStyle(() => ({ opacity: subtitleOpacity.value }))
  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.round(barProgress.value * 100)}%`,
  }))

  return (
    <Animated.View
      style={rootStyle}
      className="flex-1 items-center justify-between bg-white px-8 py-16"
    >
      <View className="h-6" />

      {/* Centerpiece: Highlighted Logo + Brand Name */}
      <View className="items-center">
        <View className="relative items-center justify-center">
          {/* Animated Soft Highlight Halo */}
          <Animated.View
            style={ringStyle}
            className="absolute h-36 w-36 rounded-[36px] bg-indigo-100"
          />

          {/* Elevated Brand Logo Tile */}
          <Animated.View
            style={logoStyle}
            className="h-28 w-28 items-center justify-center rounded-[28px] border border-indigo-100 bg-white p-3 shadow-lg"
          >
            <Image
              source={mainLogo}
              className="h-full w-full rounded-2xl"
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        {/* Highlighted Brand Name */}
        <Animated.View style={titleStyle} className="mt-7 items-center">
          <View className="flex-row items-baseline">
            <Text className="font-display-bold text-4xl tracking-tight text-slate-950">
              WhatWas
            </Text>
            <Text className="font-display-bold text-4xl tracking-tight text-brand-indigo">
              IT?
            </Text>
          </View>

          <View className="mt-2 rounded-full border border-indigo-100 bg-brand-ice px-3.5 py-1">
            <Text className="font-sans-bold text-[11px] tracking-[1.8px] text-brand-deep uppercase">
              Unsa Gani To?
            </Text>
          </View>
        </Animated.View>

        <Animated.View style={subtitleStyle} className="mt-4 items-center">
          <Text className="font-sans-medium text-center text-sm text-slate-500">
            Your Personal Memory Vault
          </Text>
        </Animated.View>
      </View>

      {/* Bottom Minimal Loader Bar */}
      <View className="w-44 items-center">
        <View className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <Animated.View style={progressStyle} className="h-full overflow-hidden rounded-full">
            <LinearGradient
              colors={['#1d4ed8', '#2563eb', '#a855f7']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        </View>
        <Text className="font-sans-medium mt-3 text-[11px] text-slate-400">
          Preparing your workspace...
        </Text>
      </View>
    </Animated.View>
  )
}
