<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowUpRight, LayoutGrid, UserRound } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useVaultStore } from '@/composables/useVaultStore'

withDefaults(
  defineProps<{
    fullWidth?: boolean
  }>(),
  {
    fullWidth: false,
  },
)

const emit = defineEmits<{
  (e: 'sign-in'): void
  (e: 'sign-up'): void
  (e: 'dashboard'): void
}>()

const router = useRouter()
const { isAuthenticated, userName } = useVaultStore()

function goToDashboard() {
  emit('dashboard')
  router.push('/dashboard')
}
</script>

<template>
  <div :class="fullWidth ? 'flex flex-col gap-2.5' : 'flex items-center gap-2.5'">
    <template v-if="isAuthenticated">
      <BaseButton
        variant="primary"
        size="md"
        :full-width="fullWidth"
        sheen
        :title="`Open ${userName}'s Memory Vault Dashboard`"
        @click="goToDashboard"
      >
        <LayoutGrid class="relative h-4 w-4" />
        <span class="relative">Dashboard</span>
        <span
          class="relative flex h-5 w-5 items-center justify-center rounded-md bg-white/18 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-white/25"
        >
          <ArrowUpRight class="h-3.5 w-3.5" />
        </span>
      </BaseButton>
    </template>

    <template v-else>
      <BaseButton
        variant="secondary"
        size="md"
        :full-width="fullWidth"
        class="shrink-0 whitespace-nowrap"
        @click="emit('sign-in')"
      >
        <UserRound
          class="h-4 w-4 shrink-0 text-slate-400 transition-colors duration-200 group-hover:text-brand-indigo"
        />
        <span>Sign In</span>
      </BaseButton>

      <BaseButton
        variant="primary"
        size="md"
        :full-width="fullWidth"
        class="shrink-0 whitespace-nowrap"
        sheen
        @click="emit('sign-up')"
      >
        <span class="relative">Sign Up</span>
        <span
          class="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/18 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:bg-white/25"
        >
          <ArrowUpRight class="h-3.5 w-3.5" />
        </span>
      </BaseButton>
    </template>
  </div>
</template>
