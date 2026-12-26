  import { computed, ref } from 'vue'
import type { AiChatMessage } from '@/@types/ai'
import type { OrganizedFileEntry } from '@/@types/files'
import type { DemoMemory, MemoryDetailKind } from '@/@types/vault'
import { useVaultStore } from '@/composables/useVaultStore'
import { useFileOrganizer, formatBytesCompact } from '@/composables/useFileOrganizer'
import { useToast } from '@/composables/useToast'
import { api } from '@/services/api'

export type { AiChatMessage }

const MAX_VISIBLE_CARDS = 3
const MAX_CHAT_HISTORY = 24

const SYNONYM_GROUPS: string[][] = [
  ['shoe', 'shoes', 'sneaker', 'sneakers', 'footwear', 'kicks'],
  ['ojt', 'dtr', 'intern', 'internship', 'hours', 'hrs', 'timesheet'],
  ['food', 'ramen', 'cafe', 'coffee', 'eat', 'meal', 'restaurant', 'recipe'],
  ['pdf', 'doc', 'docx', 'document', 'documents', 'report', 'invoice', 'receipt', 'file', 'files'],
  ['pic', 'photo', 'image', 'images', 'png', 'jpg', 'jpeg', 'screenshot', 'screenshots', 'snip'],
  ['buy', 'shop', 'shopping', 'price', 'keyboard', 'desk', 'wishlist', 'order'],
  ['run', 'running', 'gym', 'workout', 'fitness', 'km', 'steps'],
  ['code', 'tutorial', 'study', 'learning', 'notes', 'guide', 'course'],
  ['trip', 'travel', 'place', 'places', 'hotel', 'flight', 'map'],
]

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function expandTokens(text: string): string[] {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9₱.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2)

  const expanded = new Set<string>(base)
  for (const token of base) {
    for (const group of SYNONYM_GROUPS) {
      if (group.includes(token)) {
        for (const syn of group) expanded.add(syn)
      }
    }
  }
  return Array.from(expanded)
}

