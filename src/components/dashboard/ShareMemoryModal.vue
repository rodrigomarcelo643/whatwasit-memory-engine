<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  Check,
  Cloud,
  Loader2,
  Lock,
  Search,
  Send,
  Share2,
  UserMinus,
  Users,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { api, ApiError } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { useVaultStore, type DemoMemory } from '@/composables/useVaultStore'
import type { MemoryShareRecipient, ShareUserProfile } from '@/@types/api'

const props = defineProps<{
  open: boolean
  memory: DemoMemory | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'updated'): void
}>()

const { isGuestMode, toggleOfflineMode } = useVaultStore()
const toast = useToast()

const searchQuery = ref('')
const shareNote = ref('')
const searchResults = ref<ShareUserProfile[]>([])
const recipients = ref<MemoryShareRecipient[]>([])
const isSearching = ref(false)
const isLoadingRecipients = ref(false)
const sharingUserId = ref<number | null>(null)
const revokingUserId = ref<number | null>(null)
const errorMsg = ref<string | null>(null)

let searchDebounce: ReturnType<typeof setTimeout> | null = null

const isCloudSynced = computed(
  () =>
    Boolean(props.memory?.isSynced) &&
    !isGuestMode.value &&
    /^\d+$/.test(props.memory?.id ?? ''),
)

const sharedUserIds = computed(() => new Set(recipients.value.map((r) => r.userId)))

async function loadRecipients() {
  if (!props.memory || !isCloudSynced.value) {
    recipients.value = []
    return
  }
  isLoadingRecipients.value = true
  try {
    const res = await api.getMemoryShareRecipients(props.memory.id)
    recipients.value = res.recipients
  } catch {
    recipients.value = []
  } finally {
    isLoadingRecipients.value = false
  }
}

watch(
  () => [props.open, props.memory?.id] as const,
  ([isOpen]) => {
    errorMsg.value = null
    searchQuery.value = ''
    shareNote.value = ''
    searchResults.value = []
    if (isOpen && props.memory && isCloudSynced.value) {
      void loadRecipients()
    }
  },
  { immediate: true },
)

watch(searchQuery, (val) => {
  if (searchDebounce) clearTimeout(searchDebounce)
  const trimmed = val.trim()
  if (trimmed.length < 2) {
    searchResults.value = []
    isSearching.value = false
    return
  }
  isSearching.value = true
  searchDebounce = setTimeout(async () => {
    try {
      const res = await api.searchShareUsers(trimmed)
      searchResults.value = res.users
    } catch {
      searchResults.value = []
    } finally {
      isSearching.value = false
    }
  }, 240)
})

onBeforeUnmount(() => {
  if (searchDebounce) clearTimeout(searchDebounce)
})

async function handleShareToUser(user: ShareUserProfile) {
  if (!props.memory || !isCloudSynced.value) return
  errorMsg.value = null
  sharingUserId.value = user.id
  try {
    const res = await api.shareMemoryWithUser(
      props.memory.id,
      user.id,
      shareNote.value.trim() || undefined,
    )
    const existingIdx = recipients.value.findIndex((r) => r.userId === user.id)
    if (existingIdx !== -1) {
      recipients.value[existingIdx] = res.recipient
    } else {
      recipients.value.unshift(res.recipient)
    }
    toast.success(`Shared "${props.memory.title}" with ${user.displayName}.`, 'Shared Privately')
    emit('updated')
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Unable to share with this user.'
  } finally {
    sharingUserId.value = null
  }
}

async function handleRevokeUser(recipient: MemoryShareRecipient) {
  if (!props.memory) return
  errorMsg.value = null
  revokingUserId.value = recipient.userId
  try {
    await api.revokeMemoryShareRecipient(props.memory.id, recipient.userId)
    recipients.value = recipients.value.filter((r) => r.userId !== recipient.userId)
    toast.info(`Removed ${recipient.displayName}'s access.`, 'Access Revoked')
    emit('updated')
  } catch (err) {
    errorMsg.value = err instanceof ApiError ? err.message : 'Unable to revoke access.'
  } finally {
    revokingUserId.value = null
  }
}

function getInitial(name: string): string {
  return name.trim() ? name.trim().charAt(0).toUpperCase() : '?'
}

