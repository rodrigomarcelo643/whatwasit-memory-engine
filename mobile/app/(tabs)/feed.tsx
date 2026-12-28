import React from 'react'
import { MemoryFeedTab } from '../../src/screens/tabs/MemoryFeedTab'
import { useAuthSession } from '../../src/context/AuthSessionContext'

export default function FeedRoute() {
  const { setCaptureOpen, setEditingMemory, setSharingMemory } = useAuthSession()

  return (
    <MemoryFeedTab
      onOpenCapture={() => setCaptureOpen(true)}
      onEditMemory={(m) => setEditingMemory(m)}
      onShareMemory={(m) => setSharingMemory(m)}
    />
  )
}
