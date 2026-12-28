import React from 'react'
import { RecallTab } from '../../src/screens/tabs/RecallTab'
import { useAuthSession } from '../../src/context/AuthSessionContext'

export default function RecallRoute() {
  const { setEditingMemory } = useAuthSession()
  return <RecallTab onEditMemory={(m) => setEditingMemory(m)} />
}
