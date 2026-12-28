import React from 'react'
import { ProfileSettingsTab } from '../../src/screens/tabs/ProfileSettingsTab'
import { useAuthSession } from '../../src/context/AuthSessionContext'

export default function ProfileRoute() {
  const { setLogoutModalOpen } = useAuthSession()
  return <ProfileSettingsTab onRequestLogout={() => setLogoutModalOpen(true)} />
}
