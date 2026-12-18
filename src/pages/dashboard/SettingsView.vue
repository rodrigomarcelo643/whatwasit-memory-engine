<script setup lang="ts">
import { BellRing, Settings, Smartphone } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useVaultStore } from '@/composables/useVaultStore'

const { primaryDevice, resurfacingFrequency, isOfflineMode, toggleOfflineMode } = useVaultStore()
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <div class="flex items-center gap-2 text-brand-indigo">
      <Settings class="h-4.5 w-4.5" />
      <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
        Vault Settings
      </h1>
    </div>
    <p class="mt-1.5 text-xs font-medium text-slate-500 sm:text-sm">
      Demo preferences loaded from your onboarding flow.
    </p>

    <div class="mt-7 space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6">
      <div class="flex items-center justify-between border-b border-slate-100 pb-4">
        <div class="flex items-center gap-3">
          <Smartphone class="h-5 w-5 text-brand-indigo" />
          <div>
            <p class="text-sm font-bold text-slate-900">Primary Capture Device</p>
            <p class="text-xs text-slate-500">{{ primaryDevice }}</p>
          </div>
        </div>
        <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {{ primaryDevice }}
        </span>
      </div>

      <div class="flex items-center justify-between border-b border-slate-100 pb-4">
        <div class="flex items-center gap-3">
          <BellRing class="h-5 w-5 text-brand-indigo" />
          <div>
            <p class="text-sm font-bold text-slate-900">Resurfacing Cadence</p>
            <p class="text-xs text-slate-500">Control how often older memories reappear</p>
          </div>
        </div>
        <span class="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-brand-deep capitalize">
          {{ resurfacingFrequency }}
        </span>
      </div>

      <div class="flex items-center justify-between gap-4">
        <div>
          <p class="text-sm font-bold text-slate-900">Offline-First Mode (Demo Toggle)</p>
          <p class="text-xs text-slate-500">Simulate working purely on local device storage</p>
        </div>
        <BaseButton variant="secondary" size="sm" @click="toggleOfflineMode">
          {{ isOfflineMode ? 'Switch to Synced' : 'Simulate Offline' }}
        </BaseButton>
      </div>
    </div>
  </div>
</template>
