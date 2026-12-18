<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCode2,
  FileJson,
  GripVertical,
  Hash,
  MapPin,
  Pencil,
  Printer,
  RotateCcw,
  Scan,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import EditMemoryModal from '@/components/dashboard/EditMemoryModal.vue'
import { type DemoMemory, useVaultStore } from '@/composables/useVaultStore'
import { getDetailBadgeIcon, type MemoryDetailKind } from '@/utils/memoryDetails'
import mainLogo from '@/assets/logo/main_logo.png'

const route = useRoute()
const router = useRouter()
const { userName, spaces, memories, updateMemory } = useVaultStore()

type SequenceOrder = 'chronological' | 'newest' | 'custom'

interface BookSpaceConfig {
  title: string
  subtitle: string
  author: string
  order: SequenceOrder
  customOrderIds: string[]
  excludedIds: string[]
}

interface HardboundTheme {
  coverBg: string
  spineBg: string
  foilText: string
  foilBorder: string
  badgeBg: string
  ribbonBg: string
  seriesLabel: string
}

const HARDBOUND_THEMES: HardboundTheme[] = [
  {
    coverBg: 'from-[#1e3a8a] via-[#2563eb] to-[#4f46e5]',
    spineBg: 'from-[#172554] via-[#1e3a8a] to-[#172554]',
    foilText: 'text-indigo-100',
    foilBorder: 'border-white/25',
    badgeBg: 'bg-white/15 text-white border-white/25',
    ribbonBg: 'bg-amber-300',
    seriesLabel: 'MEMORY PORTFOLIO',
  },
  {
    coverBg: 'from-[#065f46] via-[#047857] to-[#0f766e]',
    spineBg: 'from-[#064e3b] via-[#065f46] to-[#064e3b]',
    foilText: 'text-emerald-100',
    foilBorder: 'border-white/25',
    badgeBg: 'bg-white/15 text-white border-white/25',
    ribbonBg: 'bg-emerald-300',
    seriesLabel: 'EVENT & LOG ALBUM',
  },
  {
    coverBg: 'from-[#6d28d9] via-[#7c3aed] to-[#9333ea]',
    spineBg: 'from-[#4c1d95] via-[#5b21b6] to-[#4c1d95]',
    foilText: 'text-purple-100',
    foilBorder: 'border-white/25',
    badgeBg: 'bg-white/15 text-white border-white/25',
    ribbonBg: 'bg-pink-300',
    seriesLabel: 'PERSONAL PORTFOLIO',
  },
  {
    coverBg: 'from-[#0369a1] via-[#0284c7] to-[#2563eb]',
    spineBg: 'from-[#0c4a6e] via-[#075985] to-[#0c4a6e]',
    foilText: 'text-sky-100',
    foilBorder: 'border-white/25',
    badgeBg: 'bg-white/15 text-white border-white/25',
    ribbonBg: 'bg-sky-300',
    seriesLabel: 'SAVED MOMENTS',
  },
  {
    coverBg: 'from-[#9a3412] via-[#c2410c] to-[#b45309]',
    spineBg: 'from-[#7c2d12] via-[#9a3412] to-[#7c2d12]',
    foilText: 'text-amber-100',
    foilBorder: 'border-white/25',
    badgeBg: 'bg-white/15 text-white border-white/25',
    ribbonBg: 'bg-amber-300',
    seriesLabel: 'FOOD & SPOTS ALBUM',
  },
  {
    coverBg: 'from-[#9f1239] via-[#be123c] to-[#7e22ce]',
    spineBg: 'from-[#881337] via-[#9f1239] to-[#881337]',
    foilText: 'text-rose-100',
    foilBorder: 'border-white/25',
    badgeBg: 'bg-white/15 text-white border-white/25',
    ribbonBg: 'bg-rose-300',
    seriesLabel: 'HIGHLIGHTS BOOK',
  },
]

function resolveInitialSpace(): string {
  if (typeof route.params.space === 'string') {
    const decoded = decodeURIComponent(route.params.space)
    const match = spaces.value.find((s) => s.toLowerCase() === decoded.toLowerCase())
    if (match) return match
  }
  return spaces.value[0] || 'Shopping'
}

// Strictly category / Space-based — each Space is its own unique hardbound book!
const selectedSpace = ref<string>(resolveInitialSpace())

// Per-space independent book configurations
const bookConfigs = ref<Record<string, BookSpaceConfig>>({})

function getOrCreateConfig(spaceName: string): BookSpaceConfig {
  if (!bookConfigs.value[spaceName]) {
    bookConfigs.value[spaceName] = {
      title: `${spaceName} Moments`,
      subtitle: `My saved photos, finds, and notes from #${spaceName}.`,
      author: userName.value,
      order: 'chronological',
      customOrderIds: [],
      excludedIds: [],
    }
  }
  return bookConfigs.value[spaceName]!
}

const activeConfig = computed<BookSpaceConfig>(() => getOrCreateConfig(selectedSpace.value))

const activeTheme = computed<HardboundTheme>(() => {
  const idx = spaces.value.findIndex((s) => s.toLowerCase() === selectedSpace.value.toLowerCase())
  const safeIdx = idx >= 0 ? idx : 0
  return HARDBOUND_THEMES[safeIdx % HARDBOUND_THEMES.length]!
})

// View state: unified 3D physical book (cover sits on right half hinged at center spine!)
const isBookOpen = ref(false)
const coverSwungOpen = ref(false) // true once 180deg cover hinge completes so inner left page is clickable
const activeSpread = ref(0) // When open: 0 = Table of Contents + Chapter 01, 1+ = facing memory pages
const bookStageRef = ref<HTMLElement | null>(null)
const coverLeafRef = ref<HTMLElement | null>(null)
const turnSheetRef = ref<HTMLElement | null>(null)
const turnShadowRef = ref<HTMLElement | null>(null)
const isFlipping = ref(false)
const flipDirection = ref<'next' | 'prev'>('next')

// Touch / Swipe gesture tracking on the book
let swipeStartX = 0
let swipeStartY = 0

// Inline & Modal Editing
const editingMemory = ref<DemoMemory | null>(null)
const inlineEditId = ref<string | null>(null)
const inlineTitleDraft = ref('')
const inlineNotesDraft = ref('')

// Drag & Drop Reorder State
const draggingId = ref<string | null>(null)
const dragOverId = ref<string | null>(null)

// Download Dropdown & Toast
const isDownloadMenuOpen = ref(false)
const downloadMenuRef = ref<HTMLElement | null>(null)
const toastMessage = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

// Strictly per-category Space options (no "All Spaces")
const spaceOptions = computed<BaseSelectOption[]>(() =>
  spaces.value.map((s) => ({
    value: s,
    label: `${s} (${memories.value.filter((m) => m.category.toLowerCase() === s.toLowerCase()).length})`,
  })),
)

