<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  BellRing,
  Camera,
  Check,
  CheckCircle2,
  Cloud,
  CreditCard,
  Crown,
  Download,
  FileText,
  HardDrive,
  Hash,
  Info,
  KeyRound,
  Lock,
  Mail,
  Monitor,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  UserRound,
  WifiOff,
  X,
  Zap,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import BaseTabs, { type BaseTabItem } from '@/components/ui/BaseTabs.vue'
import { VAULT_PLANS, type VaultPlanId, useVaultStore } from '@/composables/useVaultStore'

const {
  userName,
  userEmail,
  userBio,
  userAvatar,
  primaryDevice,
  resurfacingFrequency,
  currentPlanId,
  currentPlan,
  cloudUsedMb,
  cloudUsagePercent,
  isOfflineMode,
  spaces,
  memories,
  collections,
  toggleOfflineMode,
  updateProfile,
  upgradePlan,
  addSpace,
  renameSpace,
  deleteSpace,
} = useVaultStore()

const VALID_TABS = ['profile', 'security', 'vault', 'billing', 'data']
const route = useRoute()
const activeTab = ref<string>(
  typeof route.query.tab === 'string' && VALID_TABS.includes(route.query.tab)
    ? route.query.tab
    : 'profile',
)

watch(
  () => route.query.tab,
  (tab) => {
    if (typeof tab === 'string' && VALID_TABS.includes(tab)) {
      activeTab.value = tab
    }
  },
)

const billingCycle = ref<'monthly' | 'yearly'>('monthly')
const planList = [VAULT_PLANS.free, VAULT_PLANS.plus, VAULT_PLANS.max]

function handleSelectPlan(planId: VaultPlanId) {
  if (currentPlanId.value === planId) return
  upgradePlan(planId)
  showToast(`Switched to ${VAULT_PLANS[planId].name} (${VAULT_PLANS[planId].quotaLabel} Cloud Sync)`)
}

const toastMessage = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

const settingsTabs: BaseTabItem[] = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'vault', label: 'Vault & Spaces', icon: SlidersHorizontal },
  { id: 'billing', label: 'Plan & Cloud', icon: CreditCard },
  { id: 'data', label: 'Data & Storage', icon: HardDrive },
]

function showToast(msg: string) {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 2600)
}

// ==================== 1. PROFILE CRUD ====================
const avatarInputRef = ref<HTMLInputElement | null>(null)
const draftName = ref(userName.value)
const draftEmail = ref(userEmail.value)
const draftBio = ref(userBio.value)
const draftAvatar = ref<string | null>(userAvatar.value)

const userInitial = computed(() =>
  draftName.value.trim() ? draftName.value.trim().charAt(0).toUpperCase() : 'W',
)

const isProfileDirty = computed(
  () =>
    draftName.value.trim() !== userName.value ||
    draftEmail.value.trim() !== userEmail.value ||
    draftBio.value.trim() !== userBio.value ||
    draftAvatar.value !== userAvatar.value,
)

function onAvatarSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    draftAvatar.value = String(reader.result || '')
  }
  reader.readAsDataURL(file)
  input.value = ''
}

function saveProfileChanges() {
  if (!draftName.value.trim() || !draftEmail.value.trim()) return
  updateProfile({
    displayName: draftName.value,
    email: draftEmail.value,
    bio: draftBio.value,
    avatar: draftAvatar.value,
  })
  showToast('Profile details updated')
}

function resetProfileDraft() {
  draftName.value = userName.value
  draftEmail.value = userEmail.value
  draftBio.value = userBio.value
  draftAvatar.value = userAvatar.value
}

// ==================== 2. SECURITY / CHANGE PASSWORD ====================
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordError = ref<string | null>(null)
const localVaultLock = ref(false)

