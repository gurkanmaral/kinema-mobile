import { useEffect } from 'react'
import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { Body, Display, Empty, Mono, tap } from '@/components/ui'
import { BackBar, Poster, Screen } from '@/components/blocks'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { t } from '@/lib/i18n'

export default function Notifications() {
  const { notices, readNotices, reloadNotices } = useStore()
  useEffect(() => { reloadNotices() }, [reloadNotices])
  useEffect(() => readNotices, [readNotices]) // marked as read on the way out, so the new ones stay highlighted while you look
  return (
    <Screen tabs={false} refresh contentStyle={{ gap: 20 }}>
      <BackBar title={t('MATCHES')} />
      {notices.length ? notices.map(n => (
        <Pressable key={n.id} accessibilityRole="button" onPress={() => { tap(); router.push({ pathname: '/swipe', params: { partner: n.audience, type: n.media.type } }) }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, padding: 12, borderRadius: 12, backgroundColor: n.read ? C.surface : '#1c2110' }}>
          <Poster media={n.media} width={46} radius={3} />
          <View style={{ flex: 1, gap: 4 }}>
            <Display size={24} lines={2}>{n.media.title}</Display>
            <Body size={13}>{n.audience.startsWith('g-') ? t('Everyone in {0} liked it.', n.with) : t('You and {0} both liked it.', n.with)}</Body>
          </View>
          {!n.read && <Mono color={C.lime}>{t('NEW')}</Mono>}
        </Pressable>
      )) : <Empty>{t('Nothing yet. Matches show up here.')}</Empty>}
    </Screen>
  )
}
