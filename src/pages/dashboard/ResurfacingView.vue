<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  AlarmClock,
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FolderKanban,
  History,
  Network,
  RotateCcw,
  Scan,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import BaseTabs, { type BaseTabItem } from '@/components/ui/BaseTabs.vue'
import { type DemoReminder, useVaultStore } from '@/composables/useVaultStore'
import { useDeviceNotifications } from '@/composables/useDeviceNotifications'
import { getDetailBadgeIcon } from '@/utils/memoryDetails'

const router = useRouter()
const {
  isSupported: isDeviceNotifySupported,
  notificationsEnabled,
  toggleDeviceNotifications,
  sendTestNotification,
} = useDeviceNotifications()
const {
  memories,
  reminders,
  activeReminders,
  resurfacingFrequency,
  dismissReminder,
  snoozeReminder,
  restoreReminder,
} = useVaultStore()

const activeTab = ref<string>('active')

const cadenceOptions: BaseSelectOption[] = [
  { value: 'Daily', label: 'Daily' },
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Manual only', label: 'Manual only' },
]

const snoozedReminders = computed(() =>
  reminders.value.filter((r) => r.snoozed && !r.dismissed),
)
const reviewedReminders = computed(() => reminders.value.filter((r) => r.dismissed))

const filterTabs = computed<BaseTabItem[]>(() => [
  { id: 'active', label: 'Active', icon: BellRing, count: activeReminders.value.length },
  { id: 'snoozed', label: 'Snoozed', icon: AlarmClock, count: snoozedReminders.value.length },
  { id: 'reviewed', label: 'Reviewed', icon: CheckCircle2, count: reviewedReminders.value.length },
])

const visibleReminders = computed(() => {
  if (activeTab.value === 'snoozed') return snoozedReminders.value
  if (activeTab.value === 'reviewed') return reviewedReminders.value
  return activeReminders.value
})

// Dynamic throwbacks pulled from older Vault memories (saved 12+ days ago)
const throwbackMemories = computed(() =>
  [...memories.value]
    .filter((m) => m.savedDaysAgo >= 12)
    .sort((a, b) => b.savedDaysAgo - a.savedDaysAgo)
    .slice(0, 3),
)

function getReminderImage(rem: DemoReminder) {
  if (!rem.memoryId) return undefined
  return memories.value.find((m) => m.id === rem.memoryId)?.image
}

function getKindIcon(kind: DemoReminder['kind']) {
  if (kind === 'collection') return FolderKanban
  if (kind === 'connection') return Network
  return Clock
}

