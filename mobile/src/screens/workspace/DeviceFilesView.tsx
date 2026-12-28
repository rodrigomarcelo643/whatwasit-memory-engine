import { Platform, ScrollView, Text, View } from 'react-native'
import { Check, HardDrive } from 'lucide-react-native'
import { useMobileVault } from '../../context/VaultContext'

export function DeviceFilesView() {
  const { localFiles } = useMobileVault()

  return (
    <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="gap-3">
        <View className="rounded-2xl border border-slate-200 bg-white p-4">
          <View className="flex-row items-center gap-2">
            <HardDrive size={17} color="#059669" />
            <Text className="font-display-bold text-sm text-slate-950">
              {Platform.OS === 'ios' ? 'iOS Photos & App Storage' : 'Android Device Folders'}
            </Text>
          </View>
          <Text className="font-sans mt-1 text-xs text-slate-500">
            Monitored folders on this device: Pictures/Screenshots, DCIM/Camera, Download.
          </Text>
        </View>

        {localFiles.map((f) => (
          <View
            key={f.id}
            className="flex-row items-center justify-between rounded-2xl border border-slate-200 bg-white p-4"
          >
            <View className="flex-1 pr-3">
              <Text className="font-display-bold text-xs text-slate-950" numberOfLines={1}>
                {f.fileName}
              </Text>
              <Text className="font-sans mt-0.5 text-[11px] text-slate-500">
                {f.folder} · {f.sizeKb} KB · {f.space}
              </Text>
            </View>
            <View className="flex-row items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
              {f.syncedToCloud && <Check size={11} color="#059669" />}
              <Text className="font-sans-bold text-[10px] text-slate-600">
                {f.syncedToCloud ? 'Synced' : 'Local'}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
