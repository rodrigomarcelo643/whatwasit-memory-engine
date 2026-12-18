<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import ErrorBoundary from '@/components/ErrorBoundary.vue'
import InitialLoader from '@/components/InitialLoader.vue'
import VaultOpeningLoader from '@/components/VaultOpeningLoader.vue'
import { useVaultStore } from '@/composables/useVaultStore'

const isLoading = ref(true)
const { isVaultOpening, vaultOpeningGreeting, finishVaultOpening } = useVaultStore()
</script>

<template>
  <InitialLoader v-if="isLoading" @done="isLoading = false" />

  <VaultOpeningLoader
    v-if="isVaultOpening"
    :greeting="vaultOpeningGreeting"
    @done="finishVaultOpening"
  />

  <ErrorBoundary>
    <RouterView v-slot="{ Component }">
      <component :is="Component" :ready="!isLoading" />
    </RouterView>
  </ErrorBoundary>
</template>
