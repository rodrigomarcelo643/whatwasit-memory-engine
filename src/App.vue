<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import ErrorBoundary from '@/components/ErrorBoundary.vue'
import FirstVisitCommercial from '@/components/FirstVisitCommercial.vue'
import InitialLoader from '@/components/InitialLoader.vue'
import VaultOpeningLoader from '@/components/VaultOpeningLoader.vue'
import GlobalToastContainer from '@/components/ui/GlobalToastContainer.vue'
import { useVaultStore } from '@/composables/useVaultStore'

const COMMERCIAL_SEEN_KEY = 'whatwasit_commercial_seen_v5'

function shouldShowFirstVisitCommercial(): boolean {
  try {
    return localStorage.getItem(COMMERCIAL_SEEN_KEY) !== '1'
  } catch {
    return true
  }
}

const showCommercial = ref(shouldShowFirstVisitCommercial())
const isLoading = ref(!showCommercial.value)
const { isVaultOpening, vaultOpeningGreeting, finishVaultOpening } = useVaultStore()

function handleCommercialDone() {
  showCommercial.value = false
  isLoading.value = false
  try {
    localStorage.setItem(COMMERCIAL_SEEN_KEY, '1')
  } catch {
    // Ignore storage errors
  }
}
</script>

<template>
  <FirstVisitCommercial v-if="showCommercial" @done="handleCommercialDone" />
  <InitialLoader v-else-if="isLoading" @done="isLoading = false" />

  <VaultOpeningLoader
    v-if="isVaultOpening"
    :greeting="vaultOpeningGreeting"
    @done="finishVaultOpening"
  />

  <ErrorBoundary>
    <RouterView v-slot="{ Component }">
      <component :is="Component" :ready="!showCommercial && !isLoading" />
    </RouterView>
  </ErrorBoundary>

  <GlobalToastContainer />
</template>