const orderOptions: BaseSelectOption[] = [
  { value: 'chronological', label: 'Chronological (Oldest → Newest)' },
  { value: 'newest', label: 'Newest First' },
  { value: 'custom', label: 'Custom Drag Order' },
]

// Memories strictly inside the selected Space
const scopedMemories = computed(() =>
  memories.value.filter(
    (m) => m.category.toLowerCase() === selectedSpace.value.toLowerCase(),
  ),
)

const bookMemories = computed<DemoMemory[]>(() => {
  const cfg = activeConfig.value
  const excludedSet = new Set(cfg.excludedIds)
  const active = scopedMemories.value.filter((m) => !excludedSet.has(m.id))

  if (cfg.order === 'custom' && cfg.customOrderIds.length > 0) {
    const map = new Map(active.map((m) => [m.id, m]))
    const ordered: DemoMemory[] = []
    for (const id of cfg.customOrderIds) {
      const found = map.get(id)
      if (found) {
        ordered.push(found)
        map.delete(id)
      }
    }
    const remaining = [...map.values()].sort((a, b) => a.createdAtMs - b.createdAtMs)
    return [...ordered, ...remaining]
  }

  if (cfg.order === 'newest') {
    return [...active].sort((a, b) => b.createdAtMs - a.createdAtMs)
  }

  return [...active].sort((a, b) => a.createdAtMs - b.createdAtMs)
})

const excludedCount = computed(() => {
  const excludedSet = new Set(activeConfig.value.excludedIds)
  return scopedMemories.value.filter((m) => excludedSet.has(m.id)).length
})

// Open spreads: Spread 0 = Table of Contents (Left) + Chapter 01 (Right); Spread 1+ = 2 chapters per spread
const openSpreads = computed<
  Array<{
    isTocSpread: boolean
    left: DemoMemory | null
    right: DemoMemory | null
    leftNum: number | null
    rightNum: number | null
  }>
>(() => {
  const list = bookMemories.value
  const spreads: Array<{
    isTocSpread: boolean
    left: DemoMemory | null
    right: DemoMemory | null
    leftNum: number | null
    rightNum: number | null
  }> = [
    {
      isTocSpread: true,
      left: null,
      right: list[0] ?? null,
      leftNum: null,
      rightNum: list[0] ? 1 : null,
    },
  ]

  for (let i = 1; i < list.length; i += 2) {
    spreads.push({
      isTocSpread: false,
      left: list[i] ?? null,
      right: list[i + 1] ?? null,
      leftNum: list[i] ? i + 1 : null,
      rightNum: list[i + 1] ? i + 2 : null,
    })
  }
  return spreads
})

const currentOpenSpread = computed(
  () => openSpreads.value[activeSpread.value] ?? openSpreads.value[0]!,
)

const dateSpanLabel = computed(() => {
  if (bookMemories.value.length === 0) return 'No entries yet'
  const sorted = [...bookMemories.value].sort((a, b) => a.createdAtMs - b.createdAtMs)
  const first = formatShortDate(sorted[0]!.createdAtMs)
  const last = formatShortDate(sorted[sorted.length - 1]!.createdAtMs)
  return first === last ? first : `${first} — ${last}`
})

function formatShortDate(ms: number) {
  return new Date(ms).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function showToast(msg: string) {
  toastMessage.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 2600)
}

async function openBookToSpread(spreadIndex = 0) {
  if (isFlipping.value || isBookOpen.value) return
  isFlipping.value = true
  activeSpread.value = Math.max(0, Math.min(openSpreads.value.length - 1, spreadIndex))
  isBookOpen.value = true

  // Physically swing the hardbound cover open 0deg -> -180deg around the center spine (NO fade!)
  await nextTick()
  if (coverLeafRef.value) {
    const coverAnim = animate(
      coverLeafRef.value,
      { rotateY: [0, -180] },
      { duration: 0.68, ease: [0.32, 0, 0.2, 1] },
    )
    await coverAnim.finished
  }

  coverSwungOpen.value = true
  isFlipping.value = false
}

