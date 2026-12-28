import React, { useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { Bot, Send } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'
import { mobileApi } from '../../services/api'

export function VaultAiView() {
  const { user, spaces, memories } = useMobileVault()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<Array<{ role: 'ai' | 'user'; text: string }>>([
    {
      role: 'ai',
      text: `Hi ${user.displayName}! Ask me anything about your ${memories.length} saved memories, spaces, or prices.`,
    },
  ])

  async function handleSend() {
    const prompt = input.trim()
    if (!prompt || loading) return
    setMessages((prev) => [...prev, { role: 'user', text: prompt }])
    setInput('')
    setLoading(true)

    try {
      if (user.planId !== 'free') {
        const res = await mobileApi.aiOrchestrate(
          prompt,
          spaces,
          memories.slice(0, 20).map((m) => ({
            title: m.title,
            category: m.category,
            notes: m.notes,
            tags: m.tags,
          })),
        )
        setMessages((prev) => [...prev, { role: 'ai', text: res.reply }])
        return
      }
    } catch {
      // Fallback to instant local recall answer
    } finally {
      setLoading(false)
    }

    const q = prompt.toLowerCase()
    const matches = memories.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.notes.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q)),
    )
    const reply =
      matches.length > 0
        ? `I found ${matches.length} matching memory${matches.length === 1 ? '' : ' entries'}:\n` +
          matches
            .slice(0, 3)
            .map((m) => `• ${m.title} (${m.category}${m.price ? ` · ${m.price}` : ''})`)
            .join('\n')
        : `You have ${memories.length} memories across ${spaces.length} spaces. Try asking for a keyword like "keyboard", "ramen", or "sneakers".`

    setMessages((prev) => [...prev, { role: 'ai', text: reply }])
  }

  return (
    <View className="flex-1">
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
        <View className="mb-3 flex-row items-center gap-2 rounded-2xl border border-indigo-100 bg-brand-ice/70 px-3.5 py-2.5">
          <Bot size={16} color="#1d4ed8" />
          <Text className="font-sans-semibold flex-1 text-xs text-brand-deep">
            {user.planId === 'free'
              ? 'Local Vault AI · Instant offline recall'
              : 'Cloud Smart AI Boost · Active'}
          </Text>
        </View>

        <View className="gap-3">
          {messages.map((msg, idx) => (
            <View
              key={idx}
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'self-end bg-brand-indigo'
                  : 'self-start border border-slate-200 bg-white'
              }`}
            >
              <Text
                className={`font-sans text-xs leading-5 ${
                  msg.role === 'user' ? 'text-white' : 'text-slate-800'
                }`}
              >
                {msg.text}
              </Text>
            </View>
          ))}
          {loading && (
            <View className="self-start rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <ActivityIndicator size="small" color="#6366f1" />
            </View>
          )}
        </View>
      </ScrollView>

      <View className="flex-row items-center gap-2 border-t border-slate-200 bg-white px-4 py-3">
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask Vault AI about your memories..."
          placeholderTextColor="#94a3b8"
          onSubmitEditing={() => void handleSend()}
          className="font-sans-medium flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900"
        />
        <Pressable
          onPress={() => void handleSend()}
          className="h-10 w-10 items-center justify-center rounded-xl bg-brand-indigo"
        >
          <Send size={16} color="#ffffff" />
        </Pressable>
      </View>
    </View>
  )
}