const passwordChecks = computed(() => [
  { id: 'length', label: 'At least 8 characters', passed: newPassword.value.length >= 8 },
  { id: 'upper', label: '1 uppercase letter (A-Z)', passed: /[A-Z]/.test(newPassword.value) },
  { id: 'lower', label: '1 lowercase letter (a-z)', passed: /[a-z]/.test(newPassword.value) },
  { id: 'special', label: '1 special character (!@#$...)', passed: /[^A-Za-z0-9]/.test(newPassword.value) },
])

const passedCheckCount = computed(
  () => passwordChecks.value.filter((c) => c.passed).length,
)

const isPasswordValid = computed(() => passedCheckCount.value === passwordChecks.value.length)

const passwordStrength = computed(() => {
  if (!newPassword.value) return { label: '', barClass: 'bg-slate-200', textClass: 'text-slate-400' }
  if (passedCheckCount.value <= 1) return { label: 'Weak', barClass: 'bg-rose-500', textClass: 'text-rose-600' }
  if (passedCheckCount.value === 2) return { label: 'Fair', barClass: 'bg-amber-500', textClass: 'text-amber-600' }
  if (passedCheckCount.value === 3) return { label: 'Good', barClass: 'bg-blue-500', textClass: 'text-brand-blue' }
  return { label: 'Strong', barClass: 'bg-emerald-500', textClass: 'text-emerald-600' }
})

const confirmPasswordError = computed(() =>
  confirmPassword.value.length > 0 && confirmPassword.value !== newPassword.value
    ? 'Passwords do not match.'
    : null,
)

const passwordsMatch = computed(
  () => confirmPassword.value.length > 0 && confirmPassword.value === newPassword.value,
)

function handleChangePassword() {
  passwordError.value = null
  if (!currentPassword.value.trim()) {
    passwordError.value = 'Enter your current password first.'
    return
  }
  if (!isPasswordValid.value) {
    passwordError.value = 'New password must meet all 4 security requirements.'
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    passwordError.value = 'New password and confirmation do not match.'
    return
  }

  currentPassword.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
  showToast('Password updated successfully')
}

// ==================== 3. VAULT & SPACES CRUD ====================
const deviceOptions: BaseSelectOption[] = [
  { value: 'Android', label: 'Android' },
  { value: 'iOS', label: 'iOS' },
  { value: 'Web / Desktop', label: 'Web / Desktop' },
]

const cadenceOptions: BaseSelectOption[] = [
  { value: 'Daily', label: 'Daily' },
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Manual only', label: 'Manual only' },
]

const newSpaceInput = ref('')
const editingSpaceOld = ref<string | null>(null)
const editingSpaceDraft = ref('')

function handleAddSpace() {
  const name = newSpaceInput.value.trim()
  if (!name) return
  addSpace(name)
  newSpaceInput.value = ''
  showToast(`Added #${name} space`)
}

function startRenameSpace(space: string) {
  editingSpaceOld.value = space
  editingSpaceDraft.value = space
}

function confirmRenameSpace() {
  if (!editingSpaceOld.value || !editingSpaceDraft.value.trim()) return
  const oldName = editingSpaceOld.value
  const nextName = editingSpaceDraft.value.trim()
  renameSpace(oldName, nextName)
  editingSpaceOld.value = null
  editingSpaceDraft.value = ''
  if (oldName !== nextName) {
    showToast(`Renamed #${oldName} to #${nextName}`)
  }
}

function handleDeleteSpace(space: string) {
  if (spaces.value.length <= 1) return
  deleteSpace(space)
  showToast(`Removed #${space} space`)
}

function countInSpace(space: string) {
  return memories.value.filter((m) => m.category.toLowerCase() === space.toLowerCase()).length
}

// ==================== 4. DATA & EXPORT ====================
function exportVaultJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    profile: {
      name: userName.value,
      email: userEmail.value,
      bio: userBio.value,
      primaryDevice: primaryDevice.value,
    },
    spaces: spaces.value,
    memories: memories.value,
    collections: collections.value,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `whatwasit-vault-backup.json`
  link.click()
  URL.revokeObjectURL(url)
  showToast('Vault JSON backup downloaded')
}