async function closeToCover() {
  if (isFlipping.value || !isBookOpen.value) return
  isFlipping.value = true
  coverSwungOpen.value = false
  activeSpread.value = 0

  await nextTick()
  // Physically swing the hardbound cover shut -180deg -> 0deg around the center spine (NO fade!)
  if (coverLeafRef.value) {
    const coverShut = animate(
      coverLeafRef.value,
      { rotateY: [-180, 0] },
      { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
    )
    isBookOpen.value = false
    await coverShut.finished
  } else {
    isBookOpen.value = false
  }

  isFlipping.value = false
}

async function flipSpread(nextIndex: number, dir: 'next' | 'prev') {
  if (isFlipping.value) return
  if (nextIndex < 0) {
    await closeToCover()
    return
  }
  const clamped = Math.min(openSpreads.value.length - 1, nextIndex)
  if (clamped === activeSpread.value) return

  isFlipping.value = true
  flipDirection.value = dir
  await nextTick()

  // Realistic 3D paper leaf turning across the center spine!
  if (turnSheetRef.value) {
    const leafAnim = animate(
      turnSheetRef.value,
      {
        rotateY: dir === 'next' ? [0, -180] : [0, 180],
        boxShadow: [
          '0 4px 16px rgba(15,23,42,0.08)',
          '0 22px 46px rgba(15,23,42,0.28)',
          '0 4px 16px rgba(15,23,42,0.08)',
        ],
      },
      { duration: 0.56, ease: [0.36, 0, 0.22, 1] },
    )

    if (turnShadowRef.value) {
      animate(
        turnShadowRef.value,
        { opacity: [0, 0.42, 0] },
        { duration: 0.56, ease: 'easeInOut' },
      )
    }

    // Swap underlying spread content right as the turning page crosses 90deg!
    setTimeout(() => {
      activeSpread.value = clamped
    }, 260)

    await leafAnim.finished
  } else {
    activeSpread.value = clamped
  }

  isFlipping.value = false
}

function onBookTouchStart(e: TouchEvent) {
  const touch = e.touches[0]
  if (!touch) return
  swipeStartX = touch.clientX
  swipeStartY = touch.clientY
}

function onBookTouchEnd(e: TouchEvent) {
  const touch = e.changedTouches[0]
  if (!touch) return
  const dx = touch.clientX - swipeStartX
  const dy = touch.clientY - swipeStartY
  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return

  if (dx < 0) {
    // Swiped left -> Open book or turn to next spread
    if (!isBookOpen.value) openBookToSpread(0)
    else flipSpread(activeSpread.value + 1, 'next')
  } else {
    // Swiped right -> Turn to previous spread or close cover
    if (isBookOpen.value) flipSpread(activeSpread.value - 1, 'prev')
  }
}

function jumpToChapter(indexInBook: number) {
  const spreadIdx = indexInBook === 0 ? 0 : Math.floor((indexInBook - 1) / 2) + 1
  if (!isBookOpen.value) {
    openBookToSpread(spreadIdx)
  } else {
    flipSpread(spreadIdx, spreadIdx >= activeSpread.value ? 'next' : 'prev')
  }
}

function handleSpaceChange(val: string) {
  if (!val) return
  selectedSpace.value = val
  isBookOpen.value = false
  coverSwungOpen.value = false
  activeSpread.value = 0
  inlineEditId.value = null
  router.replace(`/dashboard/book/${encodeURIComponent(val)}`)
  nextTick(() => {
    if (coverLeafRef.value) {
      coverLeafRef.value.style.transform = 'rotateY(0deg)'
    }
  })
}

function handleOrderChange(val: string) {
  activeConfig.value.order = val as SequenceOrder
}

// ==================== INLINE & MODAL EDITING ====================
function startInlineEdit(mem: DemoMemory) {
  inlineEditId.value = mem.id
  inlineTitleDraft.value = mem.title
  inlineNotesDraft.value = mem.notes
}

function saveInlineEdit(mem: DemoMemory) {
  if (!inlineTitleDraft.value.trim()) return
  updateMemory(mem.id, {
    title: inlineTitleDraft.value.trim(),
    category: mem.category,
    price: mem.price,
    detailKind: mem.detailKind,
    location: mem.location,
    notes: inlineNotesDraft.value.trim(),
    tags: mem.tags,
    image: mem.image,
  })
  inlineEditId.value = null
  showToast('Chapter updated in book & Vault')
}

function handleSaveEditModal(payload: {
  id: string
  title: string
  category: string
  price?: string
  detailKind?: MemoryDetailKind
  location?: string
  notes: string
  tags: string[]
  image?: string
}) {
  updateMemory(payload.id, payload)
  editingMemory.value = null
  showToast('Memory chapter saved')
}

function removeFromBook(id: string) {
  const cfg = activeConfig.value
  if (!cfg.excludedIds.includes(id)) {
    cfg.excludedIds = [...cfg.excludedIds, id]
  }
  if (activeSpread.value >= openSpreads.value.length) {
    activeSpread.value = Math.max(0, openSpreads.value.length - 1)
  }
  showToast(`Removed from ${selectedSpace.value} book`)
}

function restoreExcludedPages() {
  activeConfig.value.excludedIds = []
  showToast('Restored removed chapters')
}

// ==================== DRAG & DROP + TOUCH REORDERING ====================
function ensureCustomOrderSeeded() {
  const cfg = activeConfig.value
  if (cfg.order !== 'custom' || cfg.customOrderIds.length === 0) {
    cfg.customOrderIds = bookMemories.value.map((m) => m.id)
    cfg.order = 'custom'
  }
}

function reorderMemory(fromId: string, toId: string) {
  if (fromId === toId) return
  ensureCustomOrderSeeded()
  const list = [...activeConfig.value.customOrderIds]
  const fromIdx = list.indexOf(fromId)
  const toIdx = list.indexOf(toId)
  if (fromIdx === -1 || toIdx === -1) return
  const [moved] = list.splice(fromIdx, 1)
  list.splice(toIdx, 0, moved!)
  activeConfig.value.customOrderIds = list
  showToast('Updated chapter sequence')
}

function movePageByDelta(id: string, delta: -1 | 1) {
  ensureCustomOrderSeeded()
  const list = [...activeConfig.value.customOrderIds]
  const idx = list.indexOf(id)
  const targetIdx = idx + delta
  if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return
  const [moved] = list.splice(idx, 1)
  list.splice(targetIdx, 0, moved!)
  activeConfig.value.customOrderIds = list
  jumpToChapter(targetIdx)
}

function onPageDragStart(id: string, e: DragEvent) {
  draggingId.value = id
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', id)
  }
}

function onPageDragOver(id: string, e: DragEvent) {
  e.preventDefault()
  dragOverId.value = id
}

function onPageDrop(targetId: string, e: DragEvent) {
  e.preventDefault()
  const fromId = e.dataTransfer?.getData('text/plain') || draggingId.value
  draggingId.value = null
  dragOverId.value = null
  if (fromId) reorderMemory(fromId, targetId)
}

function onPageDragEnd() {
  draggingId.value = null
  dragOverId.value = null
}

