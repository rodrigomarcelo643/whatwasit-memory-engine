<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  BellRing,
  Camera,
  Check,
  Cloud,
  CreditCard,
  Crown,
  DoorOpen,
  Download,
  FileText,
  FolderSearch,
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
  Scissors,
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
import LogoutConfirmModal from '@/components/dashboard/LogoutConfirmModal.vue'
import { VAULT_PLANS, type VaultPlanId, useVaultStore } from '@/composables/useVaultStore'
import { useDesktopCapture } from '@/composables/useDesktopCapture'
import { useLocalVaultFolder } from '@/composables/useLocalVaultFolder'
import { usePwaInstall } from '@/composables/usePwaInstall'
import { useToast } from '@/composables/useToast'
import { api, API_BASE_URL, ApiError, getAuthToken, USE_BACKEND } from '@/services/api'

const {
  userName,
  userEmail,
  isGuestMode,
  hasPassword,
  vaultLockEnabled,
  hasVaultLockPassword,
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
  saveVaultLockSetting,
  openCloudAuthModal,
  addSpace,
  renameSpace,
  deleteSpace,
  logout,
} = useVaultStore()

const isLogoutModalOpen = ref(false)

async function confirmSettingsLogout() {
  isLogoutModalOpen.value = false
  try {
    sessionStorage.removeItem('whatwasit_vault_unlocked_session')
  } catch {
    // Ignore
  }
  await logout()
  router.push('/')
}

const {
  isSupported: isLocalFolderSupported,
  isConnected: isLocalFolderConnected,
  needsPermissionResume: localFolderNeedsResume,
  folderName: localFolderName,
  isSyncingFolder: isSyncingLocalFolder,
  lastSyncedAt: localFolderLastSynced,
  syncedFileCount: localFolderFileCount,
  folderError: localFolderError,
  connectLocalVaultFolder,
  resumeLocalVaultFolder,
  syncAllToLocalFolder,
  disconnectLocalVaultFolder,
} = useLocalVaultFolder()

async function handleResumeLocalVaultFolder() {
  const ok = await resumeLocalVaultFolder(spaces.value, memories.value)
  if (ok) {
    showToast(`Resumed "${localFolderName.value}" (${localFolderFileCount.value} organized files)`)
  }
}

async function handleConnectLocalVaultFolder() {
  const ok = await connectLocalVaultFolder(spaces.value, memories.value)
  if (ok) {
    showToast(`Organized ${localFolderFileCount.value} vault files into "${localFolderName.value}"`)
  }
}

async function handleSyncLocalVaultFolderNow() {
  const ok = await syncAllToLocalFolder(spaces.value, memories.value)
  if (ok) {
    showToast(`Synced ${localFolderFileCount.value} organized files to "${localFolderName.value}"`)
  }
}

function handleDisconnectLocalVaultFolder() {
  disconnectLocalVaultFolder()
  showToast('Disconnected local computer Vault folder')
}

const {
  canInstall: canInstallPwa,
  isInstalled: isPwaInstalled,
  triggerInstall: triggerPwaInstall,
} = usePwaInstall()

async function handleInstallDesktopPwa() {
  const result = await triggerPwaInstall()
  if (result === 'accepted') {
    showToast('WhatWasIT? installed as a Desktop App!')
  } else if (result === 'unavailable') {
    showToast(
      'Use your browser address bar Install icon (or Chrome Menu -> Cast, save, and share -> Install page as app)',
    )
  }
}

const {
  clipboardWatchEnabled,
  clipboardPermission,
  notificationPermission,
  lastWatcherError,
  isClipboardReadSupported,
  enableClipboardWatch,
  disableClipboardWatch,
  requestOsNotificationPermission,
} = useDesktopCapture()

const DESKTOP_APPS_KEY = 'whatwasit_authorized_desktop_apps'

function loadAuthorizedDesktopApps(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(DESKTOP_APPS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        snippingTool: Boolean(parsed.snippingTool),
        shareX: Boolean(parsed.shareX),
      }
    }
  } catch {
    // Ignore
  }
  return { snippingTool: false, shareX: false }
}

function saveAuthorizedDesktopApps(state: Record<string, boolean>) {
  try {
    localStorage.setItem(DESKTOP_APPS_KEY, JSON.stringify(state))
  } catch {
    // Ignore
  }
}

const authorizedDesktopApps = ref<Record<string, boolean>>(loadAuthorizedDesktopApps())

function toggleDesktopAppAuth(appKey: 'snippingTool' | 'shareX', appLabel: string) {
  authorizedDesktopApps.value[appKey] = !authorizedDesktopApps.value[appKey]
  saveAuthorizedDesktopApps(authorizedDesktopApps.value)
  showToast(
    authorizedDesktopApps.value[appKey]
      ? `${appLabel} authorized for Vault Capture`
      : `${appLabel} access revoked`,
  )
}

