import { useState } from 'react'
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/Icon'
import { Body, Chip, Corners, Display, Empty, Mono, SearchField, Ticket, TicketButton, tap } from '@/components/ui'
import { Groups } from '@/components/extras'
import { LoginGate, PartnerCard, Screen } from '@/components/blocks'
import { mediumLabel, typeIcon } from '@/lib/media'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Medium, Partner } from '@/lib/types'
import { t } from '@/lib/i18n'

const mediums = (): { id: Medium; label: string }[] => [
  { id: 'movie', label: t('Film') },
  { id: 'series', label: t('Series') },
  { id: 'book', label: t('Book') },
]

export default function Together() {
  const { profile } = useStore()
  if (!profile) return <LoginGate kind="together" />
  return <TogetherPicker />
}

function TogetherPicker() {
  const { profile, members, groups } = useStore()
  const { with: invited } = useLocalSearchParams<{ with?: string }>()
  const me = profile!
  const { width } = useWindowDimensions()
  const others = members.filter(x => x.id !== me.id)
  const followed = (id: string) => me.following.includes(id)
  // Default partner: someone you follow, otherwise the first other member (members may load after first render).
  const [chosenId, setPartnerId] = useState<string | null>(null)
  const partnerId = chosenId ?? invited ?? (others.find(x => followed(x.id)) || others[0])?.id ?? ''
  const group = groups.find(g => g.id === partnerId)
  const [q, setQ] = useState('')
  const [scope, setScope] = useState<'all' | 'following'>('all')
  const [medium, setMedium] = useState<Medium | null>(null)
  const partner: Partner | undefined = group ?? others.find(x => x.id === partnerId)
  const alone = !!group && group.members.length < 2
  const shown = others
    .filter(x => scope === 'all' || followed(x.id))
    .filter(x => `${x.name} ${x.id} ${x.bio}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => +followed(b.id) - +followed(a.id) || b.entries - a.entries || a.name.localeCompare(b.name))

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
        <Mono color={C.lime}>{t('SWIPE TOGETHER')}</Mono>
        <Display size={52}>{partner ? `${me.name} + ${partner.name}` : t('Choose a partner')}</Display>
        <Body color={C.muted}>{t('You both swipe, each on your own phone. When you both like the same title, it’s a match. Likes stay private until then.')}</Body>
      </View>

      <View style={{ paddingHorizontal: 20, gap: 16 }}>
        <View style={{ gap: 6 }}>
          <Mono color={C.lime}>{t('STEP 01')}</Mono>
          <Display size={34}>{t('What are you choosing?')}</Display>
        </View>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>
          {mediums().map(m => {
            const on = medium === m.id
            return (
              <Pressable key={m.id} onPress={() => { tap(); setMedium(m.id) }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={m.label}
                style={{ flex: 1, height: 108, gap: 12, borderRadius: 14, borderWidth: 2, borderColor: on ? C.lime : C.line, backgroundColor: on ? '#1c2110' : C.surface, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={typeIcon(m.id)} size={30} color={on ? C.lime : C.text} />
                <Display size={24}>{m.label}</Display>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View style={{ gap: 16 }}>
        <View style={{ paddingHorizontal: 20, gap: 6 }}>
          <Mono color={C.lime}>{t('STEP 02')}</Mono>
          <Display size={34}>{t('Who’s choosing with you?')}</Display>
        </View>
        <View style={{ paddingHorizontal: 20, gap: 10 }}>
          <SearchField value={q} onChangeText={setQ} placeholder={t('Search members')} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label={t('Everyone')} active={scope === 'all'} onPress={() => setScope('all')} />
            <Chip label={t('Following')} icon="following" active={scope === 'following'} onPress={() => setScope('following')} />
          </View>
        </View>
        {shown.length ? (
          // Swipeable card rail instead of the web's grid — one thumb, one row.
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardW + 12} decelerationRate="fast"
            accessibilityRole="radiogroup" contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
            {shown.map(m => <PartnerCard key={m.id} member={m} width={cardW} on={m.id === partnerId} following={followed(m.id)} onPress={() => setPartnerId(m.id)} />)}
          </ScrollView>
        ) : (
          <Empty>{others.length ? t('No members match that search.') : t('No other members yet. Invite someone to compare taste.')}</Empty>
        )}
        {others.length > 0 && (
          <TicketButton label={t('Browse all members')} icon="members" size="sm" color={C.surface2} textColor={C.text} style={{ marginHorizontal: 20 }} onPress={() => router.push('/members')} />
        )}
      </View>

      <Groups chosen={partnerId} choose={setPartnerId} />

      <View style={{ gap: 12 }}>
        <Ticket color={C.surface2} notch={14} style={{ marginHorizontal: 20, padding: 20, paddingHorizontal: 26, gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Mono>{t('STEP 03')}</Mono>
            <Display size={28}>{partner ? <>{me.name} <Display size={28} color={C.lime}>+</Display> {partner.name}</> : t('Pick someone above')}</Display>
          </View>
          <TicketButton label={alone ? t('Invite someone first') : medium ? t('Start swiping {0}', mediumLabel(medium)) : t('Choose film, series or book first')} icon="together" size="lg" disabled={!partner || !medium || alone}
            onPress={() => { if (partner && medium) router.push({ pathname: '/swipe', params: { partner: partner.id, type: medium } }) }} />
        </Ticket>
      </View>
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
