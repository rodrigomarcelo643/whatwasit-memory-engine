import React from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { BellRing, Clock, RotateCcw, X } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'

export function ResurfacingView() {
  const { resurfacing, updateResurfacingStatus } = useMobileVault()

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="gap-3">
        {resurfacing.map((p) => (
          <View
            key={p.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <BellRing size={14} color="#d97706" />
                <Text className="font-sans-bold text-[11px] text-amber-700 uppercase">
                  {p.status}
                </Text>
              </View>
              <Text className="font-sans-semibold text-[11px] text-slate-400">{p.category}</Text>
            </View>
            <Text className="font-display-bold mt-2 text-sm text-slate-950">{p.title}</Text>
            <Text className="font-sans mt-1 text-xs text-slate-500">{p.reason}</Text>

            <View className="mt-3 flex-row gap-2">
              {p.status === 'active' ? (
                <>
                  <Pressable
                    onPress={() => updateResurfacingStatus(p.id, 'snoozed')}
                    className="flex-row items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5"
                  >
                    <Clock size={12} color="#475569" />
                    <Text className="font-sans-semibold text-xs text-slate-700">Snooze</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => updateResurfacingStatus(p.id, 'dismissed')}
                    className="flex-row items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5"
                  >
                    <X size={12} color="#475569" />
                    <Text className="font-sans-semibold text-xs text-slate-600">Dismiss</Text>
                  </Pressable>
                </>
              ) : (
                <Pressable
                  onPress={() => updateResurfacingStatus(p.id, 'active')}
                  className="flex-row items-center gap-1 rounded-xl bg-brand-ice px-3 py-1.5"
                >
                  <RotateCcw size={12} color="#1d4ed8" />
                  <Text className="font-sans-bold text-xs text-brand-deep">Restore</Text>
                </Pressable>
              )}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
