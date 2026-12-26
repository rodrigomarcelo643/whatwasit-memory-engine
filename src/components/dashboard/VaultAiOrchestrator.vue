<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardPaste,
  FileText,
  FolderOpen,
  ImagePlus,
  Loader2,
  Send,
  Trash2,
  X,
} from 'lucide-vue-next'
import VaultPetMascot from '@/components/dashboard/VaultPetMascot.vue'
import { useVaultAi } from '@/composables/useVaultAi'
import { useFileOrganizer, formatBytesCompact, type OrganizedFileEntry } from '@/composables/useFileOrganizer'
import { useVaultStore, type DemoMemory } from '@/composables/useVaultStore'

const props = withDefaults(
  defineProps<{
    mode?: 'floating' | 'page'
  }>(),
  {
    mode: 'floating',
  },
)

const route = useRoute()
const router = useRouter()
const isPageMode = computed(() => props.mode === 'page')
const isOnAiPage = computed(() => route.path === '/dashboard/ai')
const isVisiblePanel = computed(() =>
  isPageMode.value ? true : isPanelOpen.value && !isOnAiPage.value,
)
const {
  isPanelOpen,
  isThinking,
  messages,
  isCloudAiActive,
  engineLabel,
  togglePanel,
  closePanel,
  clearMessages,
  sendPrompt,
} = useVaultAi()
const { openInOsExplorer, isElectronApp } = useFileOrganizer()
const { searchQuery } = useVaultStore()

const inputText = ref('')
const stagedImage = ref<string | null>(null)
const isDraggingFile = ref(false)
const isPetHappy = ref(false)
const isHoveringPet = ref(false)
const showTooltip = ref(false)
const tooltipIndex = ref(0)
const scrollContainerRef = ref<HTMLElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const textareaRef = ref<HTMLTextAreaElement | null>(null)

let happyTimer: ReturnType<typeof setTimeout> | null = null
let tooltipCycleTimer: ReturnType<typeof setInterval> | null = null
let tooltipHideTimer: ReturnType<typeof setTimeout> | null = null

const TOOLTIP_TIPS = [
  'Ctrl+V to log',
  'Organize files?',
  'Find PDFs & pics',
]

const QUICK_PROMPTS = [
  { label: 'Organize Files', prompt: 'Organize my downloads folder' },
  { label: 'Summary', prompt: 'Vault summary' },
  { label: 'PDFs', prompt: 'Find PDFs' },
  { label: 'Screenshots', prompt: 'Recent screenshots' },
]

const petMood = computed<'idle' | 'happy' | 'thinking' | 'excited'>(() => {
  if (isDraggingFile.value) return 'excited'
  if (isThinking.value) return 'thinking'
  if (isPetHappy.value) return 'happy'
  return 'idle'
})

const currentTooltipText = computed(() => TOOLTIP_TIPS[tooltipIndex.value % TOOLTIP_TIPS.length])

function triggerPetHappy() {
  isPetHappy.value = true
  if (happyTimer) clearTimeout(happyTimer)
  happyTimer = setTimeout(() => {
    isPetHappy.value = false
  }, 650)
}

function handlePetClick() {
  showTooltip.value = false
  triggerPetHappy()
  togglePanel()
}

function startTooltipLoop() {
  // Briefly greet on mount, then softly peek every 16s when closed
  setTimeout(() => {
    if (!isPanelOpen.value) {
      showTooltip.value = true
      tooltipHideTimer = setTimeout(() => {
        showTooltip.value = false
      }, 4200)
    }
  }, 1800)

  tooltipCycleTimer = setInterval(() => {
    if (isPanelOpen.value || isHoveringPet.value) return
    tooltipIndex.value = (tooltipIndex.value + 1) % TOOLTIP_TIPS.length
    showTooltip.value = true
    if (tooltipHideTimer) clearTimeout(tooltipHideTimer)
    tooltipHideTimer = setTimeout(() => {
      showTooltip.value = false
    }, 3800)
  }, 16000)
}