function downloadCompanionBridgeLauncher() {
  const token = getAuthToken() || 'PASTE_YOUR_TOKEN_HERE'
  const space = spaces.value[0] || 'Personal'
  const script = [
    '# WhatWasIT? Authorized Windows Apps Launcher (Snipping Tool, PrtScn, ShareX, Greenshot)',
    `$ApiUrl = "${API_BASE_URL}"`,
    `$Token = "${token}"`,
    `$DefaultSpace = "${space}"`,
    '& "C:\\xampp\\htdocs\\whatwasit-app\\desktop-bridge\\whatwasit-bridge.ps1" -ApiUrl $ApiUrl -Token $Token -DefaultSpace $DefaultSpace',
  ].join('\r\n')

  const blob = new Blob([script], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'connect-whatwasit-apps.ps1'
  a.click()
  URL.revokeObjectURL(url)

  authorizedDesktopApps.value.snippingTool = true
  authorizedDesktopApps.value.shareX = true
  saveAuthorizedDesktopApps(authorizedDesktopApps.value)
  showToast('Downloaded connect-whatwasit-apps.ps1 — right-click -> Run with PowerShell')
}

async function copyCompanionCommand() {
  const token = getAuthToken() || 'SIGN_IN_FIRST'
  const space = spaces.value[0] || 'Personal'
  const cmd = `powershell -ExecutionPolicy Bypass -File "C:\\xampp\\htdocs\\whatwasit-app\\desktop-bridge\\whatwasit-bridge.ps1" -ApiUrl "${API_BASE_URL}" -Token "${token}" -DefaultSpace "${space}"`
  try {
    await navigator.clipboard.writeText(cmd)
    authorizedDesktopApps.value.snippingTool = true
    saveAuthorizedDesktopApps(authorizedDesktopApps.value)
    showToast('Copied PowerShell companion command — paste in Terminal to connect installed apps')
  } catch {
    showToast('Unable to copy automatically — use Download Launcher instead')
  }
}

async function handleToggleClipboardWatch() {
  if (clipboardWatchEnabled.value) {
    disableClipboardWatch()
    showToast('Snipping Tool clipboard auto-detector paused')
  } else {
    const ok = await enableClipboardWatch()
    if (ok) {
      showToast('Snipping Tool clipboard detector enabled (Read-Only)')
    }
  }
}

async function handleEnableOsNotifications() {
  const ok = await requestOsNotificationPermission()
  if (ok) {
    showToast('OS Desktop Notifications enabled for background captures')
  }
}

const VALID_TABS = ['profile', 'security', 'vault', 'billing', 'data']
const ACCOUNT_REQUIRED_TABS = new Set(['profile', 'security', 'billing'])
const route = useRoute()
const router = useRouter()
const activeTab = ref<string>(
  typeof route.query.tab === 'string' && VALID_TABS.includes(route.query.tab)
    ? route.query.tab
    : isGuestMode.value
      ? 'vault'
      : 'profile',
)

const isCurrentTabLockedForGuest = computed(
  () => isGuestMode.value && ACCOUNT_REQUIRED_TABS.has(activeTab.value),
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
  if (planId === 'free') {
    upgradePlan(planId)
    showToast(
      `Switched to ${VAULT_PLANS[planId].name} (${VAULT_PLANS[planId].quotaLabel} Cloud Sync)`,
    )
    return
  }
  router.push({
    path: '/checkout',
    query: { plan: planId, billing: billingCycle.value },
  })
}

const toast = useToast()

const settingsTabs: BaseTabItem[] = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'vault', label: 'Vault & Spaces', icon: SlidersHorizontal },
  { id: 'billing', label: 'Plan & Cloud', icon: CreditCard },
  { id: 'data', label: 'Data & Storage', icon: HardDrive },
]

function showToast(msg: string, variant: 'success' | 'error' | 'warning' | 'info' = 'success') {
  toast.showToast(msg, variant)
}

// ==================== 1. PROFILE CRUD ====================
const avatarInputRef = ref<HTMLInputElement | null>(null)
const draftName = ref(userName.value)
const draftEmail = ref(userEmail.value)
const draftBio = ref(userBio.value)
const draftAvatar = ref<string | null>(userAvatar.value)

watch([userName, userEmail, userBio, userAvatar], ([n, e, b, a]) => {
  if (!isProfileDirty.value) {
    draftName.value = n
    draftEmail.value = e
    draftBio.value = b
    draftAvatar.value = a
  }
})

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
const currentVaultLockDraft = ref('')
const vaultLockDraft = ref('')
const confirmVaultLockDraft = ref('')
const vaultLockError = ref<string | null>(null)
const isSavingVaultLock = ref(false)
const showVaultLockForm = ref(false)

const vaultLockConfirmError = computed(() =>
  confirmVaultLockDraft.value.length > 0 && confirmVaultLockDraft.value !== vaultLockDraft.value
    ? 'Vault MPINs do not match.'
    : null,
)