function getKindLabel(kind: DemoReminder['kind']) {
  if (kind === 'collection') return 'Collection'
  if (kind === 'connection') return 'Connection'
  return 'Memory'
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1480px]">
    <!-- Header, Tabs & Schedule Cadence -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="flex items-center gap-2 text-brand-indigo">
          <BellRing class="h-4.5 w-4.5" />
          <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
            Memory Resurfacing
          </h1>
        </div>
        <div data-tour="resurfacing-tabs" class="mt-4">
          <BaseTabs v-model="activeTab" :tabs="filterTabs" />
        </div>
      </div>

      <div class="flex flex-wrap items-end gap-2.5">
        <div v-if="isDeviceNotifySupported" class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-bold transition-all"
            :class="
              notificationsEnabled
                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100/70'
                : 'border-slate-200 bg-white text-slate-600 hover:border-brand-indigo/40 hover:text-brand-deep'
            "
            @click="toggleDeviceNotifications"
          >
            <Bell v-if="notificationsEnabled" class="h-3.5 w-3.5 text-emerald-600" />
            <BellOff v-else class="h-3.5 w-3.5 text-slate-400" />
            <span>{{ notificationsEnabled ? 'Device Alerts ON' : 'Enable Device Alerts' }}</span>
          </button>

          <BaseButton
            v-if="notificationsEnabled"
            variant="secondary"
            size="sm"
            class="h-10"
            @click="sendTestNotification"
          >
            Test
          </BaseButton>
        </div>

        <div data-tour="resurfacing-schedule" class="w-full sm:w-44">
          <BaseSelect
            id="resurfacing-cadence"
            v-model="resurfacingFrequency"
            label="Schedule"
            :icon="CalendarClock"
            :options="cadenceOptions"
          />
        </div>
      </div>
    </div>

    <!-- Active / Snoozed / Reviewed Prompt Cards -->
    <div v-if="visibleReminders.length > 0" class="mt-7 space-y-3.5">
      <article
        v-for="(rem, idx) in visibleReminders"
        :key="rem.id"
        :data-tour="idx === 0 ? 'resurfacing-card' : undefined"
        class="group flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all hover:border-brand-indigo/35 hover:shadow-sm sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex min-w-0 items-center gap-3.5">
          <!-- Linked Memory Thumbnail -->
          <div class="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200/80">
            <img
              v-if="getReminderImage(rem)"
              :src="getReminderImage(rem)"
              :alt="rem.prompt"
              class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div v-else class="flex h-full w-full items-center justify-center text-brand-indigo">
              <component :is="getKindIcon(rem.kind)" class="h-5 w-5" />
            </div>
          </div>

          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-brand-deep"
              >
                <component :is="getKindIcon(rem.kind)" class="h-3 w-3" />
                <span>{{ getKindLabel(rem.kind) }}</span>
              </span>
              <span class="text-[11px] font-medium text-slate-400">{{ rem.meta }}</span>
            </div>
            <p class="mt-1 text-sm font-bold text-slate-950">{{ rem.prompt }}</p>
          </div>
        </div>

        <!-- Prompt Actions -->
        <div class="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
          <template v-if="activeTab === 'active'">
            <BaseButton variant="ghost" size="sm" @click="router.push(rem.targetRoute)">
              <span>Open</span>
              <ArrowRight class="h-3.5 w-3.5" />
            </BaseButton>
            <BaseButton
              variant="icon"
              size="sm"
              aria-label="Snooze reminder"
              title="Snooze for later"
              @click="snoozeReminder(rem.id)"
            >
              <AlarmClock class="h-3.5 w-3.5" />
            </BaseButton>
            <BaseButton variant="secondary" size="sm" @click="dismissReminder(rem.id)">
              <Check class="h-3.5 w-3.5 text-emerald-600" />
              <span>Got it</span>
            </BaseButton>
          </template>

          <template v-else>
            <BaseButton variant="ghost" size="sm" @click="router.push(rem.targetRoute)">
              <span>Open</span>
              <ArrowRight class="h-3.5 w-3.5" />
            </BaseButton>
            <BaseButton variant="secondary" size="sm" @click="restoreReminder(rem.id)">
              <RotateCcw class="h-3.5 w-3.5" />
              <span>Restore</span>
            </BaseButton>
          </template>
        </div>
      </article>
    </div>

    <!-- Empty State for Current Tab -->
    <div
      v-else
      class="mt-7 rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center"
    >
      <CheckCircle2 class="mx-auto h-7 w-7 text-emerald-500/80" />
      <p class="mt-3 text-sm font-bold text-slate-800">
        {{
          activeTab === 'active'
            ? 'All caught up!'
            : activeTab === 'snoozed'
              ? 'No snoozed prompts'
              : 'No reviewed prompts yet'
        }}
      </p>
      <p class="mt-1 text-xs text-slate-500">
        {{
          activeTab === 'active'
            ? `New prompts will resurface on your ${resurfacingFrequency.toLowerCase()} schedule.`
            : 'Prompts you snooze or mark as reviewed appear here.'
        }}
      </p>
    </div>

    <!-- Throwbacks from Your Vault -->
    <div v-if="throwbackMemories.length > 0" class="mt-9 border-t border-slate-200/80 pt-7">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-slate-700">
          <History class="h-4 w-4 text-brand-indigo" />
          <h2 class="font-display text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Rediscover Older Captures
          </h2>
        </div>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-indigo transition-colors hover:text-brand-deep"
          @click="router.push('/dashboard')"
        >
          <span>View Vault</span>
          <ArrowRight class="h-3.5 w-3.5" />
        </button>
      </div>

      <div class="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="mem in throwbackMemories"
          :key="`tb-${mem.id}`"
          class="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all hover:-translate-y-0.5 hover:border-brand-indigo/35 hover:shadow-md"
          @click="router.push('/dashboard')"
        >
          <div class="relative overflow-hidden bg-slate-100">
            <img
              v-if="mem.image"
              :src="mem.image"
              :alt="mem.title"
              class="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div v-else class="flex aspect-[16/10] w-full items-center justify-center text-brand-indigo">
              <Scan class="h-5 w-5" />
            </div>
            <span
              class="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2 py-0.5 text-[11px] font-bold text-slate-800 shadow-xs"
            >
              <Clock class="h-3 w-3 text-brand-indigo" />
              <span>{{ mem.savedAgo }}</span>
            </span>
            <span
              v-if="mem.price"
              class="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2 py-0.5 text-xs font-bold text-slate-900 shadow-xs"
            >
              <component
                :is="getDetailBadgeIcon(mem.price, mem.detailKind)"
                class="h-3 w-3 text-brand-indigo"
              />
              <span>{{ mem.price }}</span>
            </span>
          </div>

          <div class="flex flex-1 flex-col p-4">
            <span class="w-fit rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep">
              {{ mem.category }}
            </span>
            <h3 class="font-display mt-2 text-base font-bold text-slate-950">{{ mem.title }}</h3>
            <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">{{ mem.notes }}</p>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>