function handleEnableCloudSync() {
  emit('close')
  toggleOfflineMode()
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && memory"
      class="fixed inset-0 z-[96] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Memory Privately"
    >
      <div
        class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        @click="emit('close')"
      />

      <div class="relative z-10 flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <!-- Header -->
        <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div class="flex min-w-0 items-center gap-2.5">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-brand-deep">
              <Share2 class="h-4.5 w-4.5" />
            </span>
            <div class="min-w-0">
              <h2 class="font-display truncate text-base font-extrabold text-slate-950">
                Share Privately
              </h2>
              <p class="truncate text-xs text-slate-500">{{ memory.title }}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close share modal"
            class="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto p-6">
          <!-- Local Only Gate -->
          <div
            v-if="!isCloudSynced"
            class="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-center"
          >
            <span class="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Lock class="h-5 w-5" />
            </span>
            <p class="mt-2.5 text-sm font-extrabold text-slate-900">
              Saved Locally Only
            </p>
            <p class="mt-1 text-xs leading-relaxed text-slate-600">
              Only <strong>Cloud Synced</strong> memories can be shared with other WhatWasIT? users.
              Enable Cloud Sync first to share this memory privately.
            </p>
            <div class="mt-4 flex justify-center">
              <BaseButton variant="primary" size="sm" @click="handleEnableCloudSync">
                <Cloud class="h-4 w-4" />
                <span>Enable Cloud Sync</span>
              </BaseButton>
            </div>
          </div>

          <!-- Private User-to-User Search & Share -->
          <template v-else>
            <div
              v-if="errorMsg"
              role="alert"
              class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
            >
              {{ errorMsg }}
            </div>

            <!-- Search Specific User -->
            <div>
              <label class="text-xs font-bold text-slate-700">
                Find a user by name or email
              </label>
              <div class="relative mt-1.5">
                <Search class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="Type name or email (min. 2 chars)..."
                  class="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-9 pl-10 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-brand-indigo focus:bg-white focus:outline-none"
                />
                <Loader2
                  v-if="isSearching"
                  class="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 animate-spin text-brand-indigo"
                />
              </div>

              <!-- Optional Short Note -->
              <input
                v-model="shareNote"
                type="text"
                maxlength="255"
                placeholder="Optional note (e.g., Check this spot!)"
                class="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-brand-indigo focus:outline-none"
              />
            </div>

            <!-- Search Results -->
            <div v-if="searchQuery.trim().length >= 2" class="mt-3">
              <p class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Matching Users
              </p>

              <div
                v-if="!isSearching && searchResults.length === 0"
                class="mt-2 rounded-xl border border-dashed border-slate-200 py-4 text-center text-xs text-slate-400"
              >
                No verified users found matching "{{ searchQuery.trim() }}".
              </div>

              <div v-else class="mt-2 space-y-1.5">
                <div
                  v-for="user in searchResults"
                  :key="user.id"
                  class="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3 py-2"
                >
                  <div class="flex min-w-0 items-center gap-2.5">
                    <span
                      class="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-xs font-extrabold text-brand-deep"
                    >
                      <img
                        v-if="user.avatar"
                        :src="user.avatar"
                        :alt="user.displayName"
                        referrerpolicy="no-referrer"
                        class="h-full w-full object-cover"
                      />
                      <span v-else>{{ getInitial(user.displayName) }}</span>
                    </span>
                    <div class="min-w-0">
                      <p class="truncate text-xs font-bold text-slate-900">{{ user.displayName }}</p>
                      <p class="truncate text-[11px] text-slate-500">{{ user.email }}</p>
                    </div>
                  </div>

                  <button
                    v-if="sharedUserIds.has(user.id)"
                    type="button"
                    disabled
                    class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700"
                  >
                    <Check class="h-3.5 w-3.5" />
                    <span>Shared</span>
                  </button>
                  <button
                    v-else
                    type="button"
                    :disabled="sharingUserId === user.id"
                    class="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-brand-deep px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-brand-indigo disabled:opacity-50"
                    @click="handleShareToUser(user)"
                  >
                    <Loader2 v-if="sharingUserId === user.id" class="h-3 w-3 animate-spin" />
                    <Send v-else class="h-3 w-3" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Currently Shared With List -->
            <div class="mt-5 border-t border-slate-100 pt-4">
              <div class="flex items-center justify-between">
                <span class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Users class="h-3.5 w-3.5 text-brand-indigo" />
                  <span>Shared With ({{ recipients.length }})</span>
                </span>
                <span class="text-[11px] text-slate-400">Private · Not public</span>
              </div>

              <div v-if="isLoadingRecipients" class="py-5 text-center text-xs text-slate-400">
                Loading recipients...
              </div>

              <p
                v-else-if="recipients.length === 0"
                class="mt-2 rounded-xl bg-slate-50 py-4 text-center text-xs text-slate-400"
              >
                Not shared with anyone yet. Search a user above to share privately.
              </p>

              <div v-else class="mt-2.5 space-y-2">
                <div
                  v-for="rec in recipients"
                  :key="rec.userId"
                  class="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2"
                >
                  <div class="flex min-w-0 items-center gap-2.5">
                    <span
                      class="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-50 text-xs font-extrabold text-brand-deep"
                    >
                      <img
                        v-if="rec.avatar"
                        :src="rec.avatar"
                        :alt="rec.displayName"
                        referrerpolicy="no-referrer"
                        class="h-full w-full object-cover"
                      />
                      <span v-else>{{ getInitial(rec.displayName) }}</span>
                    </span>
                    <div class="min-w-0">
                      <p class="truncate text-xs font-bold text-slate-900">{{ rec.displayName }}</p>
                      <p class="truncate text-[11px] text-slate-500">
                        {{ rec.email }} · {{ rec.sharedAgo }}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    :disabled="revokingUserId === rec.userId"
                    title="Revoke access"
                    class="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                    @click="handleRevokeUser(rec)"
                  >
                    <UserMinus class="h-3.5 w-3.5" />
                    <span>Revoke</span>
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>
