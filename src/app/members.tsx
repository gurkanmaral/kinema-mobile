import { View } from 'react-native'
import { router } from 'expo-router'
import { Avatar, Body, Dashed, Display, Empty, GhostButton, Mono, Ticket, TicketButton } from '@/components/ui'
import { BackBar, PageTitle, Screen } from '@/components/blocks'
import { request } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Profile } from '@/lib/types'

export default function Members() {
  const { members, profile, setProfile, refresh, notify } = useStore()
  const people = members.filter(x => x.id !== profile?.id)
  const follow = async (id: string) => {
    if (!profile) return router.push('/login')
    const was = profile.following.includes(id)
    setProfile(await request<Profile>(`/users/${profile.id}/follow/${id}`, { method: was ? 'DELETE' : 'POST' }))
    notify(was ? 'Unfollowed member' : 'Member added to your circle')
    refresh()
  }
  return (
    <Screen tabs={false} refresh contentStyle={{ gap: 24 }}>
      <BackBar title="PEOPLE" />
      <PageTitle eyebrow="PEOPLE" title="Find your circle." sub="Follow people with taste you want in your feed." />
      <View style={{ gap: 16 }}>
        {people.length ? people.map(p => {
          const on = !!profile?.following.includes(p.id)
          return (
            <Ticket key={p.id} style={{ marginHorizontal: 20, flexDirection: 'row' }}>
              <View style={{ flex: 1, padding: 20, paddingLeft: 26, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={p.name} size={46} />
                  <View>
                    <Display size={24}>{p.name}</Display>
                    <Body color={C.muted} size={12} style={{ lineHeight: 15 }}>@{p.id}</Body>
                  </View>
                </View>
                <Body size={14}>{p.bio}</Body>
                {on
                  ? <GhostButton small label="Following" icon="following" onPress={() => follow(p.id)} style={{ alignSelf: 'flex-start' }} />
                  : <TicketButton size="sm" label="Follow" icon="follow" onPress={() => follow(p.id)} style={{ alignSelf: 'flex-start' }} />}
              </View>
              <Dashed vertical />
              <View style={{ width: 82, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <Mono bold={false} size={9}>ENTRIES</Mono>
                <Display size={30} color={C.lime}>{p.entries}</Display>
                <Mono bold={false} size={9} style={{ marginTop: 8 }}>FOLLOWERS</Mono>
                <Display size={30}>{p.followers}</Display>
              </View>
            </Ticket>
          )
        }) : <Empty>No other members yet.</Empty>}
      </View>
    </Screen>
  )
}
