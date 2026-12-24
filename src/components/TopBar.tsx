import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { Mark } from './Icon'
import { Avatar, Display, TicketButton, tap } from './ui'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { t } from '@/lib/i18n'

export function TopBar() {
  const { profile } = useStore()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityRole="header" accessibilityLabel={t('InlandEmp')}>
        <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Mark size={28} /></View>
        <Display size={28} style={{ lineHeight: 30 }}>Inland<Display size={28} color={C.lime}>Emp</Display></Display>
      </View>
      {profile ? (
        <Pressable onPress={() => { tap(); router.navigate('/me') }} accessibilityRole="button" accessibilityLabel={t('{0}\'s diary', profile.name)}>
          <Avatar name={profile.name} size={42} />
        </Pressable>
      ) : (
        <TicketButton label={t('Sign in')} icon="sign-in" size="sm" onPress={() => router.push('/login')} />
      )}
    </View>
  )
}