async function scrollToBottom() {
  await nextTick()
  if (scrollContainerRef.value) {
    scrollContainerRef.value.scrollTop = scrollContainerRef.value.scrollHeight
  }
}

watch(
  () => [messages.value.length, isThinking.value, isVisiblePanel.value],
  () => {
    if (isVisiblePanel.value) {
      showTooltip.value = false
      void scrollToBottom()
    }
  },
)

function readImageBlob(blob: Blob) {
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      stagedImage.value = reader.result
      triggerPetHappy()
      void nextTick(() => textareaRef.value?.focus())
    }
  }
  reader.readAsDataURL(blob)
}

function handlePasteEvent(e: ClipboardEvent) {
  if (!isVisiblePanel.value) return
  const items = e.clipboardData?.items
  if (!items) return

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (item && item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) {
        e.preventDefault()
        readImageBlob(file)
        return
      }
    }
  }
}

function handleFileInputChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file && file.type.startsWith('image/')) {
    readImageBlob(file)
  }
  input.value = ''
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
  isDraggingFile.value = true
}

function handleDragLeave() {
  isDraggingFile.value = false
}

function handleDrop(e: DragEvent) {
  e.preventDefault()
  isDraggingFile.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file && file.type.startsWith('image/')) {
    readImageBlob(file)
  }
}

async function handleSubmit() {
  if (isThinking.value) return
  const text = inputText.value.trim()
  const img = stagedImage.value
  if (!text && !img) return

  inputText.value = ''
  stagedImage.value = null
  await sendPrompt(text, img)
  triggerPetHappy()
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    void handleSubmit()
  }
}

function runQuickPrompt(prompt: string) {
  if (isThinking.value) return
  triggerPetHappy()
  void sendPrompt(prompt, null)
}

function openMemoryInVault(mem: DemoMemory) {
  searchQuery.value = mem.title
  router.push('/dashboard')
}

function openAllMemories() {
  closePanel()
  router.push('/dashboard')
}

function openOrganizedFile(file: OrganizedFileEntry) {
  if (isElectronApp.value && file.fullPath) {
    void openInOsExplorer(file.fullPath)
  } else {
    router.push('/dashboard/local-files')
  }
}

function openAllFiles() {
  closePanel()
  router.push('/dashboard/local-files')
}

function goToUpgrade() {
  closePanel()
  router.push({ path: '/dashboard/settings', query: { tab: 'billing' } })
}

onMounted(() => {
  window.addEventListener('paste', handlePasteEvent)
  startTooltipLoop()
})

onBeforeUnmount(() => {
  window.removeEventListener('paste', handlePasteEvent)
  if (happyTimer) clearTimeout(happyTimer)
  if (tooltipCycleTimer) clearInterval(tooltipCycleTimer)
  if (tooltipHideTimer) clearTimeout(tooltipHideTimer)
})
</script>

