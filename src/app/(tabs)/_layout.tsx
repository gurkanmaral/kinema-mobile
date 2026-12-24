import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs'
import { Icon, type IconName } from '@/components/Icon'
import { Ticket, tap, thud } from '@/components/ui'
import { useStore } from '@/lib/store'
import { C, F } from '@/lib/theme'
import { t } from '@/lib/i18n'

const tabs = (): Record<string, { label: string; icon: IconName }> => ({
  index: { label: t('Home'), icon: 'home' },
  browse: { label: t('Discover'), icon: 'browse' },
  together: { label: t('Together'), icon: 'together' },
  me: { label: t('You'), icon: 'diary' },
})

/**
 * Mobile tab bar: four destinations with the ticket-shaped Log button in the middle.
 * (Activity and Members live one tap deeper on phones — from Home and Together.)
 */
function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { profile } = useStore()
  const routes = state.routes.filter(r => tabs()[r.name])
  const item = (r: (typeof routes)[number]) => {
    const tab = tabs()[r.name]
    const active = state.routes[state.index]?.key === r.key
    const color = active ? C.lime : C.muted
    return (
      <Pressable key={r.key} onPress={() => { if (!active) tap(); navigateToTab(r.key) }}
        accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={tab.label}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 52 }}>
        <Icon name={tab.icon} size={23} color={color} />
        <Text style={{ fontFamily: F.bodyBold, fontSize: 11, color }}>{tab.label}</Text>
      </Pressable>
    )
  }
  const log = () => { thud(); router.push(profile ? '/quick-log' : '/login') }
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#141414', borderTopWidth: 1, borderTopColor: C.line, paddingBottom: Math.max(insets.bottom, 10), paddingTop: 8 }}>
      {/* film-strip perforations along the top edge */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 5, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
        {Array.from({ length: 22 }, (_, i) => <View key={i} style={{ width: 9, height: 3, borderRadius: 1, backgroundColor: '#ffffff14' }} />)}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingTop: 6 }}>
        {routes.slice(0, 2).map(item)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Ticket color={C.lime} notch={7} onPress={log} accessibilityLabel={profile ? t('Log a story') : t('Sign in to log')}
            style={{ width: 66, height: 50, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="ticket" size={26} stroke={2} color={C.bg} />
          </Ticket>
        </View>
        {routes.slice(2).map(item)}
      </View>
    </View>
  )
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="browse" />
      <Tabs.Screen name="together" />
      <Tabs.Screen name="me" />
    </Tabs>
  )
}