function parseScreenshotIntent(prompt: string, existingSpaces: string[]) {
  const raw = prompt.trim()
  const lower = raw.toLowerCase()

  // 1. Detect detail value (price / duration / metric)
  let price: string | undefined
  let detailKind: MemoryDetailKind | undefined

  const pesoMatch = raw.match(/(?:₱|php\s*|p\s*)(\d[\d,]*(?:\.\d{1,2})?)/i)
  const dollarMatch = raw.match(/\$(\d[\d,]*(?:\.\d{1,2})?)/)
  const durationMatch = raw.match(/(\d+(?:\.\d+)?)\s*(hrs?|hours?|mins?|minutes?)/i)
  const metricMatch = raw.match(/(\d+(?:\.\d+)?)\s*(km|kg|lbs|steps|cal|kcal)/i)

  if (pesoMatch) {
    price = `₱${pesoMatch[1]}`
    detailKind = 'price'
  } else if (dollarMatch) {
    price = `$${dollarMatch[1]}`
    detailKind = 'price'
  } else if (durationMatch) {
    const unit = durationMatch[2]!.toLowerCase().startsWith('h') ? 'hrs' : 'mins'
    price = `${durationMatch[1]} ${unit}`
    detailKind = 'duration'
  } else if (metricMatch) {
    price = `${metricMatch[1]} ${metricMatch[2]!.toLowerCase()}`
    detailKind = 'metric'
  }

  // 2. Detect platform source
  let source = 'Vault AI Paste'
  if (/\b(tiktok|tt)\b/i.test(lower)) source = 'TikTok'
  else if (/\b(facebook|fb)\b/i.test(lower)) source = 'Facebook'
  else if (/\b(instagram|insta|ig)\b/i.test(lower)) source = 'Instagram'
  else if (/\b(youtube|yt)\b/i.test(lower)) source = 'YouTube'
  else if (/\b(shopee|lazada)\b/i.test(lower)) source = 'Shopping App'
  else if (/\b(snip|snipping|screen|browser)\b/i.test(lower)) source = 'Desktop Screenshot'

  // 3. Detect best Vault Space
  let category = ''

  // Check explicit "#Space" or "to <Space>" or matching existing space name
  for (const sp of existingSpaces) {
    const spLower = sp.toLowerCase()
    if (lower.includes(`#${spLower}`) || lower.includes(spLower)) {
      category = sp
      break
    }
  }

  if (!category) {
    const rules: Array<{ re: RegExp; preferred: string[] }> = [
      { re: /\b(ojt|dtr|intern|hours|hrs|timesheet)\b/i, preferred: ['OJT Tracker', 'Work', 'Personal'] },
      { re: /\b(shoe|sneaker|keyboard|buy|shop|order|receipt|₱|php|\$)\b/i, preferred: ['Shopping', 'Wishlist'] },
      { re: /\b(ramen|cafe|coffee|food|eat|restaurant|recipe)\b/i, preferred: ['Food', 'Dining'] },
      { re: /\b(run|gym|workout|km|fitness|steps)\b/i, preferred: ['Fitness', 'Health'] },
      { re: /\b(code|tutorial|pdf|study|lecture|notes|guide)\b/i, preferred: ['Learning', 'Study'] },
      { re: /\b(trip|travel|place|hotel|flight|kyoto|beach)\b/i, preferred: ['Places', 'Travel'] },
    ]
    for (const rule of rules) {
      if (rule.re.test(lower)) {
        const matchExisting = existingSpaces.find((s) =>
          rule.preferred.some((p) => s.toLowerCase() === p.toLowerCase()),
        )
        category = matchExisting || rule.preferred[0]!
        break
      }
    }
  }

  if (!category) {
    category = existingSpaces[0] || 'Personal'
  }

  // 4. Clean title from prompt
  const cleanedTitle = raw
    .replace(/^(please\s+)?(log|save|store|add|put|record)\s+(this\s+)?(screenshot|image|photo|pic|snip)?\s*(to|in|into|as)?\s*/i, '')
    .replace(/#[a-z0-9_-]+/gi, '')
    .trim()

  const title =
    cleanedTitle.length >= 3
      ? cleanedTitle.slice(0, 72)
      : `Screenshot Log · ${nowTimeLabel()}`

  return {
    title,
    category,
    source,
    price,
    detailKind,
    notes: raw || 'Directly logged via Vault AI clipboard paste.',
  }
}

// Singleton chat state across dashboard views
const isPanelOpen = ref(false)
const isThinking = ref(false)
const messages = ref<AiChatMessage[]>([
  {
    id: 'ai-welcome',
    role: 'assistant',
    engine: 'local',
    createdAt: nowTimeLabel(),
    text: 'Ctrl+V a screenshot to log, or tap an action.',
  },
])

export function useVaultAi() {
  const vault = useVaultStore()
  const organizer = useFileOrganizer()
  const toast = useToast()

  const isCloudAiActive = computed(
    () =>
      !vault.isOfflineMode.value &&
      !vault.isGuestMode.value &&
      vault.backendConnected.value &&
      (vault.currentPlanId.value === 'plus' || vault.currentPlanId.value === 'max'),
  )

  const engineLabel = computed(() => {
    if (isCloudAiActive.value) {
      return vault.currentPlanId.value === 'max' ? 'Cloud · Max' : 'Cloud · Plus'
    }
    return 'Local · Offline'
  })

  function openPanel() {
    isPanelOpen.value = true
  }

  function closePanel() {
    isPanelOpen.value = false
  }

  function togglePanel() {
    isPanelOpen.value = !isPanelOpen.value
  }

  function clearMessages() {
    messages.value = [
      {
        id: `ai-welcome-${Date.now()}`,
        role: 'assistant',
        engine: isCloudAiActive.value ? 'cloud' : 'local',
        createdAt: nowTimeLabel(),
        text: 'Cleared. Ctrl+V a screenshot to log.',
      },
    ]
  }

  function buildCompactContext(matchedMemories: DemoMemory[], matchedFiles: OrganizedFileEntry[]) {
    const memPool = matchedMemories.length > 0 ? matchedMemories : vault.memories.value.slice(0, 12)
    const filePool = matchedFiles.length > 0 ? matchedFiles : organizer.organizedFiles.value.slice(0, 12)
    return {
      spaces: vault.spaces.value,
      memories: memPool.map((m) => ({
        title: m.title,
        category: m.category,
        price: m.price,
        notes: m.notes?.slice(0, 140) ?? '',
        tags: m.tags ?? [],
      })),
      organizedFiles: filePool.map((f) => ({
        name: f.organizedName,
        category: String(f.category),
        month: f.monthFolder,
      })),
    }
  }

  function searchLocalData(query: string): {
    matchedMemories: DemoMemory[]
    totalMatchedMemories: number
    matchedFiles: OrganizedFileEntry[]
    totalMatchedFiles: number
  } {
    const tokens = expandTokens(query)
    if (tokens.length === 0) {
      return {
        matchedMemories: vault.memories.value.slice(0, MAX_VISIBLE_CARDS),
        totalMatchedMemories: vault.memories.value.length,
        matchedFiles: organizer.organizedFiles.value.slice(0, MAX_VISIBLE_CARDS),
        totalMatchedFiles: organizer.organizedFiles.value.length,
      }
    }

    const allMemories = vault.memories.value
      .map((m) => {
        const hay = `${m.title} ${m.category} ${m.source} ${m.price ?? ''} ${m.notes} ${m.ocrText} ${m.tags.join(' ')}`.toLowerCase()
        let score = 0
        for (const t of tokens) {
          if (hay.includes(t)) score += m.title.toLowerCase().includes(t) ? 3 : 1
        }
        return { item: m, score }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item)

    const allFiles = organizer.organizedFiles.value
      .map((f) => {
        const hay = `${f.originalName} ${f.organizedName} ${f.category} ${f.monthFolder} ${f.ext}`.toLowerCase()
        let score = 0
        for (const t of tokens) {
          if (hay.includes(t)) score += f.originalName.toLowerCase().includes(t) ? 3 : 1
        }
        return { item: f, score }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item)

    return {
      matchedMemories: allMemories.slice(0, MAX_VISIBLE_CARDS),
      totalMatchedMemories: allMemories.length,
      matchedFiles: allFiles.slice(0, MAX_VISIBLE_CARDS),
      totalMatchedFiles: allFiles.length,
    }
  }

  function computeLocalSummary(): string {
    const mems = vault.memories.value ?? []
    const files = organizer.organizedFiles.value ?? []

    let totalHours = 0
    let totalPeso = 0
    for (const m of mems) {
      if (!m?.price) continue
      const hrMatch = m.price.match(/(\d+(?:\.\d+)?)\s*(hrs?|hours?)/i)
      const minMatch = m.price.match(/(\d+(?:\.\d+)?)\s*(mins?|minutes?)/i)
      const pesoMatch = m.price.match(/₱\s*([\d,]+(?:\.\d+)?)/)
      if (hrMatch) totalHours += parseFloat(hrMatch[1]!)
      if (minMatch) totalHours += parseFloat(minMatch[1]!) / 60
      if (pesoMatch) totalPeso += parseFloat(pesoMatch[1]!.replace(/,/g, ''))
    }

    const parts: string[] = [
      `${mems.length} memories · ${vault.spaces.value.length} spaces · ${files.length} files (${formatBytesCompact(organizer.totalSizeBytes.value)})`,
    ]
    if (totalHours > 0) parts.push(`OJT: ${totalHours.toFixed(1)} hrs`)
    if (totalPeso > 0) parts.push(`Tracked: ₱${totalPeso.toLocaleString('en-PH')}`)
    return parts.join('\n')
  }

  async function sendPrompt(rawPrompt: string, pastedImage?: string | null) {
    const prompt = rawPrompt.trim()
    if (!prompt && !pastedImage) return

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: prompt || 'Log this pasted screenshot to my Vault',
      image: pastedImage || undefined,
      engine: isCloudAiActive.value ? 'cloud' : 'local',
      createdAt: nowTimeLabel(),
    }
    messages.value.push(userMsg)
    isThinking.value = true

    try {
      // 1. DIRECT SCREENSHOT LOGGING (Ctrl+V or dropped image)
      if (pastedImage) {
        if (vault.spaces.value.length === 0) {
          messages.value.push({
            id: `a-${Date.now()}`,
            role: 'assistant',
            engine: 'local',
            createdAt: nowTimeLabel(),
            text: 'Create a Vault Space first before logging screenshots (e.g. type "create space Personal" or click + Add Vault).',
            actionBadge: 'Vault required',
          })
          toast.info('Create a Vault Space first before logging screenshots.')
          return
        }
        const parsed = parseScreenshotIntent(prompt, vault.spaces.value)
        if (!vault.spaces.value.includes(parsed.category)) {
          parsed.category = vault.spaces.value[0]!
        }
        vault.addMemory({
          title: parsed.title,
          category: parsed.category,
          source: parsed.source,
          price: parsed.price,
          detailKind: parsed.detailKind,
          notes: parsed.notes,
          ocrText: prompt || 'Clipboard screenshot',
          image: pastedImage,
        })
        const created = Array.isArray(vault.memories.value) ? vault.memories.value[0] : undefined
        const safeTitle = created?.title || parsed.title
        const safeCategory = created?.category || parsed.category
        const safePrice = created?.price || parsed.price

        let replyText = `Saved "${safeTitle}"`
        if (safePrice) replyText += ` · ${safePrice}`

        let engineUsed: 'local' | 'cloud' = 'local'

        // If on Cloud Plus/Max, enrich with Cloud Smart AI multimodal analysis
        if (isCloudAiActive.value) {
          try {
            const cloudRes = await api.aiOrchestrate({
              prompt: prompt || `Logged to #${safeCategory}. Give a 1-sentence insight.`,
              image: pastedImage,
              context: buildCompactContext(created ? [created] : [], []),
            })
            if (cloudRes?.reply) {
              replyText += `\n${cloudRes.reply}`
              engineUsed = 'cloud'
            }
          } catch {
            // Stay smoothly on local confirmation
          }
        }

        messages.value.push({
          id: `a-${Date.now()}`,
          role: 'assistant',
          engine: engineUsed,
          createdAt: nowTimeLabel(),
          text: replyText,
          actionBadge: `#${safeCategory}`,
          loggedMemory: created,
        })
        toast.success(`Logged to #${safeCategory}`)
        return
      }

      const lower = prompt.toLowerCase()

      // 2. ORGANIZE LOCAL FILES COMMAND
      if (/\b(organize|sort|clean|tidy|scan)\b.*\b(file|files|download|downloads|pdf|png|jpg|folder|device)\b/i.test(lower) || /^(organize|sort)\s+(my\s+)?(downloads|files)$/i.test(lower)) {
        if (organizer.isConnected.value) {
          const moved = await organizer.scanAndOrganizeNow()
          const msgText =
            moved > 0
              ? `Organized ${moved} new ${moved === 1 ? 'file' : 'files'}.`
              : `All ${organizer.organizedFiles.value.length} files are already sorted.`
          messages.value.push({
            id: `a-${Date.now()}`,
            role: 'assistant',
            engine: 'local',
            createdAt: nowTimeLabel(),
            text: msgText,
            actionBadge: moved > 0 ? `+${moved} sorted` : 'Up to date',
            matchedFiles: organizer.organizedFiles.value.slice(0, MAX_VISIBLE_CARDS),
            totalMatchedFiles: organizer.organizedFiles.value.length,
          })
          return
        } else {
          messages.value.push({
            id: `a-${Date.now()}`,
            role: 'assistant',
            engine: 'local',
            createdAt: nowTimeLabel(),
            text: 'Connect a folder in Device Files first.',
            actionBadge: 'Not connected',
          })
          return
        }
      }

      // 3. CREATE VAULT SPACE COMMAND
      const createSpaceMatch = prompt.match(/^(?:create|add|new)\s+(?:vault\s+)?space\s+(.+)$/i)
      if (createSpaceMatch && createSpaceMatch[1]) {
        const spaceName = createSpaceMatch[1].trim().replace(/^["'#]+|["']+$/g, '')
        if (spaceName) {
          vault.addSpace(spaceName)
          messages.value.push({
            id: `a-${Date.now()}`,
            role: 'assistant',
            engine: 'local',
            createdAt: nowTimeLabel(),
            text: `Created Vault Space #${spaceName}. You can now paste screenshots here with "#${spaceName}" to file them automatically.`,
            actionBadge: `Created #${spaceName}`,
          })
          return
        }
      }

      // 4. SUMMARY / STATS / OJT TOTALS
      if (/\b(summary|stats|overview|total|how many|ojt hours|spent|spending|breakdown)\b/i.test(lower)) {
        const localSummary = computeLocalSummary()
        let finalText = localSummary
        let engineUsed: 'local' | 'cloud' = 'local'

        if (isCloudAiActive.value) {
          try {
            const cloudRes = await api.aiOrchestrate({
              prompt,
              context: buildCompactContext(vault.memories.value.slice(0, 12), organizer.organizedFiles.value.slice(0, 12)),
            })
            if (cloudRes?.reply) {
              finalText = cloudRes.reply
              engineUsed = 'cloud'
            }
          } catch {
            // Fallback to local summary
          }
        }

        messages.value.push({
          id: `a-${Date.now()}`,
          role: 'assistant',
          engine: engineUsed,
          createdAt: nowTimeLabel(),
          text: finalText,
          actionBadge: 'Vault Summary',
        })
        return
      }

      // 5. LOCAL SEMANTIC SEARCH + OPTIONAL CLOUD SMART AI REASONING
      const { matchedMemories, totalMatchedMemories, matchedFiles, totalMatchedFiles } = searchLocalData(prompt)

      if (isCloudAiActive.value) {
        try {
          const cloudRes = await api.aiOrchestrate({
            prompt,
            context: buildCompactContext(matchedMemories, matchedFiles),
          })
          if (cloudRes?.reply) {
            messages.value.push({
              id: `a-${Date.now()}`,
              role: 'assistant',
              engine: 'cloud',
              createdAt: nowTimeLabel(),
              text: cloudRes.reply,
              matchedMemories,
              totalMatchedMemories,
              matchedFiles,
              totalMatchedFiles,
            })
            return
          }
        } catch {
          // Graceful fallback to local results
        }
      }

      const totalFound = totalMatchedMemories + totalMatchedFiles
      const localReply =
        totalFound > 0
          ? `${totalMatchedMemories} memories · ${totalMatchedFiles} files`
          : `No matches yet — press Ctrl+V to log.`

      messages.value.push({
        id: `a-${Date.now()}`,
        role: 'assistant',
        engine: 'local',
        createdAt: nowTimeLabel(),
        text: localReply,
        matchedMemories,
        totalMatchedMemories,
        matchedFiles,
        totalMatchedFiles,
      })
    } finally {
      if (messages.value.length > MAX_CHAT_HISTORY) {
        messages.value = messages.value.slice(-MAX_CHAT_HISTORY)
      }
      isThinking.value = false
    }
  }

  return {
    isPanelOpen,
    isThinking,
    messages,
    isCloudAiActive,
    engineLabel,
    openPanel,
    closePanel,
    togglePanel,
    clearMessages,
    sendPrompt,
  }
}
