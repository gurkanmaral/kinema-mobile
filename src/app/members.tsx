import { Pressable, View } from 'react-native'
import { router } from 'expo-router'
import { Avatar, Body, Dashed, Display, Empty, GhostButton, Mono, Ticket, TicketButton } from '@/components/ui'
import { BackBar, PageTitle, Screen } from '@/components/blocks'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { serverText, t } from '@/lib/i18n'

export default function Members() {
  const { members, profile, follow } = useStore()
  const people = members.filter(x => x.id !== profile?.id)
  return (
    <Screen tabs={false} refresh contentStyle={{ gap: 24 }}>
      <BackBar title={t('PEOPLE')} />
      <PageTitle eyebrow={t('PEOPLE')} title={t('Find your circle.')} sub={t('Follow people with taste you want in your feed.')} />
      <View style={{ gap: 16 }}>
        {people.length ? people.map(p => {
          const on = !!profile?.following.includes(p.id)
          return (
            <Ticket key={p.id} style={{ marginHorizontal: 20, flexDirection: 'row' }}>
              <View style={{ flex: 1, padding: 20, paddingLeft: 26, gap: 12 }}>
                <Pressable onPress={() => router.push({ pathname: '/member/[id]', params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={p.name} size={46} />
                  <View>
                    <Display size={24}>{p.name}</Display>
                    <Body color={C.muted} size={12} style={{ lineHeight: 15 }}>@{p.id}</Body>
                  </View>
                </Pressable>
                <Body size={14}>{serverText(p.bio)}</Body>
                {on
                  ? <GhostButton small label={t('Following')} icon="following" onPress={() => follow(p.id)} style={{ alignSelf: 'flex-start' }} />
                  : <TicketButton size="sm" label={t('Follow')} icon="follow" onPress={() => follow(p.id)} style={{ alignSelf: 'flex-start' }} />}
              </View>
              <Dashed vertical />
              <View style={{ width: 82, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <Mono bold={false} size={9}>{t('ENTRIES')}</Mono>
                <Display size={30} color={C.lime}>{p.entries}</Display>
                <Mono bold={false} size={9} style={{ marginTop: 8 }}>{t('FOLLOWERS')}</Mono>
                <Display size={30}>{p.followers}</Display>
              </View>
            </Ticket>
          )
        }) : <Empty>{t('No other members yet.')}</Empty>}
      </View>
    </Screen>
  )
}
