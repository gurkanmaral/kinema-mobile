import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Avatar, Body, Corners, Display, Empty, GhostButton, Mono, SectionHead, TicketButton } from '@/components/ui'
import { BackBar, FeedTicket, FilmStrip, PosterGrid, Screen } from '@/components/blocks'
import { request } from '@/lib/api'
import { shelf } from '@/lib/media'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Profile } from '@/lib/types'
import { serverText, t } from '@/lib/i18n'

export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { profile, follow } = useStore()
  const [p, setP] = useState<Profile | null>(null), [error, setError] = useState('')
  const following = !!profile?.following.includes(id)
  useEffect(() => {
    let live = true
    request<Profile>(`/users/${encodeURIComponent(id)}`).then(r => { if (live) setP(r) }).catch(e => { if (live) setError((e as Error).message) })
    return () => { live = false }
  }, [id, following])
  if (!p) return <Screen tabs={false}><BackBar /><Empty>{error || t('Loading…')}</Empty></Screen>
  const fav = shelf(p, p.favorites), watch = shelf(p, p.watchlist)
  return (
    <Screen tabs={false}>
      <BackBar title={`@${p.id}`} />
      <View style={{ marginHorizontal: 20, padding: 24, gap: 14 }}>
        <Corners />
        <Avatar name={p.name} size={84} square />
        <Display size={58}>{p.name}</Display>
        <Body color={C.muted} size={16}>{serverText(p.bio)}</Body>
        <Mono size={10.5}>{t('{0} ENTRIES · {1} FOLLOWERS · {2} FOLLOWING', p.library.length, p.followers, p.following.length)}</Mono>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {profile?.id !== p.id && (following
            ? <GhostButton small label={t('Following')} icon="following" onPress={() => follow(p.id)} />
            : <TicketButton size="sm" label={t('Follow')} icon="follow" onPress={() => follow(p.id)} />)}
          <GhostButton small label={t('Year in review')} icon="calendar" onPress={() => router.push({ pathname: '/recap/[id]', params: { id: p.id } })} />
        </View>
      </View>
      {fav.length > 0 && <View style={{ gap: 18 }}><SectionHead title={t('Favorite nine')} /><PosterGrid items={fav} /></View>}
      {watch.length > 0 && <View style={{ gap: 18 }}><SectionHead title={t('Watchlist')} /><FilmStrip items={watch} /></View>}
      <View style={{ gap: 16 }}>
        <SectionHead title={t('Diary')} />
        {p.library.length ? p.library.map((x, i) => <FeedTicket key={x.entry.id} index={i} item={{ user: { id: p.id, name: p.name }, ...x }} />) : <Empty>{t('Nothing here yet.')}</Empty>}
      </View>
    </Screen>
  )
}
