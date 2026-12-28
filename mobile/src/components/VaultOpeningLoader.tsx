import React, { useEffect, useState } from 'react'
import { Image, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg'
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { mainLogo, sampleKeyboard, sampleRamen, sampleSneakers } from '../assets'

interface VaultOpeningLoaderProps {
  greeting?: string
  onDone: () => void
}

export function VaultOpeningLoader({
  greeting = 'Welcome back',
  onDone,
}: VaultOpeningLoaderProps) {
  const [stage, setStage] = useState<'inserting' | 'turning' | 'opened'>('inserting')

  const overlayOpacity = useSharedValue(0)
  const chestOpacity = useSharedValue(0)
  const chestTranslateY = useSharedValue(18)
  const chestScale = useSharedValue(0.92)

  const keyOpacity = useSharedValue(0)
  const keyTranslateY = useSharedValue(48)
  const keyScale = useSharedValue(1.12)
  const keyRotateZ = useSharedValue(0)

  const lidTranslateY = useSharedValue(0)
  const lidScaleY = useSharedValue(1)
  const lidOpacity = useSharedValue(1)

  const pulseScale = useSharedValue(0.7)
  const pulseOpacity = useSharedValue(0)

  const leftCardOpacity = useSharedValue(0)
  const leftCardY = useSharedValue(28)
  const leftCardX = useSharedValue(0)
  const leftCardRotate = useSharedValue(0)

  const centerCardOpacity = useSharedValue(0)
  const centerCardY = useSharedValue(28)
  const centerCardScale = useSharedValue(0.6)

  const rightCardOpacity = useSharedValue(0)
  const rightCardY = useSharedValue(28)
  const rightCardX = useSharedValue(0)
  const rightCardRotate = useSharedValue(0)

  useEffect(() => {
    // 1. Overlay & Vault Chest enter
    overlayOpacity.value = withTiming(1, { duration: 240 })
    chestOpacity.value = withTiming(1, { duration: 420 })
    chestTranslateY.value = withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
    chestScale.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })

    // 2. Golden key glides straight up into the keyhole
    keyOpacity.value = withDelay(180, withTiming(1, { duration: 300 }))
    keyTranslateY.value = withDelay(
      180,
      withTiming(-48, { duration: 760, easing: Easing.out(Easing.cubic) }),
    )
    keyScale.value = withDelay(180, withTiming(0.94, { duration: 760 }))

    // 3. Key turns in keyhole (t = 1000ms)
    const turnTimer = setTimeout(() => {
      setStage('turning')
      keyRotateZ.value = withSequence(
        withTiming(-14, { duration: 150 }),
        withTiming(78, { duration: 280, easing: Easing.out(Easing.cubic) }),
        withTiming(68, { duration: 100 }),
      )
      chestScale.value = withSequence(
        withTiming(1.02, { duration: 150 }),
        withTiming(1, { duration: 180 }),
      )
    }, 1000)

    // 4. Vault Unlocked! Key pulls out, lid flips open, 3 memory cards pop out (t = 1520ms)
    const openTimer = setTimeout(() => {
      setStage('opened')

      keyOpacity.value = withTiming(0, { duration: 260 })
      keyTranslateY.value = withTiming(-10, { duration: 260 })

      pulseOpacity.value = withSequence(
        withTiming(0.85, { duration: 120 }),
        withTiming(0, { duration: 420 }),
      )
      pulseScale.value = withTiming(1.9, { duration: 520, easing: Easing.out(Easing.cubic) })

      lidTranslateY.value = withTiming(-26, { duration: 480, easing: Easing.out(Easing.cubic) })
      lidScaleY.value = withTiming(0.28, { duration: 480, easing: Easing.out(Easing.cubic) })
      lidOpacity.value = withTiming(0.82, { duration: 480 })

      leftCardOpacity.value = withDelay(90, withTiming(1, { duration: 400 }))
      leftCardY.value = withDelay(
        90,
        withTiming(-48, { duration: 560, easing: Easing.out(Easing.back(1.2)) }),
      )
      leftCardX.value = withDelay(
        90,
        withTiming(-54, { duration: 560, easing: Easing.out(Easing.cubic) }),
      )
      leftCardRotate.value = withDelay(90, withTiming(-14, { duration: 560 }))

      centerCardOpacity.value = withDelay(40, withTiming(1, { duration: 420 }))
      centerCardY.value = withDelay(
        40,
        withTiming(-66, { duration: 580, easing: Easing.out(Easing.back(1.2)) }),
      )
      centerCardScale.value = withDelay(
        40,
        withTiming(1.06, { duration: 580, easing: Easing.out(Easing.cubic) }),
      )

      rightCardOpacity.value = withDelay(130, withTiming(1, { duration: 400 }))
      rightCardY.value = withDelay(
        130,
        withTiming(-48, { duration: 560, easing: Easing.out(Easing.back(1.2)) }),
      )
      rightCardX.value = withDelay(
        130,
        withTiming(54, { duration: 560, easing: Easing.out(Easing.cubic) }),
      )
      rightCardRotate.value = withDelay(130, withTiming(14, { duration: 560 }))
    }, 1520)

    // 5. Smoothly dissolve into Memory Feed (t = 2600ms)
    const doneTimer = setTimeout(() => {
      overlayOpacity.value = withTiming(
        0,
        { duration: 380, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) {
            runOnJS(onDone)()
          }
        },
      )
    }, 2600)

    return () => {
      clearTimeout(turnTimer)
      clearTimeout(openTimer)
      clearTimeout(doneTimer)
    }
  }, [
    centerCardOpacity,
    centerCardScale,
    centerCardY,
    chestOpacity,
    chestScale,
    chestTranslateY,
    keyOpacity,
    keyRotateZ,
    keyScale,
    keyTranslateY,
    leftCardOpacity,
    leftCardRotate,
    leftCardX,
    leftCardY,
    lidOpacity,
    lidScaleY,
    lidTranslateY,
    onDone,
    overlayOpacity,
    pulseOpacity,
    pulseScale,
    rightCardOpacity,
    rightCardRotate,
    rightCardX,
    rightCardY,
  ])

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.value }))
  const chestStyle = useAnimatedStyle(() => ({
    opacity: chestOpacity.value,
    transform: [{ translateY: chestTranslateY.value }, { scale: chestScale.value }],
  }))
  const keyStyle = useAnimatedStyle(() => ({
    opacity: keyOpacity.value,
    transform: [
      { translateY: keyTranslateY.value },
      { scale: keyScale.value },
      { rotate: `${keyRotateZ.value}deg` },
    ],
  }))
  const lidStyle = useAnimatedStyle(() => ({
    opacity: lidOpacity.value,
    transform: [{ translateY: lidTranslateY.value }, { scaleY: lidScaleY.value }],
  }))
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }))
  const leftCardStyle = useAnimatedStyle(() => ({
    opacity: leftCardOpacity.value,
    transform: [
      { translateY: leftCardY.value },
      { translateX: leftCardX.value },
      { rotate: `${leftCardRotate.value}deg` },
    ],
  }))
  const centerCardStyle = useAnimatedStyle(() => ({
    opacity: centerCardOpacity.value,
    transform: [{ translateY: centerCardY.value }, { scale: centerCardScale.value }],
  }))
  const rightCardStyle = useAnimatedStyle(() => ({
    opacity: rightCardOpacity.value,
    transform: [
      { translateY: rightCardY.value },
      { translateX: rightCardX.value },
      { rotate: `${rightCardRotate.value}deg` },
    ],
  }))

  return (
    <Animated.View
      style={overlayStyle}
      className="absolute inset-0 z-50 items-center justify-center bg-white px-6"
    >
      <Animated.View style={chestStyle} className="items-center">
        {/* Vault Chest Stage */}
        <View className="relative h-60 w-72 items-center justify-end">
          {/* Popping Memory Photo Cards */}
          <Animated.View
            style={leftCardStyle}
            className="absolute bottom-24 z-10 w-[70px] overflow-hidden rounded-xl border-2 border-white bg-white p-1 shadow-md"
          >
            <Image
              source={sampleKeyboard}
              className="h-12 w-full rounded-lg"
              resizeMode="cover"
            />
          </Animated.View>

          <Animated.View
            style={centerCardStyle}
            className="absolute bottom-24 z-20 w-[78px] overflow-hidden rounded-xl border-2 border-white bg-white p-1 shadow-lg"
          >
            <Image
              source={sampleRamen}
              className="h-14 w-full rounded-lg"
              resizeMode="cover"
            />
          </Animated.View>

          <Animated.View
            style={rightCardStyle}
            className="absolute bottom-24 z-10 w-[70px] overflow-hidden rounded-xl border-2 border-white bg-white p-1 shadow-md"
          >
            <Image
              source={sampleSneakers}
              className="h-12 w-full rounded-lg"
              resizeMode="cover"
            />
          </Animated.View>

          {/* Interior Dark Cavity */}
          <View className="absolute bottom-[104px] h-7 w-52 rounded-t-2xl bg-indigo-950/80" />

          {/* Hinged Chest Dome Lid */}
          <Animated.View
            style={lidStyle}
            className="absolute bottom-[108px] z-30 h-14 w-56 justify-between overflow-hidden rounded-t-[26px] border border-indigo-200 bg-indigo-50"
          >
            <LinearGradient
              colors={['#2563eb', '#6366f1', '#a855f7']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ height: 5, width: '100%' }}
            />
            <View className="h-1.5 w-full border-t border-indigo-200 bg-white/90" />
          </Animated.View>

          {/* Lower Vault Chest Body */}
          <View className="z-30 mb-2 h-[104px] w-56 items-center justify-center overflow-hidden rounded-t-md rounded-b-[24px] border border-indigo-200 bg-slate-50 shadow-lg">
            <View className="absolute inset-y-0 left-9 w-3.5 bg-indigo-100/80" />
            <View className="absolute inset-y-0 right-9 w-3.5 bg-indigo-100/80" />
            <Image
              source={mainLogo}
              className="mt-5 h-8 w-8 rounded-lg"
              resizeMode="contain"
            />
          </View>

          {/* Central Keyhole Lock Plate */}
          <View className="absolute bottom-[92px] z-40 h-10 w-10 items-center justify-center rounded-xl border-2 border-white shadow-md">
            <Animated.View
              style={pulseStyle}
              className="absolute inset-0 rounded-xl border-2 border-emerald-400"
            />
            <LinearGradient
              colors={
                stage === 'opened'
                  ? ['#10b981', '#059669']
                  : ['#1d4ed8', '#2563eb', '#a855f7']
              }
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24">
                <Circle cx="12" cy="9.5" r="2.6" fill="#ffffff" />
                <Path d="M10.4 11.4 L13.6 11.4 L14.4 17.5 L9.6 17.5 Z" fill="#ffffff" />
              </Svg>
            </LinearGradient>
          </View>

          {/* Ornate Golden-Brass Vault Key */}
          <View className="pointer-events-none absolute -bottom-4 z-50 h-32 w-28 items-center justify-start overflow-hidden">
            <Animated.View style={keyStyle}>
              <Svg width={56} height={100} viewBox="0 0 64 112">
                <Defs>
                  <SvgGradient id="keyGold" x1="0%" y1="0%" x2="100%" y2="0%">
                    <Stop offset="0%" stopColor="#b45309" />
                    <Stop offset="35%" stopColor="#f59e0b" />
                    <Stop offset="55%" stopColor="#fde68a" />
                    <Stop offset="80%" stopColor="#f59e0b" />
                    <Stop offset="100%" stopColor="#92400e" />
                  </SvgGradient>
                </Defs>
                <Path
                  d="M35 8 H47 V15 H40 V19 H45 V25 H35 Z"
                  fill="#d97706"
                  stroke="#92400e"
                  strokeWidth={1}
                />
                <Rect
                  x="28"
                  y="4"
                  width="8"
                  height="58"
                  rx="4"
                  fill="url(#keyGold)"
                  stroke="#92400e"
                  strokeWidth={1}
                />
                <Rect x="24" y="57" width="16" height="5" rx="2.5" fill="url(#keyGold)" />
                <Circle
                  cx="32"
                  cy="84"
                  r="20"
                  fill="url(#keyGold)"
                  stroke="#92400e"
                  strokeWidth={1.5}
                />
                <Circle
                  cx="32"
                  cy="84"
                  r="11.5"
                  fill="#ffffff"
                  stroke="#b45309"
                  strokeWidth={1.5}
                />
                <Circle cx="32" cy="69" r="2.6" fill="#6366f1" />
              </Svg>
            </Animated.View>
          </View>
        </View>

        {/* Status Text */}
        <View className="mt-7 items-center">
          <Text className="font-display-bold text-2xl tracking-tight text-slate-900">
            {stage === 'opened'
              ? 'Vault Unlocked!'
              : stage === 'turning'
                ? 'Unlocking Your Vault...'
                : 'Opening Your Vault...'}
          </Text>
          <Text className="font-sans-bold mt-1.5 text-xs tracking-[1.6px] text-brand-indigo uppercase">
            {greeting}
          </Text>
        </View>
      </Animated.View>
    </Animated.View>
  )
}