function clearLocalPreferences() {
  try {
    localStorage.removeItem('whatwasit_onboarding_demo')
  } catch {
    // Ignore
  }
  showToast('Cleared cached onboarding preferences')
}
</script>

<template>
  <div class="mx-auto w-full max-w-6xl">
    <!-- Header & Global Tabs -->
    <div>
      <div class="flex items-center gap-2 text-brand-indigo">
        <Settings class="h-4.5 w-4.5" />
        <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
          Settings
        </h1>
      </div>
      <div data-tour="settings-tabs" class="-mx-1 mt-4 overflow-x-auto px-1 pb-0.5">
        <BaseTabs v-model="activeTab" :tabs="settingsTabs" class="min-w-max" />
      </div>
    </div>

    <!-- ==================== TAB 1: PROFILE CRUD ==================== -->
    <section
      v-if="activeTab === 'profile'"
      data-tour="settings-profile"
      class="mt-6 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:mt-7 sm:p-7"
    >
      <!-- Avatar Upload / Remove -->
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div class="flex items-center gap-4">
          <input
            ref="avatarInputRef"
            type="file"
            accept="image/*"
            class="hidden"
            @change="onAvatarSelected"
          />
          <div class="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-deep to-brand-purple shadow-sm">
            <img
              v-if="draftAvatar"
              :src="draftAvatar"
              :alt="draftName"
              class="h-full w-full object-cover"
            />
            <span
              v-else
              class="flex h-full w-full items-center justify-center font-display text-xl font-extrabold text-white"
            >
              {{ userInitial }}
            </span>
          </div>
          <div>
            <h2 class="font-display text-base font-extrabold text-slate-950">
              {{ draftName || 'Your Profile' }}
            </h2>
            <p class="text-xs text-slate-500">{{ draftEmail }}</p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <BaseButton variant="secondary" size="sm" @click="avatarInputRef?.click()">
            <Camera class="h-3.5 w-3.5 text-brand-indigo" />
            <span>Change Photo</span>
          </BaseButton>
          <BaseButton
            v-if="draftAvatar"
            variant="ghost"
            size="sm"
            class="hover:!text-rose-600"
            @click="draftAvatar = null"
          >
            <Trash2 class="h-3.5 w-3.5" />
            <span>Remove</span>
          </BaseButton>
        </div>
      </div>

      <!-- Editable Account Details -->
      <form class="mt-6 space-y-6" @submit.prevent="saveProfileChanges">
        <div class="grid gap-6 sm:grid-cols-2">
          <BaseInput
            id="settings-name"
            v-model="draftName"
            label="Display Name"
            :icon="UserRound"
            required
          />
          <BaseInput
            id="settings-email"
            v-model="draftEmail"
            label="Email Address"
            type="email"
            :icon="Mail"
            required
          />
        </div>

        <BaseInput
          id="settings-bio"
          v-model="draftBio"
          label="Short Bio / Vault Tagline"
          :icon="FileText"
        />

        <div class="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-5">
          <BaseButton
            v-if="isProfileDirty"
            variant="ghost"
            size="md"
            @click="resetProfileDraft"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            <span>Discard</span>
          </BaseButton>
          <BaseButton
            type="submit"
            variant="primary"
            size="md"
            sheen
            :disabled="!isProfileDirty"
          >
            <Check class="relative h-4 w-4" />
            <span class="relative">Save Profile</span>
          </BaseButton>
        </div>
      </form>
    </section>

    <!-- ==================== TAB 2: SECURITY & PASSWORD ==================== -->
    <div v-else-if="activeTab === 'security'" class="mt-6 space-y-5 sm:mt-7">
      <section
        data-tour="settings-security"
        class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-7"
      >
        <div class="flex items-center gap-2.5">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-brand-indigo">
            <KeyRound class="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 class="font-display text-base font-extrabold text-slate-950">Change Password</h2>
            <p class="text-xs text-slate-500">Update your password to keep your synced Vault secure.</p>
          </div>
        </div>

        <div
          v-if="passwordError"
          role="alert"
          class="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
        >
          {{ passwordError }}
        </div>

        <form class="mt-6 space-y-6" novalidate @submit.prevent="handleChangePassword">
          <BaseInput
            id="sec-current-pw"
            v-model="currentPassword"
            label="Current Password"
            type="password"
            autocomplete="current-password"
            :icon="Lock"
            required
          />

          <div class="grid gap-6 sm:grid-cols-2">
            <div>
              <BaseInput
                id="sec-new-pw"
                v-model="newPassword"
                label="New Password"
                type="password"
                autocomplete="new-password"
                :icon="KeyRound"
                required
              />
            </div>
            <div>
              <BaseInput
                id="sec-confirm-pw"
                v-model="confirmPassword"
                label="Confirm New Password"
                type="password"
                autocomplete="new-password"
                :icon="KeyRound"
                :error="confirmPasswordError"
                required
              />
              <p
                v-if="passwordsMatch"
                class="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"
              >
                <Check class="h-3.5 w-3.5" />
                <span>Passwords match</span>
              </p>
            </div>
          </div>

          <!-- Live 4-Rule Password Strength -->
          <div class="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
            <div class="flex items-center gap-2">
              <div class="grid flex-1 grid-cols-4 gap-1.5">
                <span
                  v-for="seg in 4"
                  :key="seg"
                  class="h-1.5 rounded-full transition-colors duration-300"
                  :class="seg <= passedCheckCount ? passwordStrength.barClass : 'bg-slate-200'"
                />
              </div>
              <span
                v-if="passwordStrength.label"
                class="text-[11px] font-bold"
                :class="passwordStrength.textClass"
              >
                {{ passwordStrength.label }}
              </span>
            </div>

            <div class="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              <div
                v-for="rule in passwordChecks"
                :key="rule.id"
                class="flex items-center gap-1.5 text-xs transition-colors"
                :class="rule.passed ? 'font-semibold text-emerald-600' : 'text-slate-400'"
              >
                <span
                  class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                  :class="
                    rule.passed
                      ? 'bg-emerald-500 text-white'
                      : 'border border-slate-300 bg-white'
                  "
                >
                  <Check v-if="rule.passed" class="h-2.5 w-2.5" />
                </span>
                <span>{{ rule.label }}</span>
              </div>
            </div>
          </div>

          <div class="flex justify-end">
            <BaseButton type="submit" variant="primary" size="md" sheen>
              <ShieldCheck class="relative h-4 w-4" />
              <span class="relative">Update Password</span>
            </BaseButton>
          </div>
        </form>
      </section>

      <!-- Session & Local Lock Card -->
      <section class="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-7">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div class="flex items-center gap-3">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Monitor class="h-4.5 w-4.5" />
            </span>
            <div>
              <p class="text-sm font-bold text-slate-900">Active Session · This Device</p>
              <p class="text-xs text-slate-500">Signed in locally as {{ userEmail }}</p>
            </div>
          </div>
          <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
            Active Now
          </span>
        </div>

        <div class="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Lock class="h-4.5 w-4.5" />
            </span>
            <div>
              <p class="text-sm font-bold text-slate-900">Require Vault Unlock Animation</p>
              <p class="text-xs text-slate-500">Play the 3D chest key unlock when returning to your Vault</p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="localVaultLock"
            class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200"
            :class="localVaultLock ? 'bg-brand-indigo' : 'bg-slate-200'"
            @click="localVaultLock = !localVaultLock; showToast(localVaultLock ? 'Vault lock enabled' : 'Vault lock disabled')"
          >
            <span
              class="pointer-events-none inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform duration-200"
              :class="localVaultLock ? 'translate-x-5.5' : 'translate-x-0.5'"
            />
          </button>
        </div>
      </section>
    </div>

    <!-- ==================== TAB 3: VAULT & SPACES CRUD ==================== -->
    <div v-else-if="activeTab === 'vault'" class="mt-6 space-y-5 sm:mt-7">
      <!-- Capture & Sync Preferences -->
      <section
        data-tour="settings-vault"
        class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-7"
      >
        <h2 class="font-display text-base font-extrabold text-slate-950">Vault Preferences</h2>

        <div class="mt-5 grid gap-5 sm:grid-cols-2">
          <BaseSelect
            id="pref-device"
            v-model="primaryDevice"
            label="Primary Capture Device"
            :icon="Smartphone"
            :options="deviceOptions"
            @update:model-value="showToast('Primary device updated')"
          />
          <BaseSelect
            id="pref-cadence"
            v-model="resurfacingFrequency"
            label="Resurfacing Schedule"
            :icon="BellRing"
            :options="cadenceOptions"
            @update:model-value="showToast('Resurfacing schedule updated')"
          />
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <div class="flex items-center gap-3">
            <span
              class="flex h-9 w-9 items-center justify-center rounded-xl"
              :class="isOfflineMode ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'"
            >
              <WifiOff v-if="isOfflineMode" class="h-4.5 w-4.5" />
              <Cloud v-else class="h-4.5 w-4.5" />
            </span>
            <div>
              <p class="text-sm font-bold text-slate-900">
                {{ isOfflineMode ? 'Not Synced · Local Only' : 'Local + Cloud Synced' }}
              </p>
              <p class="text-xs text-slate-500">
                {{
                  isOfflineMode
                    ? 'All captures stay strictly on your local device until you enable Cloud Sync'
                    : 'Memories sync automatically when online'
                }}
              </p>
            </div>
          </div>

          <BaseButton variant="secondary" size="sm" @click="toggleOfflineMode">
            {{ isOfflineMode ? 'Enable Cloud Sync' : 'Pause Cloud Sync' }}
          </BaseButton>
        </div>
      </section>

      <!-- Expandable Vault Spaces CRUD -->
      <section class="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-7">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-display text-base font-extrabold text-slate-950">Manage Vault Spaces</h2>
            <p class="text-xs text-slate-500">Create, rename, or remove custom spaces anytime.</p>
          </div>
          <span class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep">
            {{ spaces.length }} spaces
          </span>
        </div>

        <!-- Add New Space Inline Form -->
        <form class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end" @submit.prevent="handleAddSpace">
          <div class="flex-1">
            <BaseInput
              id="settings-new-space"
              v-model="newSpaceInput"
              label="New Space Name (e.g. Recipes, Receipts)"
              :icon="Hash"
            />
          </div>
          <BaseButton
            type="submit"
            variant="primary"
            size="md"
            class="w-full sm:w-auto"
            :disabled="!newSpaceInput.trim()"
          >
            <Plus class="h-4 w-4" />
            <span>Add</span>
          </BaseButton>
        </form>

        <!-- Space Rows with Inline Rename & Delete -->
        <div class="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
          <div
            v-for="space in spaces"
            :key="space"
            class="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div v-if="editingSpaceOld === space" class="flex flex-1 items-center gap-2">
              <input
                v-model="editingSpaceDraft"
                type="text"
                class="w-full max-w-xs rounded-lg border border-brand-indigo bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 focus:outline-none"
                @keyup.enter="confirmRenameSpace"
                @keyup.escape="editingSpaceOld = null"
              />
              <button
                type="button"
                aria-label="Save rename"
                class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-brand-indigo text-white hover:bg-brand-deep"
                @click="confirmRenameSpace"
              >
                <Check class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Cancel rename"
                class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800"
                @click="editingSpaceOld = null"
              >
                <X class="h-3.5 w-3.5" />
              </button>
            </div>

            <div v-else class="flex min-w-0 items-center gap-2.5">
              <Hash class="h-4 w-4 shrink-0 text-brand-indigo" />
              <span class="truncate text-sm font-bold text-slate-900">{{ space }}</span>
              <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                {{ countInSpace(space) }}
              </span>
            </div>

            <div v-if="editingSpaceOld !== space" class="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Rename space"
                class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-deep"
                @click="startRenameSpace(space)"
              >
                <Pencil class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Delete space"
                :disabled="spaces.length <= 1"
                class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                @click="handleDeleteSpace(space)"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- ==================== TAB 4: PLAN & CLOUD STORAGE UPGRADE ==================== -->
    <div v-else-if="activeTab === 'billing'" class="mt-6 space-y-5 sm:mt-7">
      <!-- Current Plan & Cloud Usage Meter -->
      <section
        data-tour="settings-billing"
        class="rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/55 via-white to-purple-50/40 p-5 shadow-2xs sm:p-7"
      >
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex items-center gap-3">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-deep to-brand-purple text-white shadow-sm">
              <Zap v-if="currentPlan.id === 'free'" class="h-5 w-5" />
              <Crown v-else class="h-5 w-5" />
            </span>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="font-display text-lg font-extrabold text-slate-950">
                  {{ currentPlan.name }}
                </h2>
                <span class="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold text-brand-deep">
                  Current Plan
                </span>
              </div>
              <p class="mt-0.5 text-xs text-slate-500">
                {{ currentPlan.quotaLabel }} Cloud Sync · {{ currentPlan.deviceLimitLabel }} · Unlimited local offline storage
              </p>
            </div>
          </div>

          <!-- Monthly / Yearly Switch -->
          <div class="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              class="cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition-all"
              :class="
                billingCycle === 'monthly'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-800'
              "
              @click="billingCycle = 'monthly'"
            >
              Monthly
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition-all"
              :class="
                billingCycle === 'yearly'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-800'
              "
              @click="billingCycle = 'yearly'"
            >
              Yearly (-17%)
            </button>
          </div>
        </div>

        <!-- Cloud Usage Progress Bar -->
        <div class="mt-5 rounded-2xl border border-slate-200/80 bg-white p-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="font-bold text-slate-800">Cloud Sync Storage Used</span>
            <span class="font-bold text-brand-deep">
              {{ cloudUsedMb }} MB of {{ currentPlan.quotaLabel }} ({{ cloudUsagePercent }}%)
            </span>
          </div>
          <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              class="h-full rounded-full bg-gradient-to-r from-brand-deep via-brand-azure to-brand-purple transition-all duration-300"
              :style="{ width: `${cloudUsagePercent}%` }"
            />
          </div>
          <p class="mt-2 flex items-start gap-1.5 text-[11px] text-slate-500">
            <Info class="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-indigo" />
            <span>
              Exceeding your cloud limit never locks your local captures — offline storage stays unlimited, while cloud sync pauses until you free space or upgrade.
            </span>
          </p>
        </div>
      </section>

      <!-- Upgrade / Switch Plan Cards -->
      <div class="grid gap-4 sm:grid-cols-3">
        <article
          v-for="plan in planList"
          :key="plan.id"
          class="flex flex-col justify-between rounded-3xl border bg-white p-5 transition-all"
          :class="
            currentPlanId === plan.id
              ? 'border-brand-indigo ring-2 ring-brand-indigo/15 shadow-sm'
              : 'border-slate-200/90 hover:border-slate-300'
          "
        >
          <div>
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-display text-base font-extrabold text-slate-950">{{ plan.name }}</h3>
              <span
                v-if="plan.id === 'plus'"
                class="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-brand-deep"
              >
                Best Value
              </span>
            </div>

            <div class="mt-3 flex items-baseline gap-1">
              <span class="font-display text-2xl font-extrabold text-slate-950">
                {{ billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice }}
              </span>
              <span class="text-[11px] font-semibold text-slate-400">/ month</span>
            </div>
            <p class="mt-0.5 min-h-[14px] text-[10px] font-semibold text-emerald-600">
              {{ billingCycle === 'yearly' && plan.yearlyNote ? plan.yearlyNote : '' }}
            </p>

            <div class="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
              <p class="inline-flex items-center gap-1.5 font-bold text-slate-800">
                <HardDrive class="h-3.5 w-3.5 text-brand-indigo" />
                <span>{{ plan.quotaLabel }} Cloud Sync</span>
              </p>
              <p class="text-[11px] text-slate-500">{{ plan.deviceLimitLabel }}</p>
            </div>
          </div>

          <div class="mt-5">
            <BaseButton
              :variant="currentPlanId === plan.id ? 'secondary' : plan.id === 'plus' ? 'primary' : 'secondary'"
              size="sm"
              full-width
              :sheen="plan.id === 'plus' && currentPlanId !== plan.id"
              :disabled="currentPlanId === plan.id"
              @click="handleSelectPlan(plan.id)"
            >
              <Check v-if="currentPlanId === plan.id" class="h-3.5 w-3.5 text-emerald-600" />
              <span class="relative">
                {{
                  currentPlanId === plan.id
                    ? 'Current Plan'
                    : plan.id === 'free'
                      ? 'Switch to Free'
                      : `Upgrade to ${plan.shortLabel}`
                }}
              </span>
            </BaseButton>
          </div>
        </article>
      </div>
    </div>

    <!-- ==================== TAB 5: DATA & STORAGE ==================== -->
    <div v-else class="mt-6 space-y-5 sm:mt-7">
      <section
        data-tour="settings-data"
        class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-7"
      >
        <h2 class="font-display text-base font-extrabold text-slate-950">Local Vault Summary</h2>

        <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p class="text-[11px] font-semibold text-slate-500">Memories</p>
            <p class="font-display mt-1 text-2xl font-extrabold text-slate-950">{{ memories.length }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p class="text-[11px] font-semibold text-slate-500">Collections</p>
            <p class="font-display mt-1 text-2xl font-extrabold text-slate-950">{{ collections.length }}</p>
          </div>
          <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p class="text-[11px] font-semibold text-slate-500">Spaces</p>
            <p class="font-display mt-1 text-2xl font-extrabold text-slate-950">{{ spaces.length }}</p>
          </div>
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <div>
            <p class="text-sm font-bold text-slate-900">Export Vault Backup (JSON)</p>
            <p class="text-xs text-slate-500">Download a portable copy of your memories, spaces, and collections.</p>
          </div>
          <BaseButton variant="secondary" size="sm" @click="exportVaultJson">
            <Download class="h-3.5 w-3.5 text-brand-indigo" />
            <span>Export JSON</span>
          </BaseButton>
        </div>

        <div class="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <div>
            <p class="text-sm font-bold text-rose-700">Clear Cached Local Preferences</p>
            <p class="text-xs text-slate-500">Removes saved browser onboarding data without deleting your session.</p>
          </div>
          <BaseButton
            variant="secondary"
            size="sm"
            class="hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
            @click="clearLocalPreferences"
          >
            <Trash2 class="h-3.5 w-3.5" />
            <span>Clear Cache</span>
          </BaseButton>
        </div>
      </section>
    </div>

    <!-- Transient Save Toast -->
    <div
      v-if="toastMessage"
      role="status"
      class="fixed right-5 bottom-5 z-50 inline-flex items-center gap-2 rounded-2xl border border-indigo-200/80 bg-white/95 px-4 py-2.5 text-xs font-bold text-brand-deep shadow-lg backdrop-blur-md"
    >
      <CheckCircle2 class="h-4 w-4 text-emerald-500" />
      <span>{{ toastMessage }}</span>
    </div>
  </div>
</template>