// ==================== DOWNLOAD COMPILATION (HTML / PRINT PDF / JSON) ====================
function escapeHtml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildPrintableHtmlBook(): string {
  const cfg = activeConfig.value
  const tocHtml = bookMemories.value
    .map(
      (m, i) => `
      <li style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed #e2e8f0;font-size:13px;">
        <span><strong>${String(i + 1).padStart(2, '0')}.</strong> ${escapeHtml(m.title)}</span>
        <span style="color:#64748b;">${escapeHtml(formatShortDate(m.createdAtMs))}</span>
      </li>`,
    )
    .join('')

  const pagesHtml = bookMemories.value
    .map(
      (m, i) => `
      <article style="page-break-before:always;background:#fffdf8;border:1px solid #e2e8f0;border-radius:18px;padding:34px;margin:24px auto;max-width:720px;">
        <div style="display:flex;justify-content:space-between;font-size:12px;color:#6366f1;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;">
          <span>Chapter ${String(i + 1).padStart(2, '0')} · ${escapeHtml(m.category)}</span>
          <span style="color:#64748b;">${escapeHtml(formatShortDate(m.createdAtMs))} (${escapeHtml(m.savedAgo)})</span>
        </div>
        <h2 style="font-size:24px;margin:12px 0 8px;color:#0f172a;">${escapeHtml(m.title)}</h2>
        ${m.price ? `<div style="display:inline-block;background:#eef2ff;color:#1d4ed8;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:14px;">${escapeHtml(m.price)}</div>` : ''}
        ${m.image ? `<img src="${m.image}" alt="${escapeHtml(m.title)}" style="width:100%;max-height:360px;object-fit:cover;border-radius:14px;margin:10px 0 16px;" />` : ''}
        <p style="font-size:15px;line-height:1.7;color:#334155;">${escapeHtml(m.notes)}</p>
        ${m.location ? `<p style="font-size:12px;color:#b45309;font-weight:600;margin-top:12px;">Location: ${escapeHtml(m.location)}</p>` : ''}
        <div style="margin-top:18px;padding-top:12px;border-top:1px solid #f1f5f9;font-size:11px;color:#94a3b8;display:flex;justify-content:space-between;">
          <span>${m.tags.map((t) => `#${escapeHtml(t)}`).join(' ')}</span>
          <span>Page ${i + 1} of ${bookMemories.value.length}</span>
        </div>
      </article>`,
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(cfg.title)}</title>
  <style>
    body { font-family: 'Plus Jakarta Sans', Georgia, serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px 16px; }
    @media print { body { background: #ffffff; padding: 0; } article, .cover { box-shadow: none !important; } }
  </style>
</head>
<body>
  <section class="cover" style="background:#1e3a8a;color:#ffffff;border-radius:18px;padding:56px 40px;margin:0 auto 28px;max-width:720px;text-align:center;">
    <p style="font-size:11px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;opacity:0.85;">#${escapeHtml(selectedSpace.value)} · ${activeTheme.value.seriesLabel}</p>
    <h1 style="font-size:36px;margin:18px 0 12px;color:#ffffff;">${escapeHtml(cfg.title)}</h1>
    <p style="font-size:15px;color:#e0e7ff;margin:0 auto 24px;max-width:520px;">${escapeHtml(cfg.subtitle)}</p>
    <p style="font-size:12px;color:#fde68a;font-weight:700;">By ${escapeHtml(cfg.author)} · ${escapeHtml(dateSpanLabel.value)} · ${bookMemories.value.length} Memories</p>
  </section>
  <section style="page-break-before:always;background:#fffdf8;border:1px solid #e2e8f0;border-radius:18px;padding:34px;margin:0 auto 28px;max-width:720px;">
    <p style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#64748b;margin-bottom:12px;">Inside This Album</p>
    <ul style="list-style:none;padding:0;margin:0;">${tocHtml}</ul>
  </section>
  ${pagesHtml}
</body>
</html>`
}

function downloadHtmlBook() {
  isDownloadMenuOpen.value = false
  const html = buildPrintableHtmlBook()
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const slug =
    activeConfig.value.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
    'memory-book'
  link.href = url
  link.download = `${slug}.html`
  link.click()
  URL.revokeObjectURL(url)
  showToast(`Downloaded ${selectedSpace.value} HTML Book`)
}

function printOrSavePdf() {
  isDownloadMenuOpen.value = false
  const html = buildPrintableHtmlBook()
  const printWin = window.open('', '_blank', 'width=900,height=720')
  if (!printWin) {
    showToast('Allow popups to open Print / Save as PDF view')
    return
  }
  printWin.document.open()
  printWin.document.write(html)
  printWin.document.close()
  printWin.focus()
  setTimeout(() => {
    printWin.print()
  }, 350)
}

function downloadJsonBook() {
  isDownloadMenuOpen.value = false
  const cfg = activeConfig.value
  const payload = {
    space: selectedSpace.value,
    title: cfg.title,
    subtitle: cfg.subtitle,
    by: cfg.author,
    sequenceOrder: cfg.order,
    compiledAt: new Date().toISOString(),
    memories: bookMemories.value.map((m, idx) => ({
      order: idx + 1,
      date: formatShortDate(m.createdAtMs),
      ...m,
    })),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${selectedSpace.value.toLowerCase().replace(/\s+/g, '-')}-book.json`
  link.click()
  URL.revokeObjectURL(url)
  showToast('Downloaded JSON compilation')
}

function handleOutsideClick(e: MouseEvent) {
  if (downloadMenuRef.value && !downloadMenuRef.value.contains(e.target as Node)) {
    isDownloadMenuOpen.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') return
  if (e.key === 'ArrowRight') {
    if (!isBookOpen.value) openBookToSpread(0)
    else flipSpread(activeSpread.value + 1, 'next')
  }
  if (e.key === 'ArrowLeft' && isBookOpen.value) {
    flipSpread(activeSpread.value - 1, 'prev')
  }
}

watch(
  () => route.params.space,
  (spaceParam) => {
    if (typeof spaceParam === 'string') {
      const decoded = decodeURIComponent(spaceParam)
      const match = spaces.value.find((s) => s.toLowerCase() === decoded.toLowerCase())
      if (match && match !== selectedSpace.value) {
        selectedSpace.value = match
        isBookOpen.value = false
        coverSwungOpen.value = false
        activeSpread.value = 0
      }
    }
  },
)

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideClick)
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutsideClick)
  window.removeEventListener('keydown', handleKeydown)
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<template>
  <div class="mx-auto w-full max-w-[1480px]">
    <!-- ==================== TOP BOOK STUDIO HEADER ==================== -->
    <div class="space-y-5">
      <!-- Row 1: Back + Title on Left, Download CTA Flush Right -->
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-brand-indigo"
            @click="router.push('/dashboard')"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span>Back to Vault</span>
          </button>

          <div class="mt-2 flex flex-wrap items-center gap-2 text-brand-indigo">
            <BookOpen class="h-5 w-5 shrink-0" />
            <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
              {{ selectedSpace }} Book
            </h1>
          </div>
          <p class="mt-1 text-xs text-slate-500">
            Turn each Vault Space into a personal photo portfolio &amp; event compilation — editable, draggable &amp; downloadable.
          </p>
        </div>

        <!-- Download Dropdown (Flush Right on Row 1) -->
        <div ref="downloadMenuRef" data-tour="book-download" class="relative shrink-0 self-end sm:self-center">
          <BaseButton
            variant="primary"
            size="md"
            sheen
            :disabled="bookMemories.length === 0"
            @click="isDownloadMenuOpen = !isDownloadMenuOpen"
          >
            <Download class="relative h-4 w-4" />
            <span class="relative">Download Book</span>
          </BaseButton>

          <div
            v-if="isDownloadMenuOpen"
            role="menu"
            class="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_20px_45px_-14px_rgba(15,23,42,0.25)] ring-1 ring-slate-900/5"
          >
            <button
              type="button"
              role="menuitem"
              class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50/70 hover:text-brand-deep"
              @click="printOrSavePdf"
            >
              <Printer class="h-4 w-4 text-brand-indigo" />
              <div>
                <p class="font-bold">Print / Save as PDF</p>
                <p class="text-[10px] font-medium text-slate-400">Hardbound cover + chapters</p>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50/70 hover:text-brand-deep"
              @click="downloadHtmlBook"
            >
              <FileCode2 class="h-4 w-4 text-brand-indigo" />
              <div>
                <p class="font-bold">Download HTML Book</p>
                <p class="text-[10px] font-medium text-slate-400">Offline-readable styled book</p>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50/70 hover:text-brand-deep"
              @click="downloadJsonBook"
            >
              <FileJson class="h-4 w-4 text-brand-indigo" />
              <div>
                <p class="font-bold">Export JSON Sequence</p>
                <p class="text-[10px] font-medium text-slate-400">Ordered data compilation</p>
              </div>
            </button>
          </div>
        </div>
      </div>

      <!-- Row 2: Clean Aligned Category Book & Sequence Selectors -->
      <div data-tour="book-controls" class="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
        <BaseSelect
          id="book-space-select"
          :model-value="selectedSpace"
          :options="spaceOptions"
          label="Vault Book (Category)"
          :icon="Hash"
          @update:model-value="handleSpaceChange"
        />
        <BaseSelect
          id="book-order-select"
          :model-value="activeConfig.order"
          :options="orderOptions"
          label="Sequence"
          :icon="ArrowUpDown"
          @update:model-value="handleOrderChange"
        />
      </div>
    </div>

    <!-- ==================== UNIFIED 3D PHYSICAL BOOK STAGE (EXACT SAME SIZE CLOSED & OPEN, ZERO FADE) ==================== -->
    <div
      class="mt-8 overflow-x-clip py-2"
      style="perspective: 2200px"
      @touchstart.passive="onBookTouchStart"
      @touchend.passive="onBookTouchEnd"
    >
      <div
        ref="bookStageRef"
        :data-tour="coverSwungOpen ? 'book-cover' : undefined"
        class="relative mx-auto w-full max-w-[980px] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :class="!isBookOpen ? 'lg:-translate-x-1/4' : 'translate-x-0'"
        style="transform-style: preserve-3d"
      >
        <!-- Book Outer Frame (always exact same min-h-[580px] closed & open!) -->
        <div
          class="relative min-h-[580px] rounded-[24px] transition-all duration-500"
          :class="
            isBookOpen
              ? 'border border-amber-200/75 bg-[#efe7d8] p-2 shadow-[0_28px_70px_-22px_rgba(15,23,42,0.28)] sm:p-3'
              : 'p-0 lg:p-3'
          "
          style="transform-style: preserve-3d"
        >
          <!-- ==================== INNER OPEN TWO-PAGE SPREAD (SITS SOLIDLY UNDERNEATH THE COVER) ==================== -->
          <div
            class="relative grid min-h-[560px] grid-cols-1 overflow-hidden rounded-[18px] border border-amber-900/10 bg-[#fffdf8] lg:grid-cols-2"
            :class="!isBookOpen && !isFlipping ? 'invisible lg:visible lg:bg-transparent lg:border-transparent' : ''"
            style="perspective: 2000px; transform-style: preserve-3d"
          >
            <!-- Realistic 3D Turning Paper Leaf Sweeping Across the Center Spine (Spread-to-Spread) -->
            <div
              v-if="isFlipping && coverSwungOpen"
              ref="turnShadowRef"
              aria-hidden="true"
              class="pointer-events-none absolute inset-0 z-30 bg-slate-950 opacity-0"
            />
            <div
              v-if="isFlipping && coverSwungOpen"
              ref="turnSheetRef"
              aria-hidden="true"
              class="pointer-events-none absolute inset-y-0 z-40 w-full border border-amber-900/15 bg-gradient-to-br from-[#fffdf8] via-[#faf4e8] to-[#f2e8d5] lg:w-1/2"
              :class="
                flipDirection === 'next'
                  ? 'right-0 rounded-r-[18px]'
                  : 'left-0 rounded-l-[18px]'
              "
              :style="{
                transformOrigin: flipDirection === 'next' ? 'left center' : 'right center',
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'visible',
              }"
            >
              <div class="flex h-full flex-col justify-between p-8 opacity-45">
                <div class="space-y-3">
                  <div class="h-2.5 w-24 rounded-full bg-amber-900/15" />
                  <div class="h-36 w-full rounded-xl bg-amber-900/[0.06]" />
                  <div class="h-3 w-3/4 rounded-full bg-amber-900/15" />
                  <div class="h-2 w-full rounded-full bg-amber-900/10" />
                  <div class="h-2 w-5/6 rounded-full bg-amber-900/10" />
                </div>
                <div class="h-px w-full bg-amber-900/15" />
              </div>
            </div>

            <!-- Center Spine Crease Shadow (only visible when book is open) -->
            <div
              v-if="isBookOpen"
              aria-hidden="true"
              class="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-12 -translate-x-1/2 bg-gradient-to-r from-transparent via-slate-900/[0.08] to-transparent lg:block"
            />
            <div
              v-if="isBookOpen"
              aria-hidden="true"
              class="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-px -translate-x-1/2 bg-amber-900/15 lg:block"
            />

            <!-- LEFT PAGE: Table of Contents (Spread 0) OR Left Memory Page (hidden while closed so closed book shows only right-half cover) -->
            <div
              class="flex flex-col justify-between border-b border-amber-900/10 bg-[#fffdf8] p-6 sm:p-8 lg:border-r lg:border-b-0"
              :class="!coverSwungOpen ? 'invisible' : 'visible'"
            >
                <!-- Spread 0 Left: Table of Contents & Book Abstract -->
                <template v-if="currentOpenSpread.isTocSpread">
                  <div>
                    <div class="flex items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
                      <div>
                        <p class="text-[11px] font-bold text-brand-indigo">
                          #{{ selectedSpace }}
                        </p>
                        <h2 class="font-display mt-0.5 text-lg font-extrabold text-slate-950">
                          Inside This Book
                        </h2>
                      </div>
                      <button
                        type="button"
                        class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-[11px] font-bold text-amber-900 transition-colors hover:bg-amber-100"
                        @click="closeToCover"
                      >
                        <BookOpen class="h-3 w-3" />
                        <span>View Cover</span>
                      </button>
                    </div>

                    <p class="mt-3 text-xs leading-relaxed text-slate-500">
                      {{ activeConfig.subtitle }}
                    </p>

                    <ol v-if="bookMemories.length > 0" class="mt-4 max-h-[340px] space-y-1.5 overflow-y-auto pr-1">
                      <li v-for="(mem, idx) in bookMemories" :key="`toc-${mem.id}`">
                        <button
                          type="button"
                          class="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-indigo-50/60"
                          @click="jumpToChapter(idx)"
                        >
                          <div class="flex min-w-0 items-center gap-2.5">
                            <span class="font-mono text-xs font-extrabold text-brand-indigo">
                              {{ String(idx + 1).padStart(2, '0') }}
                            </span>
                            <span class="truncate text-xs font-bold text-slate-800 group-hover:text-brand-deep sm:text-sm">
                              {{ mem.title }}
                            </span>
                          </div>
                          <span class="shrink-0 text-[11px] font-medium text-slate-400">
                            {{ formatShortDate(mem.createdAtMs) }}
                          </span>
                        </button>
                      </li>
                    </ol>

                    <div
                      v-else
                      class="mt-8 rounded-2xl border border-dashed border-amber-200 p-8 text-center text-xs text-slate-500"
                    >
                      No memories in <strong>#{{ selectedSpace }}</strong> yet. Capture one to add Chapter 01.
                    </div>
                  </div>

                  <div class="mt-6 flex items-center justify-between border-t border-amber-900/10 pt-3 text-[11px] font-semibold text-slate-400">
                    <span>By {{ activeConfig.author }}</span>
                    <span>{{ bookMemories.length }} {{ bookMemories.length === 1 ? 'Memory' : 'Memories' }}</span>
                  </div>
                </template>

                <!-- Spread 1+ Left: Memory Page -->
                <template v-else-if="currentOpenSpread.left">
                  <div>
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="font-mono text-xs font-extrabold text-brand-indigo">
                          #{{ String(currentOpenSpread.leftNum).padStart(2, '0') }}
                        </span>
                        <span class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-deep">
                          {{ currentOpenSpread.left.category }}
                        </span>
                        <span
                          v-if="currentOpenSpread.left.price"
                          class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                        >
                          <component
                            :is="getDetailBadgeIcon(currentOpenSpread.left.price, currentOpenSpread.left.detailKind)"
                            class="h-3 w-3 text-brand-indigo"
                          />
                          <span>{{ currentOpenSpread.left.price }}</span>
                        </span>
                      </div>
                      <div class="flex items-center gap-1">
                        <button
                          type="button"
                          title="Full edit"
                          aria-label="Edit chapter"
                          class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-brand-deep"
                          @click="editingMemory = currentOpenSpread.left"
                        >
                          <Pencil class="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Remove from book"
                          aria-label="Remove chapter"
                          class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          @click="removeFromBook(currentOpenSpread.left.id)"
                        >
                          <X class="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div class="mt-4 overflow-hidden rounded-2xl border border-amber-900/10 bg-white p-1.5 shadow-xs">
                      <img
                        v-if="currentOpenSpread.left.image"
                        :src="currentOpenSpread.left.image"
                        :alt="currentOpenSpread.left.title"
                        class="aspect-[16/10] w-full rounded-xl object-cover"
                      />
                      <div v-else class="flex aspect-[16/10] w-full items-center justify-center rounded-xl bg-slate-50 text-brand-indigo">
                        <Scan class="h-6 w-6" />
                      </div>
                    </div>

                    <div v-if="inlineEditId === currentOpenSpread.left.id" class="mt-4 space-y-2.5">
                      <input
                        v-model="inlineTitleDraft"
                        type="text"
                        class="font-display w-full rounded-xl border border-brand-indigo bg-white px-3 py-1.5 text-base font-extrabold text-slate-950 focus:outline-none"
                      />
                      <textarea
                        v-model="inlineNotesDraft"
                        rows="3"
                        class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-700 focus:border-brand-indigo focus:outline-none"
                      />
                      <div class="flex justify-end gap-2">
                        <BaseButton variant="ghost" size="sm" @click="inlineEditId = null">Cancel</BaseButton>
                        <BaseButton variant="primary" size="sm" @click="saveInlineEdit(currentOpenSpread.left)">
                          <Check class="h-3.5 w-3.5" />
                          <span>Save</span>
                        </BaseButton>
                      </div>
                    </div>

                    <div
                      v-else
                      class="mt-4 -m-1 cursor-text rounded-xl p-1 transition-colors hover:bg-amber-50/70"
                      title="Click to quick-edit"
                      @click="startInlineEdit(currentOpenSpread.left)"
                    >
                      <h3 class="font-display text-lg font-extrabold text-slate-950">
                        {{ currentOpenSpread.left.title }}
                      </h3>
                      <p class="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {{ currentOpenSpread.left.notes }}
                      </p>
                    </div>

                    <div class="mt-3.5 flex flex-wrap gap-1.5">
                      <span
                        v-if="currentOpenSpread.left.location"
                        class="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800"
                      >
                        <MapPin class="h-3 w-3" />
                        <span>{{ currentOpenSpread.left.location }}</span>
                      </span>
                      <span
                        v-for="tag in currentOpenSpread.left.tags"
                        :key="tag"
                        class="rounded-md bg-slate-100/90 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                      >
                        #{{ tag }}
                      </span>
                    </div>
                  </div>

                  <div class="mt-6 flex items-center justify-between border-t border-amber-900/10 pt-3 text-[11px] font-medium text-slate-400">
                    <span>{{ formatShortDate(currentOpenSpread.left.createdAtMs) }} · {{ currentOpenSpread.left.savedAgo }}</span>
                    <span class="font-mono font-bold text-slate-500">
                      Page {{ currentOpenSpread.leftNum }} / {{ bookMemories.length }}
                    </span>
                  </div>
                </template>
              </div>

              <!-- RIGHT PAGE: Chapter 01 (on Spread 0) OR Right Memory Page (Spread 1+) -->
              <div class="flex flex-col justify-between p-6 sm:p-8">
                <template v-if="currentOpenSpread.right">
                  <div>
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="font-mono text-xs font-extrabold text-brand-indigo">
                          #{{ String(currentOpenSpread.rightNum).padStart(2, '0') }}
                        </span>
                        <span class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-deep">
                          {{ currentOpenSpread.right.category }}
                        </span>
                        <span
                          v-if="currentOpenSpread.right.price"
                          class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800"
                        >
                          <component
                            :is="getDetailBadgeIcon(currentOpenSpread.right.price, currentOpenSpread.right.detailKind)"
                            class="h-3 w-3 text-brand-indigo"
                          />
                          <span>{{ currentOpenSpread.right.price }}</span>
                        </span>
                      </div>
                      <div class="flex items-center gap-1">
                        <button
                          type="button"
                          title="Full edit"
                          aria-label="Edit chapter"
                          class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-brand-deep"
                          @click="editingMemory = currentOpenSpread.right"
                        >
                          <Pencil class="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Remove from book"
                          aria-label="Remove chapter"
                          class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          @click="removeFromBook(currentOpenSpread.right.id)"
                        >
                          <X class="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div class="mt-4 overflow-hidden rounded-2xl border border-amber-900/10 bg-white p-1.5 shadow-xs">
                      <img
                        v-if="currentOpenSpread.right.image"
                        :src="currentOpenSpread.right.image"
                        :alt="currentOpenSpread.right.title"
                        class="aspect-[16/10] w-full rounded-xl object-cover"
                      />
                      <div v-else class="flex aspect-[16/10] w-full items-center justify-center rounded-xl bg-slate-50 text-brand-indigo">
                        <Scan class="h-6 w-6" />
                      </div>
                    </div>

                    <div v-if="inlineEditId === currentOpenSpread.right.id" class="mt-4 space-y-2.5">
                      <input
                        v-model="inlineTitleDraft"
                        type="text"
                        class="font-display w-full rounded-xl border border-brand-indigo bg-white px-3 py-1.5 text-base font-extrabold text-slate-950 focus:outline-none"
                      />
                      <textarea
                        v-model="inlineNotesDraft"
                        rows="3"
                        class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-700 focus:border-brand-indigo focus:outline-none"
                      />
                      <div class="flex justify-end gap-2">
                        <BaseButton variant="ghost" size="sm" @click="inlineEditId = null">Cancel</BaseButton>
                        <BaseButton variant="primary" size="sm" @click="saveInlineEdit(currentOpenSpread.right)">
                          <Check class="h-3.5 w-3.5" />
                          <span>Save</span>
                        </BaseButton>
                      </div>
                    </div>

                    <div
                      v-else
                      class="mt-4 -m-1 cursor-text rounded-xl p-1 transition-colors hover:bg-amber-50/70"
                      title="Click to quick-edit"
                      @click="startInlineEdit(currentOpenSpread.right)"
                    >
                      <h3 class="font-display text-lg font-extrabold text-slate-950">
                        {{ currentOpenSpread.right.title }}
                      </h3>
                      <p class="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {{ currentOpenSpread.right.notes }}
                      </p>
                    </div>

                    <div class="mt-3.5 flex flex-wrap gap-1.5">
                      <span
                        v-if="currentOpenSpread.right.location"
                        class="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800"
                      >
                        <MapPin class="h-3 w-3" />
                        <span>{{ currentOpenSpread.right.location }}</span>
                      </span>
                      <span
                        v-for="tag in currentOpenSpread.right.tags"
                        :key="tag"
                        class="rounded-md bg-slate-100/90 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                      >
                        #{{ tag }}
                      </span>
                    </div>
                  </div>

                  <div class="mt-6 flex items-center justify-between border-t border-amber-900/10 pt-3 text-[11px] font-medium text-slate-400">
                    <span>{{ formatShortDate(currentOpenSpread.right.createdAtMs) }} · {{ currentOpenSpread.right.savedAgo }}</span>
                    <span class="font-mono font-bold text-slate-500">
                      Page {{ currentOpenSpread.rightNum }} / {{ bookMemories.length }}
                    </span>
                  </div>
                </template>

                <!-- Blank Endleaf -->
                <div
                  v-else
                  class="flex h-full min-h-[280px] flex-col items-center justify-center text-center text-slate-400"
                >
                  <BookOpen class="h-7 w-7 text-amber-300" />
                  <p class="font-display mt-3 text-sm font-bold text-slate-500">
                    End of #{{ selectedSpace }} Book
                  </p>
                  <p class="mt-1 text-xs text-slate-400">
                    {{ bookMemories.length }} {{ bookMemories.length === 1 ? 'chapter' : 'chapters' }} · Ready to download
                  </p>
                </div>
              </div>
            </div>

            <!-- ==================== 3D HINGED HARDBOUND COVER LEAF (EXACT SAME SIZE AS RIGHT HALF, ZERO FADE!) ==================== -->
            <div
              v-if="!coverSwungOpen"
              ref="coverLeafRef"
              data-tour="book-cover"
              class="absolute inset-y-0 right-0 z-30 w-full lg:w-1/2"
              style="transform-origin: left center; transform-style: preserve-3d"
            >
              <!-- FRONT FACE: Textured Hardbound Research Cover + Spine + Stacked Page Edges -->
              <div
                class="absolute inset-0 flex items-stretch"
                style="backface-visibility: hidden"
              >
                <!-- Bound Hardcover Spine (Left Edge) -->
                <div
                  class="relative z-10 flex w-9 shrink-0 flex-col items-center justify-between rounded-l-[18px] bg-gradient-to-b py-6 shadow-[inset_-6px_0_12px_rgba(0,0,0,0.45)] sm:w-11"
                  :class="activeTheme.spineBg"
                >
                  <div class="w-full space-y-1.5 px-1.5">
                    <div class="h-[2px] w-full bg-amber-200/45" />
                    <div class="h-px w-full bg-amber-200/25" />
                  </div>

                  <span
                    class="font-display text-[11px] font-bold tracking-[0.18em] uppercase [writing-mode:vertical-rl] rotate-180"
                    :class="activeTheme.foilText"
                  >
                    {{ selectedSpace }}
                  </span>

                  <div class="w-full space-y-1.5 px-1.5">
                    <div class="h-px w-full bg-amber-200/25" />
                    <div class="h-[2px] w-full bg-amber-200/45" />
                  </div>
                </div>

                <!-- Hardbound Linen Front Cover Board -->
                <div
                  class="relative z-10 flex flex-1 flex-col justify-between overflow-hidden rounded-r-[16px] bg-gradient-to-br p-6 text-white shadow-[0_30px_70px_-18px_rgba(15,23,42,0.52)] sm:p-7"
                  :class="activeTheme.coverBg"
                >
                  <div
                    aria-hidden="true"
                    class="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:6px_6px] opacity-60"
                  />
                  <div
                    aria-hidden="true"
                    class="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/35 via-white/5 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    class="pointer-events-none absolute right-9 -bottom-1 h-8 w-4 rounded-t-xs opacity-90 shadow-md"
                    :class="activeTheme.ribbonBg"
                  />

                  <div
                    class="relative z-10 flex flex-1 flex-col justify-between rounded-xl border p-5 sm:p-6"
                    :class="activeTheme.foilBorder"
                  >
                    <!-- Top Series Header -->
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2">
                        <img
                          :src="mainLogo"
                          alt="WhatWasIT?"
                          class="h-6 w-6 rounded-md bg-white/15 p-0.5 object-contain"
                        />
                        <span
                          class="text-[10px] font-bold tracking-[0.16em] uppercase"
                          :class="activeTheme.foilText"
                        >
                          {{ activeTheme.seriesLabel }}
                        </span>
                      </div>
                      <span
                        class="rounded-full border px-2.5 py-0.5 text-[10px] font-bold"
                        :class="activeTheme.badgeBg"
                      >
                        {{ bookMemories.length }} {{ bookMemories.length === 1 ? 'moment' : 'moments' }}
                      </span>
                    </div>

                    <!-- Center Portfolio / Event Cover Title Plate -->
                    <div class="my-6 text-center">
                      <span
                        class="inline-block rounded-full border px-3 py-0.5 text-[11px] font-bold"
                        :class="activeTheme.badgeBg"
                      >
                        #{{ selectedSpace }}
                      </span>

                      <input
                        v-model="activeConfig.title"
                        type="text"
                        aria-label="Book title"
                        class="font-display mt-5 w-full border-b border-transparent bg-transparent text-center text-2xl font-extrabold tracking-tight text-white transition-colors hover:border-white/40 focus:border-white focus:outline-none sm:text-3xl"
                      />

                      <textarea
                        v-model="activeConfig.subtitle"
                        rows="2"
                        aria-label="Book subtitle"
                        class="mt-3 w-full resize-none border-b border-transparent bg-transparent text-center text-xs leading-relaxed text-white/85 transition-colors hover:border-white/40 focus:border-white focus:outline-none sm:text-sm"
                      />

                      <p class="mt-3 text-[10px] font-medium text-white/60">
                        Click title or caption to customize your cover
                      </p>
                    </div>

                    <!-- Bottom Imprint -->
                    <div class="border-t pt-4" :class="activeTheme.foilBorder">
                      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/90">
                        <div class="flex items-center gap-1.5">
                          <span class="text-white/65">By</span>
                          <input
                            v-model="activeConfig.author"
                            type="text"
                            aria-label="Compiled by"
                            class="w-32 border-b border-transparent bg-transparent font-bold text-white hover:border-white/40 focus:border-white focus:outline-none"
                          />
                        </div>
                        <span class="inline-flex items-center gap-1 text-[11px] text-white/80">
                          <Calendar class="h-3 w-3" />
                          <span>{{ dateSpanLabel }}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Realistic Stacked Paper Page Edges (Right Edge) -->
                <div
                  aria-hidden="true"
                  class="my-2.5 w-3.5 shrink-0 rounded-r-md border-y border-r border-amber-900/20 bg-[repeating-linear-gradient(90deg,#fffdf8_0px,#fffdf8_1.5px,#e7dfd1_1.5px,#e7dfd1_3px)] shadow-md"
                />
              </div>

              <!-- INSIDE BACK FACE OF COVER (Visible as the cover physically flips past 90deg -> 180deg!) -->
              <div
                aria-hidden="true"
                class="absolute inset-0 flex flex-col justify-between rounded-l-[18px] border border-amber-900/15 bg-gradient-to-br from-[#f6efe2] via-[#fffdf8] to-[#f1e7d5] p-8 shadow-inner"
                style="transform: rotateY(180deg); backface-visibility: hidden"
              >
                <div class="h-full w-full rounded-xl border border-amber-900/10 p-6 opacity-60">
                  <p class="text-[11px] font-bold text-amber-900/60">
                    #{{ selectedSpace }} · {{ activeConfig.author }}
                  </p>
                  <div class="mt-6 space-y-2.5">
                    <div class="h-2.5 w-32 rounded-full bg-amber-900/10" />
                    <div class="h-2 w-48 rounded-full bg-amber-900/10" />
                    <div class="h-2 w-40 rounded-full bg-amber-900/10" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      <!-- Book Controls Below Stage (Open Book when closed, Spread Flip when open) -->
      <div class="mt-5 flex flex-wrap items-center justify-center gap-3">
        <BaseButton
          v-if="!isBookOpen"
          variant="primary"
          size="md"
          sheen
          @click="openBookToSpread(0)"
        >
          <BookOpen class="relative h-4 w-4" />
          <span class="relative">Open Book</span>
          <ArrowRight class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </BaseButton>

        <template v-else>
          <BaseButton variant="secondary" size="sm" @click="flipSpread(activeSpread - 1, 'prev')">
            <ChevronLeft class="h-4 w-4" />
            <span>{{ activeSpread === 0 ? 'Close Cover' : 'Prev Spread' }}</span>
          </BaseButton>

          <span class="text-xs font-bold text-slate-600">
            {{
              activeSpread === 0
                ? 'Index & #01'
                : `Spread ${activeSpread + 1} of ${openSpreads.length}`
            }}
          </span>

          <BaseButton
            variant="secondary"
            size="sm"
            :disabled="activeSpread >= openSpreads.length - 1"
            @click="flipSpread(activeSpread + 1, 'next')"
          >
            <span>Next Spread</span>
            <ChevronRight class="h-4 w-4" />
          </BaseButton>
        </template>
      </div>
    </div>

    <!-- ==================== DRAGGABLE CHAPTER SEQUENCE ORGANIZER ==================== -->
    <section data-tour="book-organizer" class="mt-8 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <GripVertical class="h-4 w-4 text-brand-indigo" />
          <h2 class="font-display text-sm font-extrabold text-slate-950">
            #{{ selectedSpace }} Chapter Sequence
          </h2>
          <span class="text-xs text-slate-400">
            Drag to reorder chapters (or tap arrows on mobile)
          </span>
        </div>

        <BaseButton
          v-if="excludedCount > 0"
          variant="ghost"
          size="sm"
          @click="restoreExcludedPages"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          <span>Restore {{ excludedCount }} removed</span>
        </BaseButton>
      </div>

      <div v-if="bookMemories.length > 0" class="mt-4 flex gap-3 overflow-x-auto pb-2">
        <div
          v-for="(mem, idx) in bookMemories"
          :key="`seq-${mem.id}`"
          draggable="true"
          class="group flex w-44 shrink-0 cursor-grab flex-col rounded-2xl border bg-slate-50/70 p-2.5 transition-all active:cursor-grabbing"
          :class="[
            draggingId === mem.id
              ? 'opacity-45'
              : dragOverId === mem.id
                ? 'border-brand-indigo bg-indigo-50/70 ring-2 ring-brand-indigo/25'
                : 'border-slate-200/85 hover:border-brand-indigo/40 hover:bg-white',
          ]"
          @dragstart="onPageDragStart(mem.id, $event)"
          @dragover="onPageDragOver(mem.id, $event)"
          @drop="onPageDrop(mem.id, $event)"
          @dragend="onPageDragEnd"
          @click="jumpToChapter(idx)"
        >
          <div class="relative overflow-hidden rounded-xl bg-slate-100">
            <img
              v-if="mem.image"
              :src="mem.image"
              :alt="mem.title"
              draggable="false"
              class="aspect-[16/10] w-full object-cover"
            />
            <div v-else class="flex aspect-[16/10] w-full items-center justify-center text-brand-indigo">
              <Scan class="h-4 w-4" />
            </div>
            <span class="absolute top-1.5 left-1.5 rounded-md bg-slate-950/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              {{ String(idx + 1).padStart(2, '0') }}
            </span>
          </div>

          <p class="mt-2 truncate text-xs font-bold text-slate-900">{{ mem.title }}</p>
          <p class="truncate text-[10px] text-slate-400">{{ formatShortDate(mem.createdAtMs) }}</p>

          <div class="mt-2 flex items-center justify-between border-t border-slate-200/60 pt-1.5">
            <button
              type="button"
              aria-label="Move chapter earlier"
              :disabled="idx === 0"
              class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-indigo-50 hover:text-brand-deep disabled:opacity-30"
              @click.stop="movePageByDelta(mem.id, -1)"
            >
              <ChevronLeft class="h-3.5 w-3.5" />
            </button>
            <GripVertical class="h-3.5 w-3.5 text-slate-300" />
            <button
              type="button"
              aria-label="Move chapter later"
              :disabled="idx === bookMemories.length - 1"
              class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-indigo-50 hover:text-brand-deep disabled:opacity-30"
              @click.stop="movePageByDelta(mem.id, 1)"
            >
              <ChevronRight class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <p v-else class="mt-3 text-xs text-slate-400">
        No chapters in #{{ selectedSpace }} yet. Switch Vault Book above or add a capture to this Space.
      </p>
    </section>

    <!-- Full Memory Edit Modal -->
    <EditMemoryModal
      :open="Boolean(editingMemory)"
      :memory="editingMemory"
      :spaces="spaces"
      @close="editingMemory = null"
      @save="handleSaveEditModal"
    />

    <!-- Transient Toast -->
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
