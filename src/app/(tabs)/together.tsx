import { useState } from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/Icon'
import { Body, Chip, Corners, Display, Empty, ErrorNote, Mono, SearchField, Ticket, TicketButton, success } from '@/components/ui'
import { LoginGate, MatchCard, PartnerCard, Screen } from '@/components/blocks'
import { request } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Pick } from '@/lib/types'

export default function Together() {
  const { profile } = useStore()
  if (!profile) return <LoginGate kind="together" />
  return <TogetherPicker />
}

function TogetherPicker() {
  const { profile, members, notify } = useStore()
  const me = profile!
  const { width } = useWindowDimensions()
  const others = members.filter(x => x.id !== me.id)
  const followed = (id: string) => me.following.includes(id)
  // Default partner: someone you follow, otherwise the first other member (members may load after first render).
  const [chosenId, setPartnerId] = useState<string | null>(null)
  const partnerId = chosenId ?? (others.find(x => followed(x.id)) || others[0])?.id ?? ''
  const [q, setQ] = useState('')
  const [scope, setScope] = useState<'all' | 'following'>('all')
  const [picks, setPicks] = useState<Pick[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const partner = others.find(x => x.id === partnerId)
  const shown = others
    .filter(x => scope === 'all' || followed(x.id))
    .filter(x => `${x.name} ${x.id} ${x.bio}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => +followed(b.id) - +followed(a.id) || b.entries - a.entries || a.name.localeCompare(b.name))

  const choose = (id: string) => { setPartnerId(id); setPicks([]); setError('') }
  const run = async () => {
    if (!partner) return
    setBusy(true); setError('')
    try {
      const result = await request<Pick[]>(`/recommendations/${me.id}/${partner.id}`)
      setPicks(result); success()
      notify(result.length ? `${result.length} mutual matches are ready` : 'No unseen matches left for you two')
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }
  const cardW = Math.min(220, width * 0.56)

  return (
    <Screen refresh contentStyle={{ gap: 32 }}>
      <View style={{ marginHorizontal: 20, padding: 24, gap: 12 }}>
        <Corners />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <Tile letter={me.name[0]} color={C.lime} rotate="-5deg" />
          <Icon name="together" size={24} color={C.muted} />
          <Tile letter={partner?.name[0] || '?'} color={partner ? C.rec : undefined} rotate="5deg" />
        </View>
        <Mono color={C.lime}>PAIR RECOMMENDATIONS</Mono>
        <Display size={52}>{partner ? `${me.name} + ${partner.name}` : 'Choose a partner'}</Display>
        <Body color={C.muted}>Balances both taste profiles, skips everything either of you has seen, then ranks five mutual matches.</Body>
      </View>

      <View style={{ gap: 16 }}>
        <View style={{ paddingHorizontal: 20, gap: 6 }}>
          <Mono color={C.lime}>STEP 01</Mono>
          <Display size={34}>Who’s watching with you?</Display>
        </View>
        <View style={{ paddingHorizontal: 20, gap: 10 }}>
          <SearchField value={q} onChangeText={setQ} placeholder="Search members" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label="Everyone" active={scope === 'all'} onPress={() => setScope('all')} />
            <Chip label="Following" icon="following" active={scope === 'following'} onPress={() => setScope('following')} />
          </View>
        </View>
        {shown.length ? (
          // Swipeable card rail instead of the web's grid — one thumb, one row.
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardW + 12} decelerationRate="fast"
            accessibilityRole="radiogroup" contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
            {shown.map(m => <PartnerCard key={m.id} member={m} width={cardW} on={m.id === partnerId} following={followed(m.id)} onPress={() => choose(m.id)} />)}
          </ScrollView>
        ) : (
          <Empty>{others.length ? 'No members match that search.' : 'No other members yet. Invite someone to compare taste.'}</Empty>
        )}
        {others.length > 0 && (
          <TicketButton label="Browse all members" icon="members" size="sm" color={C.surface2} textColor={C.text} style={{ marginHorizontal: 20 }} onPress={() => router.push('/members')} />
        )}
      </View>

      <View style={{ gap: 12 }}>
        <Ticket color={C.surface2} notch={14} style={{ marginHorizontal: 20, padding: 20, paddingHorizontal: 26, gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Mono>STEP 02</Mono>
            <Display size={28}>{partner ? <>{me.name} <Display size={28} color={C.lime}>+</Display> {partner.name}</> : 'Pick someone above'}</Display>
          </View>
          <TicketButton label={busy ? 'Matching…' : picks.length ? 'Recalculate' : 'Calculate five matches'} icon="match" size="lg" busy={busy} disabled={!partner} onPress={run} />
        </Ticket>
        {!!error && <View style={{ marginHorizontal: 20 }}><ErrorNote>{error}</ErrorNote></View>}
      </View>

      {picks.length > 0 && (
        <View style={{ gap: 14 }}>
          <View style={{ paddingHorizontal: 20, gap: 6 }}>
            <Mono color={C.lime}>FIVE MUTUAL MATCHES</Mono>
            <Display size={34}>Tonight, together</Display>
          </View>
          {picks.map((p, i) => <MatchCard key={p.media.id} pick={p} rank={i + 1} />)}
        </View>
      )}
    </Screen>
  )
}

function Tile({ letter, color, rotate }: { letter: string; color?: string; rotate: string }) {
  return (
    <View style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: color ?? 'transparent', borderWidth: color ? 0 : 2, borderStyle: 'dashed', borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center', transform: [{ rotate }] }}>
      <Display size={30} color={color ? C.bg : C.muted}>{letter}</Display>
    </View>
  )
}