const vaultLockMatches = computed(
  () =>
    vaultLockDraft.value.replace(/\D/g, '').length === 4 &&
    confirmVaultLockDraft.value === vaultLockDraft.value,
)

function closeVaultLockForm() {
  showVaultLockForm.value = false
  currentVaultLockDraft.value = ''
  vaultLockDraft.value = ''
  confirmVaultLockDraft.value = ''
  vaultLockError.value = null
}

async function handleToggleVaultLock() {
  vaultLockError.value = null
  if (vaultLockEnabled.value) {
    isSavingVaultLock.value = true
    try {
      await saveVaultLockSetting(false)
      showVaultLockForm.value = false
      showToast('Vault Lock disabled', 'info')
    } catch (err) {
      vaultLockError.value = err instanceof ApiError ? err.message : 'Unable to disable Vault Lock.'
    } finally {
      isSavingVaultLock.value = false
    }
    return
  }

  // Enabling: if a vault password is already stored in DB, enable right away; otherwise ask to set one
  if (hasVaultLockPassword.value) {
    isSavingVaultLock.value = true
    try {
      await saveVaultLockSetting(true)
      showToast('Vault Lock enabled', 'success')
    } catch (err) {
      vaultLockError.value = err instanceof ApiError ? err.message : 'Unable to enable Vault Lock.'
    } finally {
      isSavingVaultLock.value = false
    }
  } else {
    showVaultLockForm.value = true
  }
}

async function handleSaveVaultLockPassword() {
  vaultLockError.value = null
  const currentPw = currentVaultLockDraft.value.replace(/\D/g, '').slice(0, 4)
  const pw = vaultLockDraft.value.replace(/\D/g, '').slice(0, 4)
  const confirmPw = confirmVaultLockDraft.value.replace(/\D/g, '').slice(0, 4)

  if (hasVaultLockPassword.value && currentPw.length !== 4) {
    vaultLockError.value = 'Enter your current 4-digit Vault MPIN first.'
    return
  }
  if (pw.length !== 4) {
    vaultLockError.value = 'Enter a 4-digit numeric Vault MPIN (e.g. 1234).'
    return
  }
  if (pw !== confirmPw) {
    vaultLockError.value = 'New Vault MPIN and confirmation do not match.'
    return
  }

  isSavingVaultLock.value = true
  try {
    await saveVaultLockSetting(true, pw, hasVaultLockPassword.value ? currentPw : undefined)
    closeVaultLockForm()
    showToast(hasVaultLockPassword.value ? 'Vault MPIN updated' : 'Vault MPIN enabled', 'success')
  } catch (err) {
    vaultLockError.value = err instanceof ApiError ? err.message : 'Could not save Vault MPIN.'
  } finally {
    isSavingVaultLock.value = false
  }
}

watch(primaryDevice, (val) => {
  updateProfile({ primaryDevice: val })
})

watch(resurfacingFrequency, (val) => {
  updateProfile({ resurfacingFrequency: val })
})

const passwordChecks = computed(() => [
  { id: 'length', label: 'At least 8 characters', passed: newPassword.value.length >= 8 },
  { id: 'upper', label: '1 uppercase letter (A-Z)', passed: /[A-Z]/.test(newPassword.value) },
  { id: 'lower', label: '1 lowercase letter (a-z)', passed: /[a-z]/.test(newPassword.value) },
  {
    id: 'special',
    label: '1 special character (!@#$...)',
    passed: /[^A-Za-z0-9]/.test(newPassword.value),
  },
])

const passedCheckCount = computed(() => passwordChecks.value.filter((c) => c.passed).length)

const isPasswordValid = computed(() => passedCheckCount.value === passwordChecks.value.length)

