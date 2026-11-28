import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { Mark } from '@/components/Icon'
import { AuthForm } from '@/components/blocks'
import { Body, Display, GhostButton, OutlineDisplay, Rec } from '@/components/ui'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'

/** Full-screen sign-in, presented over the tabs. Closing it drops you back where you were. */
export default function Login() {
  const insets = useSafeAreaInsets()
  const { notify } = useStore()
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'))
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={['#2b3a36', C.bg]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420 }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, paddingHorizontal: 24, gap: 36 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Mark size={28} /></View>
            <Display size={28}>Inland<Display size={28} color={C.lime}>Emp</Display></Display>
          </View>
          <GhostButton small label="Browse first" icon="close" onPress={close} />
        </View>
        <View style={{ gap: 4 }}>
          <Rec label="REC" />
          <View style={{ height: 10 }} />
          <Display size={60}>Every watch</Display>
          <OutlineDisplay size={60}>Leaves</OutlineDisplay>
          <Display size={60} color={C.lime}>A trace.</Display>
          <Body color={C.muted} style={{ marginTop: 10 }}>Keep the moments worth remembering.</Body>
        </View>
        <AuthForm onDone={p => { notify(`Welcome, ${p.name}`); close() }} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
