import type { DemoMemory } from './vault'
import type { OrganizedFileEntry } from './files'

export interface AiChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  image?: string
  engine: 'local' | 'cloud'
  createdAt: string
  actionBadge?: string
  matchedMemories?: DemoMemory[]
  totalMatchedMemories?: number
  matchedFiles?: OrganizedFileEntry[]
  totalMatchedFiles?: number
  loggedMemory?: DemoMemory
}
