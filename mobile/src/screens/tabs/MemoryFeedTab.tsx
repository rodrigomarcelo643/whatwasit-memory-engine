import React, { useMemo, useState } from 'react'
import { Image, Pressable, ScrollView, Text, View } from 'react-native'
import {
  Cloud,
  CloudUpload,
  HardDrive,
  Pencil,
  Plus,
  Share2,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { BaseModal, BaseSelect, BaseTabs } from '../../components/ui'
import { sampleKeyboard, sampleRamen, sampleSneakers } from '../../assets'
import type { VaultMemory } from '../../types/vault'

interface MemoryFeedTabProps {
  onOpenCapture: () => void
  onEditMemory: (memory: VaultMemory) => void
  onShareMemory: (memory: VaultMemory) => void
}

export function getMemoryImageSource(m: VaultMemory) {
  if (m.imageUri) return { uri: m.imageUri }
  if (m.sampleImage === 'ramen') return sampleRamen
  if (m.sampleImage === 'sneakers') return sampleSneakers
  return sampleKeyboard
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime()
  if (Number.isNaN(ts)) return 'Recently'
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 45) return 'Just now'
  const mins = Math.floor(diffSec / 60)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function MemoryFeedTab({
  onOpenCapture,
  onEditMemory,
  onShareMemory,
}: MemoryFeedTabProps) {
  const {
    memories,
    spaces,
    incomingShares,
    outgoingShares,
    syncMemoryToCloud,
    deleteMemory,
  } = useMobileVault()

  const [scopeTab, setScopeTab] = useState<'vault' | 'incoming' | 'outgoing'>('vault')
  const [storageFilter, setStorageFilter] = useState<'all' | 'local' | 'cloud'>('all')
  const [selectedSpace, setSelectedSpace] = useState<string>('All Spaces')
  const [showMoreSpaces, setShowMoreSpaces] = useState(false)

  const localCount = useMemo(() => memories.filter((m) => !m.isSynced).length, [memories])
  const cloudCount = useMemo(() => memories.filter((m) => m.isSynced).length, [memories])

  const filteredMemories = useMemo(() => {
    return memories.filter((m) => {
      if (storageFilter === 'local' && m.isSynced) return false
      if (storageFilter === 'cloud' && !m.isSynced) return false
      if (selectedSpace !== 'All Spaces' && m.category !== selectedSpace) return false
      return true
    })
  }, [memories, selectedSpace, storageFilter])

  const visibleSpaces = spaces.slice(0, 2)

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 118 }}>
      <View className="flex-row items-center justify-between">
        <Text className="font-display-bold text-xl text-slate-950">Memory Feed</Text>
        <Text className="font-sans-bold rounded-full bg-brand-ice px-2.5 py-1 text-[11px] text-brand-deep">
          {filteredMemories.length} saved
        </Text>
      </View>

      {/* Border-Bottom Scope Tabs */}
      <BaseTabs
        activeId={scopeTab}
        onChange={setScopeTab}
        tabs={[
          { id: 'vault', label: 'My Vault' },
          { id: 'incoming', label: 'Shared with Me', count: incomingShares.length },
          { id: 'outgoing', label: 'Shared by You', count: outgoingShares.length },
        ]}
        className="mt-3"
      />

      {scopeTab === 'vault' ? (
        <>
          {/* Sequence: All -> Local -> Cloud */}
          <BaseSelect
            value={storageFilter}
            onChange={setStorageFilter}
            tone="dark"
            options={[
              { value: 'all', label: `All (${memories.length})` },
              { value: 'local', label: `Local (${localCount})` },
              { value: 'cloud', label: `Cloud (${cloudCount})` },
            ]}
            className="mt-3"
          />

          {/* Space Chips + More Modal Trigger */}
          <View className="mt-2.5 flex-row flex-wrap items-center gap-2">
            <Pressable
              onPress={() => setSelectedSpace('All Spaces')}
              className={`rounded-full px-3 py-1.5 ${
                selectedSpace === 'All Spaces'
                  ? 'bg-brand-deep'
                  : 'border border-slate-200 bg-white'
              }`}
            >
              <Text
                className={`text-xs ${
                  selectedSpace === 'All Spaces'
                    ? 'font-sans-bold text-white'
                    : 'font-sans-semibold text-slate-600'
                }`}
              >
                All Spaces
              </Text>
            </Pressable>

            {visibleSpaces.map((sp) => {
              const active = selectedSpace === sp
              return (
                <Pressable
                  key={sp}
                  onPress={() => setSelectedSpace(sp)}
                  className={`rounded-full px-3 py-1.5 ${
                    active ? 'bg-brand-deep' : 'border border-slate-200 bg-white'
                  }`}
                >
                  <Text
                    className={`text-xs ${
                      active ? 'font-sans-bold text-white' : 'font-sans-semibold text-slate-600'
                    }`}
                  >
                    {sp}
                  </Text>
                </Pressable>
              )
            })}

            {spaces.length > 2 && (
              <Pressable
                onPress={() => setShowMoreSpaces(true)}
                className="flex-row items-center gap-1 rounded-full border border-dashed border-slate-300 bg-white px-3 py-1.5"
              >
                <SlidersHorizontal size={12} color="#475569" />
                <Text className="font-sans-semibold text-xs text-slate-600">More</Text>
              </Pressable>
            )}
          </View>

          {/* Vertical Memory Feed Cards */}
          <View className="mt-4 gap-4">
            {filteredMemories.map((m) => (
              <View
                key={m.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm"
              >
                <View className="relative">
                  <Image
                    source={getMemoryImageSource(m)}
                    className="h-72 w-full"
                    resizeMode="cover"
                  />

                  {/* Top Badges */}
                  <View className="absolute top-3 right-3 left-3 flex-row items-center justify-between">
                    <View className="rounded-full bg-slate-950/75 px-3 py-1">
                      <Text className="font-sans-semibold text-[11px] text-white">
                        {m.category}
                      </Text>
                    </View>
                    <View
                      className={`flex-row items-center gap-1 rounded-full px-3 py-1 ${
                        m.isSynced ? 'bg-emerald-600/90' : 'bg-amber-600/90'
                      }`}
                    >
                      {m.isSynced ? (
                        <Cloud size={12} color="#ffffff" />
                      ) : (
                        <HardDrive size={12} color="#ffffff" />
                      )}
                      <Text className="font-sans-bold text-[11px] text-white">
                        {m.isSynced ? 'Cloud Synced' : 'Local Only'}
                      </Text>
                    </View>
                  </View>

                  {/* Right Vertical Action Rail */}
                  <View className="absolute right-3 bottom-3 items-center gap-2.5">
                    {!m.isSynced && (
                      <Pressable
                        onPress={() => void syncMemoryToCloud(m.id)}
                        className="h-10 w-10 items-center justify-center rounded-full bg-emerald-600/90"
                        accessibilityLabel="Sync to Cloud"
                      >
                        <CloudUpload size={17} color="#ffffff" />
                      </Pressable>
                    )}

                    <Pressable
                      onPress={() => onShareMemory(m)}
                      className="h-10 w-10 items-center justify-center rounded-full bg-slate-950/75"
                      accessibilityLabel="Share memory"
                    >
                      <Share2 size={17} color="#ffffff" />
                    </Pressable>

                    <Pressable
                      onPress={() => onEditMemory(m)}
                      className="h-10 w-10 items-center justify-center rounded-full bg-slate-950/75"
                      accessibilityLabel="Edit memory"
                    >
                      <Pencil size={16} color="#ffffff" />
                    </Pressable>

                    <Pressable
                      onPress={onOpenCapture}
                      className="h-10 w-10 items-center justify-center rounded-full bg-brand-indigo"
                      accessibilityLabel="Quick capture"
                    >
                      <Plus size={18} color="#ffffff" />
                    </Pressable>

                    <Pressable
                      onPress={() => void deleteMemory(m.id)}
                      className="h-10 w-10 items-center justify-center rounded-full bg-rose-600/85"
                      accessibilityLabel="Delete memory"
                    >
                      <Trash2 size={16} color="#ffffff" />
                    </Pressable>
                  </View>
                </View>

                {/* Caption Footer */}
                <View className="bg-slate-950 px-4 py-3.5">
                  <Text className="font-sans-medium text-[11px] text-slate-400">
                    {formatRelativeTime(m.createdAt)}
                    {m.price ? ` · ${m.price}` : ''}
                    {m.location ? ` · ${m.location}` : ''}
                  </Text>
                  <Text className="font-display-bold mt-0.5 text-base text-white">{m.title}</Text>
                  {!!m.notes && (
                    <Text className="font-sans mt-1 text-xs leading-4 text-slate-300">
                      {m.notes}
                    </Text>
                  )}
                  {m.tags.length > 0 && (
                    <View className="mt-2 flex-row flex-wrap gap-1.5">
                      {m.tags.map((t) => (
                        <Text
                          key={t}
                          className="font-sans-semibold rounded-md bg-white/10 px-2 py-0.5 text-[10px] text-indigo-200"
                        >
                          #{t}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            ))}

            {filteredMemories.length === 0 && (
              <View className="items-center rounded-2xl border border-slate-200 bg-white p-8">
                <Text className="font-display-bold text-base text-slate-800">
                  No memories in this view
                </Text>
                <Text className="font-sans mt-1 text-center text-xs text-slate-500">
                  Tap Quick Capture to save a screenshot, photo, or note to your vault.
                </Text>
              </View>
            )}
          </View>
        </>
      ) : (
        /* Shared with Me / Shared by You */
        <View className="mt-4 gap-3">
          {(scopeTab === 'incoming' ? incomingShares : outgoingShares).map((s) => (
            <View
              key={s.shareId}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
            >
              <View className="flex-row items-center justify-between">
                <Text className="font-display-bold text-sm text-slate-950">{s.title}</Text>
                <Text className="font-sans-semibold rounded-full bg-brand-ice px-2.5 py-0.5 text-[10px] text-brand-deep">
                  {s.category}
                </Text>
              </View>
              <Text className="font-sans mt-1 text-xs text-slate-600">{s.notes}</Text>
              {!!s.note && (
                <Text className="font-sans-medium mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  “{s.note}”
                </Text>
              )}
              <Text className="font-sans-semibold mt-2 text-[11px] text-slate-400">
                {scopeTab === 'incoming' ? 'From' : 'Shared with'}: {s.peerName} ({s.peerEmail})
              </Text>
            </View>
          ))}

          {(scopeTab === 'incoming' ? incomingShares : outgoingShares).length === 0 && (
            <View className="items-center rounded-2xl border border-slate-200 bg-white p-8">
              <Text className="font-display-bold text-sm text-slate-800">
                {scopeTab === 'incoming'
                  ? 'No memories shared with you yet'
                  : 'You have not shared any cloud memories yet'}
              </Text>
              <Text className="font-sans mt-1 text-center text-xs text-slate-500">
                Tap the Share icon on any cloud-synced memory to share privately with a verified
                member.
              </Text>
            </View>
          )}
        </View>
      )}

      {/* More Spaces Filter Modal */}
      <BaseModal
        visible={showMoreSpaces}
        title="Filter by Space"
        onClose={() => setShowMoreSpaces(false)}
      >
        <BaseSelect
          value={selectedSpace}
          onChange={(sp) => {
            setSelectedSpace(sp)
            setShowMoreSpaces(false)
          }}
          wrap
          options={['All Spaces', ...spaces].map((sp) => ({ value: sp, label: sp }))}
        />
      </BaseModal>
    </ScrollView>
  )
}