const passwordStrength = computed(() => {
  if (!newPassword.value)
    return { label: '', barClass: 'bg-slate-200', textClass: 'text-slate-400' }
  if (passedCheckCount.value <= 1)
    return { label: 'Weak', barClass: 'bg-rose-500', textClass: 'text-rose-600' }
  if (passedCheckCount.value === 2)
    return { label: 'Fair', barClass: 'bg-amber-500', textClass: 'text-amber-600' }
  if (passedCheckCount.value === 3)
    return { label: 'Good', barClass: 'bg-blue-500', textClass: 'text-brand-blue' }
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

async function handleChangePassword() {
  passwordError.value = null
  if (hasPassword.value && !currentPassword.value.trim()) {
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

  const wasUnset = !hasPassword.value

  if (USE_BACKEND && getAuthToken()) {
    try {
      await api.changePassword({
        currentPassword: hasPassword.value ? currentPassword.value : '',
        newPassword: newPassword.value,
      })
      hasPassword.value = true
    } catch (err) {
      passwordError.value = err instanceof ApiError ? err.message : 'Unable to update password.'
      return
    }
  } else {
    hasPassword.value = true
  }

  currentPassword.value = ''
  newPassword.value = ''
  confirmPassword.value = ''
  showToast(wasUnset ? 'Account password set successfully' : 'Password updated successfully')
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
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2 text-brand-indigo">
          <Settings class="h-4.5 w-4.5" />
          <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
            Settings
          </h1>
        </div>

        <BaseButton
          variant="secondary"
          size="sm"
          class="!border-rose-200/80 !text-rose-600 hover:!bg-rose-50"
          @click="isLogoutModalOpen = true"
        >
          <DoorOpen class="h-4 w-4" />
          <span>Log Out</span>
        </BaseButton>
      </div>
      <div data-tour="settings-tabs" class="-mx-1 mt-4 overflow-x-auto px-1 pb-0.5">
        <BaseTabs v-model="activeTab" :tabs="settingsTabs" class="min-w-max" />
      </div>
    </div>

    <!-- ==================== GUEST SIGN-IN REQUIRED GATE (Profile / Security / Plan & Cloud) ==================== -->
    <section
      v-if="isCurrentTabLockedForGuest"
      class="mt-6 rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-2xs sm:mt-7 sm:p-12"
    >
      <div
        class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-brand-indigo ring-1 ring-indigo-200/80"
      >
        <Lock class="h-7 w-7" />
      </div>
      <h2 class="font-display mt-4 text-xl font-extrabold text-slate-950">Sign In Required</h2>
      <p class="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
        You're currently using <strong class="text-slate-700">Offline Guest Mode</strong>. Sign in
        or create a verified account to manage your Profile, Security &amp; Vault MPIN, and Cloud
        Plan.
      </p>
      <p class="mt-2 text-[11px] font-medium text-slate-400">
        Local setup options in <strong>Vault &amp; Spaces</strong> and
        <strong>Data &amp; Storage</strong> remain fully available offline.
      </p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
        <BaseButton variant="primary" size="md" sheen @click="openCloudAuthModal">
          <UserRound class="relative h-4 w-4" />
          <span class="relative">Sign In</span>
        </BaseButton>
        <BaseButton variant="secondary" size="md" @click="router.push('/signup')">
          <span>Create Account</span>
        </BaseButton>
      </div>
    </section>

    <!-- ==================== TAB 1: PROFILE CRUD ==================== -->
    <section
      v-else-if="activeTab === 'profile'"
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
          <div
            class="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-deep to-brand-purple shadow-sm"
          >
            <img
              v-if="draftAvatar"
              :src="draftAvatar"
              :alt="draftName"
              referrerpolicy="no-referrer"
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
          <BaseButton v-if="isProfileDirty" variant="ghost" size="md" @click="resetProfileDraft">
            <RotateCcw class="h-3.5 w-3.5" />
            <span>Discard</span>
          </BaseButton>
          <BaseButton type="submit" variant="primary" size="md" sheen :disabled="!isProfileDirty">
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
          <span
            class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-brand-indigo"
          >
            <KeyRound class="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 class="font-display text-base font-extrabold text-slate-950">
              {{ hasPassword ? 'Change Password' : 'Set Account Password' }}
            </h2>
            <p class="text-xs text-slate-500">
              {{
                hasPassword
                  ? 'Update your password to keep your synced Vault secure.'
                  : 'You signed in with Google and have not set a password yet. Create one below so you can also sign in with email & password.'
              }}
            </p>
          </div>
        </div>

        <div
          v-if="!hasPassword"
          class="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs font-semibold text-amber-800"
        >
          Google Account · No password set yet — no current password is required.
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
            v-if="hasPassword"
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
                    rule.passed ? 'bg-emerald-500 text-white' : 'border border-slate-300 bg-white'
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
        <div
          class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5"
        >
          <div class="flex items-center gap-3">
            <span
              class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
            >
              <Monitor class="h-4.5 w-4.5" />
            </span>
            <div>
              <p class="text-sm font-bold text-slate-900">Active Session · This Device</p>
              <p class="text-xs text-slate-500">Signed in locally as {{ userEmail }}</p>
            </div>
          </div>
          <span
            class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700"
          >
            Active Now
          </span>
        </div>

        <div class="mt-5">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <span
                class="flex h-9 w-9 items-center justify-center rounded-xl"
                :class="
                  vaultLockEnabled
                    ? 'bg-indigo-50 text-brand-indigo'
                    : 'bg-slate-100 text-slate-600'
                "
              >
                <Lock class="h-4.5 w-4.5" />
              </span>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-sm font-bold text-slate-900">Vault Lock Password</p>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    :class="
                      vaultLockEnabled
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    "
                  >
                    {{ vaultLockEnabled ? 'Active' : 'Disabled' }}
                  </span>
                </div>
                <p class="text-xs text-slate-500">
                  Protect your Vault with a 4-digit MPIN whenever you open a new session.
                </p>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <BaseButton
                v-if="hasVaultLockPassword"
                variant="secondary"
                size="sm"
                @click="showVaultLockForm = true"
              >
                Update MPIN
              </BaseButton>
              <button
                type="button"
                role="switch"
                :aria-checked="vaultLockEnabled"
                :disabled="isSavingVaultLock"
                class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 disabled:opacity-60"
                :class="vaultLockEnabled ? 'bg-brand-indigo' : 'bg-slate-200'"
                @click="handleToggleVaultLock"
              >
                <span
                  class="pointer-events-none inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform duration-200"
                  :class="vaultLockEnabled ? 'translate-x-5.5' : 'translate-x-0.5'"
                />
              </button>
            </div>
          </div>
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

        <div
          class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5"
        >
          <div class="flex items-center gap-3">
            <span
              class="flex h-9 w-9 items-center justify-center rounded-xl"
              :class="
                isOfflineMode ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
              "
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

          <div class="flex items-center gap-2.5">
            <span
              class="text-xs font-bold"
              :class="isOfflineMode ? 'text-amber-700' : 'text-emerald-700'"
            >
              {{ isOfflineMode ? 'OFF' : 'ON' }}
            </span>
            <button
              type="button"
              role="switch"
              :aria-checked="!isOfflineMode"
              :aria-label="isOfflineMode ? 'Enable Cloud Sync' : 'Disable Cloud Sync'"
              class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200"
              :class="!isOfflineMode ? 'bg-emerald-500' : 'bg-slate-200'"
              @click="toggleOfflineMode"
            >
              <span
                class="pointer-events-none inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform duration-200"
                :class="!isOfflineMode ? 'translate-x-5.5' : 'translate-x-0.5'"
              />
            </button>
          </div>
        </div>
      </section>

      <!-- Connected & Authorized Installed Desktop Apps -->
      <section class="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-7">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="font-display text-base font-extrabold text-slate-950">
              Connected &amp; Authorized Desktop Apps
            </h2>
            <p class="mt-0.5 text-xs text-slate-500">
              Authorize installed OS screenshot apps (Windows Snipping Tool, ShareX, Greenshot) to
              send captures directly to your Vault — even when the browser is closed.
            </p>
          </div>
          <span
            class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-brand-deep"
          >
            <ShieldCheck class="h-3.5 w-3.5 text-brand-indigo" />
            Scoped Capture Access
          </span>
        </div>

        <div
          v-if="lastWatcherError"
          role="alert"
          class="mt-4 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs font-semibold text-amber-800"
        >
          {{ lastWatcherError }}
        </div>

        <div class="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
          <!-- Installable Desktop App (PWA) -->
          <div class="flex flex-wrap items-center justify-between gap-4 bg-indigo-50/35 p-4">
            <div class="flex items-start gap-3">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-indigo text-white"
              >
                <Monitor class="h-4.5 w-4.5" />
              </span>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-sm font-bold text-slate-900">WhatWasIT? Desktop App (PWA)</p>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    :class="
                      isPwaInstalled
                        ? 'bg-emerald-50 text-emerald-700'
                        : canInstallPwa
                          ? 'bg-indigo-100 text-brand-deep'
                          : 'bg-slate-100 text-slate-600'
                    "
                  >
                    {{
                      isPwaInstalled
                        ? 'Installed'
                        : canInstallPwa
                          ? 'Ready to Install'
                          : 'Desktop & Mobile'
                    }}
                  </span>
                </div>
                <p class="mt-0.5 text-xs text-slate-500">
                  Install WhatWasIT? onto your Windows taskbar/desktop as a standalone app with OS
                  Share Target support.
                </p>
              </div>
            </div>

            <BaseButton
              v-if="!isPwaInstalled"
              variant="primary"
              size="sm"
              sheen
              @click="handleInstallDesktopPwa"
            >
              <Download class="relative h-3.5 w-3.5" />
              <span class="relative">Install App</span>
            </BaseButton>
            <span
              v-else
              class="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700"
            >
              Installed
            </span>
          </div>

          <!-- Installed App 1: Windows Snipping Tool & PrintScreen (OS Companion Bridge) -->
          <div class="flex flex-wrap items-center justify-between gap-4 p-4">
            <div class="flex items-start gap-3">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-brand-indigo"
              >
                <Scissors class="h-4.5 w-4.5" />
              </span>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-sm font-bold text-slate-900">
                    Windows Snipping Tool &amp; PrintScreen
                  </p>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    :class="
                      authorizedDesktopApps.snippingTool
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    "
                  >
                    {{
                      authorizedDesktopApps.snippingTool
                        ? 'Authorized · OS Bridge'
                        : 'Not Connected'
                    }}
                  </span>
                </div>
                <p class="mt-0.5 text-xs text-slate-500">
                  Captures <strong class="text-slate-700">Win+Shift+S</strong> &amp;
                  <strong class="text-slate-700">PrtScn</strong> across your entire OS, auto-detects
                  the active app (TikTok, FB, IG, Chrome), and saves directly to your Vault.
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <BaseButton variant="secondary" size="sm" @click="copyCompanionCommand">
                Copy Launch Command
              </BaseButton>
              <BaseButton
                variant="primary"
                size="sm"
                sheen
                @click="downloadCompanionBridgeLauncher"
              >
                <Download class="relative h-3.5 w-3.5" />
                <span class="relative">Authorize &amp; Download</span>
              </BaseButton>
            </div>
          </div>

          <!-- Installed App 2: ShareX / Greenshot / Lightshot -->
          <div class="flex flex-wrap items-center justify-between gap-4 p-4">
            <div class="flex items-start gap-3">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700"
              >
                <FolderSearch class="h-4.5 w-4.5" />
              </span>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-sm font-bold text-slate-900">ShareX / Greenshot / Lightshot</p>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    :class="
                      authorizedDesktopApps.shareX
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    "
                  >
                    {{
                      authorizedDesktopApps.shareX
                        ? 'Authorized · Capture Only'
                        : 'Ready to Authorize'
                    }}
                  </span>
                </div>
                <p class="mt-0.5 text-xs text-slate-500">
                  Uses the same authorized Windows Companion Bridge — any snip copied by ShareX,
                  Greenshot, or Lightshot is tagged and stored automatically.
                </p>
              </div>
            </div>

            <BaseButton
              :variant="authorizedDesktopApps.shareX ? 'secondary' : 'primary'"
              size="sm"
              @click="toggleDesktopAppAuth('shareX', 'ShareX / Greenshot')"
            >
              {{ authorizedDesktopApps.shareX ? 'Revoke Access' : 'Authorize App' }}
            </BaseButton>
          </div>

          <!-- Browser-Level Clipboard & OS Notification Permissions -->
          <div class="flex flex-wrap items-center justify-between gap-4 bg-slate-50/60 p-4">
            <div class="flex items-start gap-3">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700"
              >
                <BellRing class="h-4.5 w-4.5" />
              </span>
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <p class="text-sm font-bold text-slate-900">
                    Browser Clipboard &amp; OS Notifications
                  </p>
                  <span
                    class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                    :class="
                      clipboardWatchEnabled && clipboardPermission === 'granted'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    "
                  >
                    {{
                      clipboardWatchEnabled && clipboardPermission === 'granted'
                        ? 'Clipboard Active'
                        : 'Optional · No Script Needed'
                    }}
                  </span>
                </div>
                <p class="mt-0.5 text-xs text-slate-500">
                  Lightweight browser-only mode: detects snips when you switch back to WhatWasIT?
                  and triggers native desktop notifications.
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <BaseButton
                v-if="notificationPermission !== 'granted'"
                variant="secondary"
                size="sm"
                :disabled="notificationPermission === 'unsupported'"
                @click="handleEnableOsNotifications"
              >
                Enable OS Alerts
              </BaseButton>
              <BaseButton
                :variant="clipboardWatchEnabled ? 'secondary' : 'primary'"
                size="sm"
                :disabled="!isClipboardReadSupported"
                @click="handleToggleClipboardWatch"
              >
                {{ clipboardWatchEnabled ? 'Pause Clipboard' : 'Authorize Clipboard' }}
              </BaseButton>
            </div>
          </div>
        </div>
      </section>

      <!-- Expandable Vault Spaces CRUD -->
      <section class="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xs sm:p-7">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-display text-base font-extrabold text-slate-950">
              Manage Vault Spaces
            </h2>
            <p class="text-xs text-slate-500">Create, rename, or remove custom spaces anytime.</p>
          </div>
          <span
            class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep"
          >
            {{ spaces.length }} spaces
          </span>
        </div>

        <!-- Add New Space Inline Form -->
        <form
          class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
          @submit.prevent="handleAddSpace"
        >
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
              <span
                class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500"
              >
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
            <span
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-deep to-brand-purple text-white shadow-sm"
            >
              <Zap v-if="currentPlan.id === 'free'" class="h-5 w-5" />
              <Crown v-else class="h-5 w-5" />
            </span>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="font-display text-lg font-extrabold text-slate-950">
                  {{ currentPlan.name }}
                </h2>
                <span
                  class="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold text-brand-deep"
                >
                  Current Plan
                </span>
              </div>
              <p class="mt-0.5 text-xs text-slate-500">
                {{ currentPlan.quotaLabel }} Cloud Sync · {{ currentPlan.deviceLimitLabel }} ·
                Unlimited local offline storage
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
              Exceeding your cloud limit never locks your local captures — offline storage stays
              unlimited, while cloud sync pauses until you free space or upgrade.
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

            <div class="mt-3.5 space-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
              <div class="flex items-center justify-between gap-2">
                <p class="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <HardDrive class="h-3.5 w-3.5 text-brand-indigo" />
                  <span>{{ plan.quotaLabel }} Cloud Sync</span>
                </p>
                <span class="text-[10px] font-semibold text-slate-400">{{
                  plan.deviceLimitLabel
                }}</span>
              </div>

              <ul class="space-y-1.5 pt-1">
                <li
                  v-for="feat in plan.features"
                  :key="feat"
                  class="flex items-start gap-2 text-[11px] leading-snug text-slate-600"
                >
                  <Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{{ feat }}</span>
                </li>
              </ul>
            </div>
          </div>

          <div class="mt-5">
            <BaseButton
              :variant="
                currentPlanId === plan.id
                  ? 'secondary'
                  : plan.id === 'plus'
                    ? 'primary'
                    : 'secondary'
              "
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
      <!-- Offline-First Organized Computer Vault Folder -->
      <section class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-7">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-display text-base font-extrabold text-slate-950">
                Local Computer Vault Folder
              </h2>
              <span
                class="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                :class="
                  isLocalFolderConnected
                    ? 'bg-emerald-50 text-emerald-700'
                    : localFolderNeedsResume
                      ? 'bg-indigo-50 text-brand-deep'
                      : 'bg-amber-50 text-amber-700'
                "
              >
                {{
                  isLocalFolderConnected
                    ? `Connected · ${localFolderName}`
                    : localFolderNeedsResume
                      ? `Linked · ${localFolderName}`
                      : 'Offline-First · Not Linked'
                }}
              </span>
            </div>
            <p class="mt-1 text-xs text-slate-500">
              Connect a folder on your computer so every Vault Space (<strong
                class="text-slate-700"
                >{{ spaces.slice(0, 3).join(', ') }}</strong
              >...) is automatically mirrored into clean local folders — completely offline even
              while Cloud Sync is OFF.
            </p>
          </div>
        </div>

        <div
          v-if="localFolderError"
          role="alert"
          class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
        >
          {{ localFolderError }}
        </div>

        <!-- Visual Organized Folder Preview -->
        <div
          class="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 font-mono text-[11px] leading-relaxed text-slate-600"
        >
          <p class="font-bold text-slate-800">📁 {{ localFolderName || 'WhatWasIT-Vault' }}/</p>
          <p v-for="(sp, idx) in spaces.slice(0, 3)" :key="sp" class="pl-4 text-slate-600">
            {{ idx === Math.min(spaces.length, 3) - 1 ? '└──' : '├──' }} 📁 {{ sp }}/
            <span class="text-slate-400">(organized images &amp; notes)</span>
          </p>
        </div>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p v-if="isLocalFolderConnected" class="text-xs font-medium text-emerald-700">
            ✓ {{ localFolderFileCount }} organized files saved locally{{
              localFolderLastSynced ? ` · Last synced ${localFolderLastSynced}` : ''
            }}
          </p>
          <p v-else-if="localFolderNeedsResume" class="text-xs font-medium text-brand-deep">
            Folder "{{ localFolderName }}" is remembered — click Resume Access to continue
            auto-saving after refresh.
          </p>
          <p v-else class="text-xs text-slate-500">
            New captures &amp; edits will auto-save directly into their matching Space folder on
            your PC.
          </p>

          <div class="flex flex-wrap items-center gap-2">
            <template v-if="isLocalFolderConnected">
              <BaseButton
                variant="secondary"
                size="sm"
                :loading="isSyncingLocalFolder"
                @click="handleSyncLocalVaultFolderNow"
              >
                <RotateCcw class="h-3.5 w-3.5" />
                <span>{{ isSyncingLocalFolder ? 'Organizing...' : 'Sync Folder Now' }}</span>
              </BaseButton>
              <BaseButton variant="secondary" size="sm" @click="handleDisconnectLocalVaultFolder">
                Disconnect
              </BaseButton>
            </template>
            <template v-else-if="localFolderNeedsResume">
              <BaseButton
                variant="primary"
                size="sm"
                sheen
                :loading="isSyncingLocalFolder"
                @click="handleResumeLocalVaultFolder"
              >
                <FolderSearch class="relative h-3.5 w-3.5" />
                <span class="relative">Resume Access</span>
              </BaseButton>
              <BaseButton variant="secondary" size="sm" @click="handleDisconnectLocalVaultFolder">
                Unlink
              </BaseButton>
            </template>
            <BaseButton
              v-else
              variant="primary"
              size="sm"
              sheen
              :disabled="!isLocalFolderSupported"
              :loading="isSyncingLocalFolder"
              @click="handleConnectLocalVaultFolder"
            >
              <FolderSearch class="relative h-3.5 w-3.5" />
              <span class="relative">{{
                isSyncingLocalFolder ? 'Organizing...' : 'Connect Computer Folder'
              }}</span>
            </BaseButton>
          </div>
        </div>
      </section>

      <section
        data-tour="settings-data"
        class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-7"
      >
        <h2 class="font-display text-base font-extrabold text-slate-950">Local Vault Summary</h2>

        <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p class="text-[11px] font-semibold text-slate-500">Memories</p>
            <p class="font-display mt-1 text-2xl font-extrabold text-slate-950">
              {{ memories.length }}
            </p>
          </div>
          <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p class="text-[11px] font-semibold text-slate-500">Collections</p>
            <p class="font-display mt-1 text-2xl font-extrabold text-slate-950">
              {{ collections.length }}
            </p>
          </div>
          <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p class="text-[11px] font-semibold text-slate-500">Spaces</p>
            <p class="font-display mt-1 text-2xl font-extrabold text-slate-950">
              {{ spaces.length }}
            </p>
          </div>
        </div>

        <div
          class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5"
        >
          <div>
            <p class="text-sm font-bold text-slate-900">Export Vault Backup (JSON)</p>
            <p class="text-xs text-slate-500">
              Download a portable copy of your memories, spaces, and collections.
            </p>
          </div>
          <BaseButton variant="secondary" size="sm" @click="exportVaultJson">
            <Download class="h-3.5 w-3.5 text-brand-indigo" />
            <span>Export JSON</span>
          </BaseButton>
        </div>

        <div
          class="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5"
        >
          <div>
            <p class="text-sm font-bold text-rose-700">Clear Cached Local Preferences</p>
            <p class="text-xs text-slate-500">
              Removes saved browser onboarding data without deleting your session.
            </p>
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

    <!-- Vault MPIN Create / Update Modal -->
    <Teleport to="body">
      <div
        v-if="showVaultLockForm"
        class="fixed inset-0 z-[95] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vault-mpin-modal-title"
      >
        <div class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" @click="closeVaultLockForm" />

        <div
          class="relative z-10 w-full max-w-[440px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_28px_70px_-18px_rgba(15,23,42,0.45)]"
        >
          <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />

          <button
            type="button"
            aria-label="Close Vault MPIN dialog"
            class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            @click="closeVaultLockForm"
          >
            <X class="h-4 w-4" />
          </button>

          <div class="p-6 sm:p-7">
            <div class="flex items-center gap-3">
              <span
                class="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-deep to-brand-purple text-white shadow-sm"
              >
                <Lock class="h-5 w-5" />
              </span>
              <div>
                <h2
                  id="vault-mpin-modal-title"
                  class="font-display text-lg font-extrabold text-slate-950"
                >
                  {{ hasVaultLockPassword ? 'Update Vault MPIN' : 'Set Vault MPIN' }}
                </h2>
                <p class="text-xs text-slate-500">
                  {{
                    hasVaultLockPassword
                      ? 'Verify your current 4-digit MPIN before setting a new one.'
                      : 'Create and confirm a 4-digit MPIN to lock your Vault.'
                  }}
                </p>
              </div>
            </div>

            <div
              v-if="vaultLockError"
              role="alert"
              class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
            >
              {{ vaultLockError }}
            </div>

            <form class="mt-6 space-y-5" @submit.prevent="handleSaveVaultLockPassword">
              <BaseInput
                v-if="hasVaultLockPassword"
                id="sec-vault-lock-current"
                v-model="currentVaultLockDraft"
                label="Current 4-Digit Vault MPIN"
                type="password"
                digits-only
                :maxlength="4"
                autocomplete="off"
                :icon="Lock"
                required
              />

              <BaseInput
                id="sec-vault-lock-pw"
                v-model="vaultLockDraft"
                :label="
                  hasVaultLockPassword ? 'New 4-Digit Vault MPIN' : 'Create 4-Digit Vault MPIN'
                "
                type="password"
                digits-only
                :maxlength="4"
                autocomplete="off"
                :icon="KeyRound"
                required
              />

              <div>
                <BaseInput
                  id="sec-vault-lock-confirm"
                  v-model="confirmVaultLockDraft"
                  :label="
                    hasVaultLockPassword ? 'Confirm New Vault MPIN' : 'Confirm 4-Digit Vault MPIN'
                  "
                  type="password"
                  digits-only
                  :maxlength="4"
                  autocomplete="off"
                  :icon="KeyRound"
                  :error="vaultLockConfirmError"
                  required
                />
                <p
                  v-if="vaultLockMatches"
                  class="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"
                >
                  <Check class="h-3.5 w-3.5" />
                  <span>Vault MPIN matches</span>
                </p>
              </div>

              <div class="flex items-center justify-end gap-2.5 pt-2">
                <BaseButton variant="secondary" size="md" @click="closeVaultLockForm">
                  Cancel
                </BaseButton>
                <BaseButton
                  type="submit"
                  variant="primary"
                  size="md"
                  sheen
                  :loading="isSavingVaultLock"
                >
                  <ShieldCheck class="relative h-4 w-4" />
                  <span class="relative">{{
                    hasVaultLockPassword ? 'Update MPIN' : 'Confirm & Enable'
                  }}</span>
                </BaseButton>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Teleport>

    <LogoutConfirmModal
      :open="isLogoutModalOpen"
      @close="isLogoutModalOpen = false"
      @confirm="confirmSettingsLogout"
    />
  </div>
</template>