<template>
  <!-- Animated Tooltip Bubble + Floating WhatWasIT? Logo Pet Launcher (Desktop lg+ only; hidden on /dashboard/ai page) -->
  <div
    v-if="!isPageMode && !isOnAiPage"
    class="fixed right-5 bottom-5 z-[74] hidden items-center gap-2.5 lg:flex"
    @mouseenter="isHoveringPet = true"
    @mouseleave="isHoveringPet = false"
  >
    <!-- Animated Speech Tooltip -->
    <Transition
      enter-active-class="transition duration-250 ease-out"
      enter-from-class="translate-x-2 translate-y-1 opacity-0 scale-90"
      enter-to-class="translate-x-0 translate-y-0 opacity-100 scale-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="translate-x-0 opacity-100 scale-100"
      leave-to-class="translate-x-2 opacity-0 scale-95"
    >
      <button
        v-if="!isPanelOpen && (showTooltip || isHoveringPet)"
        type="button"
        class="wwi-tooltip-float relative cursor-pointer rounded-2xl border border-indigo-200/80 bg-white/95 px-3 py-1.5 text-[11px] font-bold text-slate-800 shadow-[0_10px_28px_-8px_rgba(12,18,88,0.28)] backdrop-blur-md transition-colors hover:border-brand-indigo hover:text-brand-deep"
        @click="handlePetClick"
      >
        <span>{{ currentTooltipText }}</span>
        <!-- Right-pointing speech tail -->
        <span
          aria-hidden="true"
          class="absolute top-1/2 -right-1.5 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-t border-r border-indigo-200/80 bg-white"
        />
      </button>
    </Transition>

    <!-- Pet Launcher Button -->
    <button
      type="button"
      :aria-label="isPanelOpen ? 'Close WhatWasIT?' : 'Open WhatWasIT?'"
      title="WhatWasIT?"
      class="group relative inline-flex cursor-pointer items-center justify-center rounded-full p-1 transition-transform duration-200 hover:scale-110 active:scale-95 focus:outline-none"
      @click="handlePetClick"
    >
      <VaultPetMascot :mood="petMood" :cloud-active="isCloudAiActive" size="lg" />
      <!-- Subtle Live Status Dot -->
      <span
        class="absolute right-1.5 bottom-1.5 h-3 w-3 rounded-full ring-2 ring-white"
        :class="isCloudAiActive ? 'bg-amber-400' : 'bg-emerald-500'"
      />
    </button>
  </div>

  <!-- Wider Floating Panel -->
  <Transition
    enter-active-class="transition duration-250 cubic-bezier(0.22,1,0.36,1)"
    enter-from-class="translate-y-5 opacity-0 scale-95"
    enter-to-class="translate-y-0 opacity-100 scale-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="translate-y-0 opacity-100 scale-100"
    leave-to-class="translate-y-4 opacity-0 scale-95"
  >
    <section
      v-if="isVisiblePanel"
      aria-label="WhatWasIT? Assistant"
      :class="
        isPageMode
          ? 'relative flex h-[calc(100dvh-11.5rem)] min-h-[420px] w-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs md:h-[calc(100vh-8.5rem)]'
          : 'fixed inset-x-3 bottom-[88px] z-[75] flex h-[min(540px,calc(100dvh-7.5rem))] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_28px_70px_-14px_rgba(15,23,42,0.34)] ring-1 ring-slate-900/5 sm:inset-x-auto sm:right-5 sm:w-[490px] md:w-[530px] lg:bottom-24'
      "
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @drop="handleDrop"
    >
      <!-- Drag & Drop Overlay -->
      <div
        v-if="isDraggingFile"
        class="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-indigo-600/90 p-6 text-center text-white backdrop-blur-xs"
      >
        <VaultPetMascot mood="excited" :cloud-active="isCloudAiActive" size="lg" />
        <p class="font-display text-sm font-extrabold">Drop to Log</p>
      </div>

      <!-- Compact Header -->
      <header class="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
        <div class="flex min-w-0 items-center gap-2.5">
          <VaultPetMascot :mood="petMood" :cloud-active="isCloudAiActive" size="sm" />
          <div class="min-w-0">
            <h2 class="truncate font-display text-sm font-extrabold tracking-tight text-slate-950">
              WhatWas<span class="bg-gradient-to-r from-brand-deep to-brand-purple bg-clip-text text-transparent">IT?</span>
            </h2>
            <div class="flex items-center gap-2">
              <span
                class="inline-flex items-center gap-1 text-[10px] font-bold"
                :class="isCloudAiActive ? 'text-brand-deep' : 'text-emerald-700'"
              >
                <span
                  class="h-1.5 w-1.5 rounded-full"
                  :class="isCloudAiActive ? 'bg-amber-400' : 'bg-emerald-500'"
                />
                {{ engineLabel }}
              </span>
              <button
                v-if="!isCloudAiActive"
                type="button"
                class="inline-flex cursor-pointer items-center gap-0.5 text-[10px] font-bold text-brand-indigo hover:text-brand-deep"
                @click="goToUpgrade"
              >
                <span>Upgrade</span>
                <ArrowUpRight class="h-2.5 w-2.5" />
              </button>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            title="Clear"
            class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
            @click="clearMessages"
          >
            <Trash2 class="h-3.5 w-3.5" />
          </button>
          <button
            v-if="!isPageMode"
            type="button"
            title="Close"
            class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
            @click="closePanel"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </header>

      <!-- Messages Thread -->
      <div ref="scrollContainerRef" class="flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
        <div
          v-for="msg in messages"
          :key="msg.id"
          class="wwi-msg-in flex flex-col gap-1"
          :class="msg.role === 'user' ? 'items-end' : 'items-start'"
        >
          <div
            class="max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line"
            :class="
              msg.role === 'user'
                ? 'rounded-br-md bg-brand-deep text-white'
                : 'rounded-bl-md border border-slate-200/80 bg-slate-50 text-slate-800'
            "
          >
            <!-- Pasted Screenshot Thumbnail -->
            <img
              v-if="msg.image"
              :src="msg.image"
              alt="Screenshot"
              class="mb-2 max-h-40 w-full rounded-xl border border-white/20 object-cover"
            />

            <!-- Action Badge Pill -->
            <div
              v-if="msg.actionBadge"
              class="mb-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800"
            >
              <CheckCircle2 class="h-3 w-3" />
              {{ msg.actionBadge }}
            </div>

            <p>{{ msg.text }}</p>

            <!-- Logged Memory Card (Animated Reveal) -->
            <button
              v-if="msg.loggedMemory"
              type="button"
              class="wwi-card-in mt-2 flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2 text-left transition-all hover:border-brand-indigo/40 hover:bg-indigo-50/40"
              @click="openMemoryInVault(msg.loggedMemory)"
            >
              <img
                v-if="msg.loggedMemory.image"
                :src="msg.loggedMemory.image"
                :alt="msg.loggedMemory.title"
                class="h-10 w-10 shrink-0 rounded-lg object-cover"
              />
              <div class="min-w-0 flex-1">
                <p class="truncate text-xs font-bold text-slate-900">
                  {{ msg.loggedMemory.title }}
                </p>
                <p class="truncate text-[10px] text-slate-500">
                  #{{ msg.loggedMemory.category }}
                  <span v-if="msg.loggedMemory.price"> · {{ msg.loggedMemory.price }}</span>
                </p>
              </div>
              <ArrowUpRight class="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </button>

            <!-- Matched Memories (Capped to 3 + Staggered Reveal) -->
            <div v-if="msg.matchedMemories && msg.matchedMemories.length > 0" class="mt-2.5 space-y-1.5">
              <button
                v-for="(mem, idx) in msg.matchedMemories"
                :key="mem.id"
                type="button"
                :style="{ animationDelay: `${idx * 65}ms` }"
                class="wwi-card-in flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-2.5 py-2 text-left transition-all hover:border-brand-indigo/40 hover:bg-indigo-50/40"
                @click="openMemoryInVault(mem)"
              >
                <img
                  v-if="mem.image"
                  :src="mem.image"
                  :alt="mem.title"
                  class="h-8 w-8 shrink-0 rounded-lg object-cover"
                />
                <div class="min-w-0 flex-1">
                  <p class="truncate text-xs font-bold text-slate-900">{{ mem.title }}</p>
                  <p class="truncate text-[10px] text-slate-500">
                    #{{ mem.category }}<span v-if="mem.price"> · {{ mem.price }}</span>
                  </p>
                </div>
                <ArrowUpRight class="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>

              <button
                v-if="(msg.totalMatchedMemories ?? 0) > msg.matchedMemories.length"
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 pt-0.5 text-[11px] font-bold text-brand-indigo hover:text-brand-deep"
                @click="openAllMemories"
              >
                <span>+{{ (msg.totalMatchedMemories ?? 0) - msg.matchedMemories.length }} more in Vault</span>
                <ArrowUpRight class="h-3 w-3" />
              </button>
            </div>

            <!-- Matched Local Files (Capped to 3 + Staggered Reveal) -->
            <div v-if="msg.matchedFiles && msg.matchedFiles.length > 0" class="mt-2.5 space-y-1.5">
              <button
                v-for="(file, idx) in msg.matchedFiles"
                :key="file.id"
                type="button"
                :style="{ animationDelay: `${idx * 65}ms` }"
                class="wwi-card-in flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-2.5 py-2 text-left transition-all hover:border-brand-indigo/40 hover:bg-indigo-50/40"
                @click="openOrganizedFile(file)"
              >
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-brand-indigo">
                  <FileText class="h-3.5 w-3.5" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-xs font-bold text-slate-900">{{ file.organizedName }}</p>
                  <p class="truncate text-[10px] text-slate-500">
                    {{ file.monthFolder }} · {{ formatBytesCompact(file.sizeBytes) }}
                  </p>
                </div>
                <FolderOpen class="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>

              <button
                v-if="(msg.totalMatchedFiles ?? 0) > msg.matchedFiles.length"
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 pt-0.5 text-[11px] font-bold text-brand-indigo hover:text-brand-deep"
                @click="openAllFiles"
              >
                <span>+{{ (msg.totalMatchedFiles ?? 0) - msg.matchedFiles.length }} more in Device Files</span>
                <ArrowUpRight class="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>

        <!-- Thinking Indicator -->
        <div v-if="isThinking" class="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
          <Loader2 class="h-3.5 w-3.5 animate-spin text-brand-indigo" />
          <span>Working…</span>
        </div>
      </div>

      <!-- Quick Action Chips -->
      <div class="flex flex-wrap gap-1.5 border-t border-slate-100 bg-slate-50/50 px-4 py-2">
        <button
          v-for="item in QUICK_PROMPTS"
          :key="item.label"
          type="button"
          class="cursor-pointer rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-brand-indigo/40 hover:bg-indigo-50/60 hover:text-brand-deep"
          @click="runQuickPrompt(item.prompt)"
        >
          {{ item.label }}
        </button>
      </div>

      <!-- Staged Ctrl+V Screenshot Preview Bar -->
      <div
        v-if="stagedImage"
        class="wwi-msg-in flex items-center gap-2.5 border-t border-indigo-100 bg-indigo-50/70 px-4 py-2"
      >
        <img
          :src="stagedImage"
          alt="Staged screenshot"
          class="h-10 w-10 shrink-0 rounded-lg border border-indigo-200 object-cover"
        />
        <div class="min-w-0 flex-1">
          <p class="flex items-center gap-1 truncate text-[11px] font-bold text-brand-deep">
            <ClipboardPaste class="h-3 w-3" />
            Ready to log
          </p>
        </div>
        <button
          type="button"
          aria-label="Remove screenshot"
          class="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-white hover:text-rose-600"
          @click="stagedImage = null"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>

      <!-- Composer Input Bar -->
      <form
        class="flex items-end gap-2 border-t border-slate-200/80 bg-white p-3"
        @submit.prevent="handleSubmit"
      >
        <input
          ref="fileInputRef"
          type="file"
          accept="image/*"
          class="hidden"
          @change="handleFileInputChange"
        />
        <button
          type="button"
          title="Attach image"
          class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:border-brand-indigo/40 hover:bg-indigo-50 hover:text-brand-deep"
          @click="fileInputRef?.click()"
        >
          <ImagePlus class="h-4 w-4" />
        </button>

        <textarea
          ref="textareaRef"
          v-model="inputText"
          rows="1"
          placeholder="Ctrl+V screenshot or ask..."
          class="max-h-24 min-h-[36px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-brand-indigo focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand-indigo/10"
          @keydown="handleKeydown"
        />

        <button
          type="submit"
          :disabled="isThinking || (!inputText.trim() && !stagedImage)"
          aria-label="Send"
          class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-brand-deep text-white transition-all hover:bg-brand-indigo disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send class="h-4 w-4" />
        </button>
      </form>
    </section>
  </Transition>
</template>

<style scoped>
@keyframes msgPopIn {
  0% {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes cardStaggerIn {
  0% {
    opacity: 0;
    transform: translateY(10px) scale(0.97);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes tooltipBob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2.5px);
  }
}

.wwi-msg-in {
  animation: msgPopIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.wwi-card-in {
  animation: cardStaggerIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.wwi-tooltip-float {
  animation: tooltipBob 2.6s ease-in-out infinite;
}
</style>
