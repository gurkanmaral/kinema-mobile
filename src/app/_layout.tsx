import { useEffect } from 'react'
import { View } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular'
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium'
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold'
import { DMSans_800ExtraBold } from '@expo-google-fonts/dm-sans/800ExtraBold'
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular'
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold'
import { StoreProvider, useStore } from '@/lib/store'
import { Toast } from '@/components/blocks'
import { C } from '@/lib/theme'

SplashScreen.preventAutoHideAsync()

const sheet = {
  presentation: 'formSheet',
  sheetGrabberVisible: true,
  sheetCornerRadius: 22,
  contentStyle: { backgroundColor: C.surface },
} as const

function Root() {
  const { ready } = useStore()
  const [fonts, fontError] = useFonts({
    Display: require('../../assets/fonts/BricolageCondensed-ExtraBold.ttf'),
    DMSans_400Regular, DMSans_500Medium, DMSans_700Bold, DMSans_800ExtraBold,
    JetBrainsMono_400Regular, JetBrainsMono_700Bold,
  })
  const loaded = (fonts || !!fontError) && ready

  useEffect(() => { if (loaded) SplashScreen.hideAsync() }, [loaded])
  if (!loaded) return null

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="media/[id]" options={{ ...sheet, sheetAllowedDetents: [0.75, 1] }} />
        <Stack.Screen name="log/[id]" options={{ ...sheet, sheetAllowedDetents: [0.9] }} />
        <Stack.Screen name="quick-log" options={{ ...sheet, sheetAllowedDetents: [0.6, 0.95] }} />
        {/* Swiping right to like must not trigger the iOS swipe-back gesture. */}
        <Stack.Screen name="swipe" options={{ gestureEnabled: false }} />
        <Stack.Screen name="activity" />
        <Stack.Screen name="members" />
      </Stack>
      <Toast />
    </View>
  )
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  )
}
