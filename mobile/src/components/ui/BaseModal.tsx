import React from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { X } from 'lucide-react-native'

interface BaseModalProps {
  visible: boolean
  title?: string
  variant?: 'sheet' | 'dialog'
  onClose: () => void
  children: React.ReactNode
}

export function BaseModal({
  visible,
  title,
  variant = 'sheet',
  onClose,
  children,
}: BaseModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType={variant === 'sheet' ? 'slide' : 'fade'}
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className={`flex-1 bg-slate-950/50 ${
          variant === 'sheet' ? 'justify-end' : 'items-center justify-center px-6'
        }`}
      >
        <Pressable
          onPress={() => {}}
          className={
            variant === 'sheet'
              ? 'max-h-[88%] rounded-t-3xl bg-white p-5 pb-8'
              : 'w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl'
          }
        >
          {!!title && (
            <View className="mb-4 flex-row items-center justify-between border-b border-slate-100 pb-3">
              <Text className="font-display-bold text-base text-slate-950">{title}</Text>
              <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Close modal">
                <X size={20} color="#64748b" />
              </Pressable>
            </View>
          )}
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  )
}
