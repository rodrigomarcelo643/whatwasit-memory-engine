import React from 'react'
import { Text, View } from 'react-native'
import { BaseButton, BaseModal } from '../ui'

interface LogoutConfirmModalProps {
  visible: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function LogoutConfirmModal({ visible, onCancel, onConfirm }: LogoutConfirmModalProps) {
  return (
    <BaseModal visible={visible} variant="dialog" onClose={onCancel}>
      <Text className="font-display-bold text-lg text-slate-950">Sign out?</Text>
      <Text className="font-sans mt-1.5 text-xs leading-5 text-slate-500">
        Your local memories stay safe on this device. You can sign back in anytime.
      </Text>
      <View className="mt-5 flex-row justify-end gap-2.5">
        <BaseButton label="Cancel" variant="secondary" size="sm" onPress={onCancel} />
        <BaseButton label="Sign Out" variant="danger" size="sm" onPress={onConfirm} />
      </View>
    </BaseModal>
  )
}
