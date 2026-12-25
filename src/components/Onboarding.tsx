import { useEffect, useRef, useState } from 'react'
import { BackHandler, FlatList, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from './Icon'
import { Poster } from './blocks'
import { Body, Dashed, Display, Empty, ErrorNote, Mono, SearchField, Ticket, TicketButton, success, tap } from './ui'
import { request } from '@/lib/api'
import { t, up } from '@/lib/i18n'
import { POSTERS } from '@/lib/media'
import { PER_MEDIUM, STEPS, saveFavorites } from '@/lib/onboarding'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Media, Medium, Profile } from '@/lib/types'
import { useSearch } from '@/lib/useSearch'

const GAP = 18, PAGE = 20
/** Posters that ship with the app, so the wall is there at once. */
const WALL = ['m17', 't02', 'b02', 'm07', 't01', 'm03', 'b04', 'm09', 'b03', 'm08', 'b06', 'm02']
const WELCOME = 0, TICKET = STEPS.length + 1
const LABEL: Record<Medium, string> = { movie: 'FILMS', series: 'SERIES', book: 'BOOKS' }

function TextButton({ label, icon, onPress, disabled }: { label: string; icon?: 'back'; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress() }} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} hitSlop={8}
      style={({ pressed }) => ({ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : pressed ? 0.7 : 1 })}>
      {icon ? <Icon name={icon} size={22} /> : <Body color={C.text} weight="bold">{label}</Body>}
    </Pressable>
  )
}

function Holes() {
  return <View style={{ flexDirection: 'row', gap: 9, overflow: 'hidden' }}>{Array.from({ length: 60 }, (_, i) => <View key={i} style={{ width: 9, height: 5, backgroundColor: '#3A3A3A' }} />)}</View>
}

/** A new member's first visit: a welcome, up to three favorite films, series and books, then a ticket made of them. */
export function Onboarding({ profile, done }: { profile: Profile; done: (p: Profile) => void }) {
  const { catalog } = useStore()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const [step, setStep] = useState(WELCOME)
  const [query, setQuery] = useState('')
  const [picks, setPicks] = useState<Media[]>([])
  const [loved, setLoved] = useState<Media[] | null>(null)
  /** What the server had after the last save; the ticket hands it on. */
  const [saved, setSaved] = useState(profile)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const tried = useRef(new Set<string>())

  const kind = STEPS[step - 1] ?? 'movie', last = step === STEPS.length
  const of = (k: Medium) => picks.filter(m => m.type === k)
  const mine = of(kind), full = mine.length >= PER_MEDIUM
  const searching = !!query.trim()
  const known = new Set(loved?.map(m => m.id))
  const all = loved?.length ? [...loved, ...(searching ? catalog.filter(m => !known.has(m.id)) : [])] : catalog
  const found = useSearch(all, query, kind)
  const items = searching ? found.items.slice(0, 36) : loved === null ? [] : all.filter(m => m.type === kind).slice(0, 24)
  const small = height < 740
  const cols = searching ? 1 : width > 600 ? 5 : 3
  const w = (width - PAGE * 2 - GAP * (cols - 1)) / cols

  useEffect(() => { request<Media[]>('/loved').then(setLoved, () => setLoved([])) }, [])
  const go = (next: number) => { setQuery(''); setError(''); setStep(next) }
  useEffect(() => {
    // Android's back button goes one step back instead of leaving the app from under this screen.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (step > WELCOME && !saving) { setQuery(''); setError(''); setStep(step - 1) } return true })
    return () => sub.remove()
  }, [step, saving])

  const toggle = (m: Media) => {
    if (saving) return
    tap(); setError('')
    if (picks.some(x => x.id === m.id)) setPicks(picks.filter(x => x.id !== m.id))
    else if (!full) setPicks([...picks, m])
  }
  const finish = async () => {
    if (picks.length || tried.current.size) {
      setSaving(true); setError('')
      try { setSaved(await saveFavorites(picks, tried.current)); success() }
      catch (e) { setError((e as Error).message); setSaving(false); return }
      setSaving(false)
    }
    go(TICKET)
  }

  const page = [StyleSheet.absoluteFill, { backgroundColor: C.bg }]

  if (step === WELCOME) {
    const tile = (width * 1.2 - 30) / 4
    return (
      <View accessibilityViewIsModal style={page}>
        <View style={{ flex: 1, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={{ position: 'absolute', left: -width * 0.1, top: -70, width: width * 1.2 + 1, flexDirection: 'row', flexWrap: 'wrap', gap: 10, transform: [{ rotate: '-7deg' }] }}>
            {WALL.map(id => <Image key={id} source={POSTERS[id]} style={{ width: tile, height: tile * 1.5, borderRadius: 5 }} contentFit="cover" />)}
          </View>
          <LinearGradient colors={['#0B0B0B66', '#0B0B0B00', '#0B0B0B']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
        </View>
        <View style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 12, gap: 16 }}>
          <Mono color={C.lime} size={12}>{up(t('Welcome, {0}', profile.name))}</Mono>
          <Display size={small ? 42 : 52}>{t('NINE STORIES THAT TELL WHO YOU ARE.')}</Display>
          <Body size={16}>{t('Pick three films, three series and three books you love. They go on your profile, and our suggestions start from them.')}</Body>
          <View style={{ gap: 6, marginTop: small ? 4 : 20 }}>
            <TicketButton size="lg" label={t('Start picking')} onPress={() => go(1)} />
            <TextButton label={t('Skip for now')} onPress={() => go(TICKET)} />
          </View>
        </View>
      </View>
    )
  }

  if (step === TICKET) {
    const frame = Math.min(77, (width - 48 - 52 - 14) / 3, height * 0.092)
    return (
      <View accessibilityViewIsModal style={[page, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 8 }]}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 20, gap: 20 }}>
          <View style={{ gap: 8 }}>
            <Display size={small ? 38 : 46}>{picks.length ? t('YOUR TICKET IS READY.') : t('YOUR TICKET IS WAITING.')}</Display>
            <Body size={16}>{picks.length ? t('Your picks are on your profile now. You can change them any time.') : t('You haven’t picked anything yet. You can add favorites from any title’s page.')}</Body>
          </View>
          <Ticket color={C.lime} notch={13} style={{ paddingHorizontal: 26, paddingTop: 20, paddingBottom: 18, gap: 14 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', columnGap: 12 }}>
              <Display size={36} color={C.bg} lines={2}>{up(profile.name)}</Display>
              <Mono color={C.bg} size={11}>{t('ADMIT ONE')} · Nº 001</Mono>
            </View>
            <View style={{ gap: 7, alignSelf: 'center' }}>
              {STEPS.map(k => (
                <View key={k} style={{ flexDirection: 'row', gap: 7 }}>
                  {Array.from({ length: PER_MEDIUM }, (_, i) => { const m = of(k)[i]; return m
                    ? <View key={m.id} accessible accessibilityRole="image" accessibilityLabel={m.title}><Poster media={m} width={frame} radius={3} /></View>
                    : <View key={i} style={{ width: frame, aspectRatio: 2 / 3, borderRadius: 3, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.bg, opacity: 0.55 }} /> })}
                </View>
              ))}
            </View>
            <Dashed color={C.bg} />
            <Mono color={C.bg} size={11} style={{ textAlign: 'center' }}>{t('{0} FILMS · {1} SERIES · {2} BOOKS', of('movie').length, of('series').length, of('book').length)}</Mono>
          </Ticket>
        </ScrollView>
        <View style={{ paddingHorizontal: 24, gap: 4 }}>
          <TicketButton size="lg" label={t('Enter my diary')} onPress={() => done(saved)} />
          <TextButton label={picks.length ? t('Change my picks') : t('Pick now')} onPress={() => go(1)} />
        </View>
      </View>
    )
  }

  const title = kind === 'movie' ? t('Which films do you love?') : kind === 'series' ? t('Which series do you love?') : t('Which books do you love?')
  const placeholder = kind === 'movie' ? t('Search any film…') : kind === 'series' ? t('Search any series…') : t('Search any book or author…')
  const next = !mine.length && !(last && picks.length) ? t('Skip this') : kind === 'movie' ? t('On to series') : kind === 'series' ? t('On to books') : t('Print my ticket')
  const frame = Math.min(44, (width - PAGE * 2 - 16 - 24) / 9)

  return (
    <View accessibilityViewIsModal style={[page, { paddingTop: insets.top }]}>
      <View style={{ paddingHorizontal: PAGE, paddingBottom: 12, gap: small ? 6 : 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginLeft: -12 }}>
          <TextButton label={t('Back')} icon="back" disabled={saving} onPress={() => go(step - 1)} />
          <TextButton label={error ? t('Skip for now') : t('Finish')} disabled={saving} onPress={error ? () => done(saved) : finish} />
        </View>
        <Display size={small ? 32 : 40}>{title}</Display>
        <View accessibilityLiveRegion="polite"><Body>{full ? t('All three picked. Tap one to change it.') : mine.length ? t('You can pick {0} more.', PER_MEDIUM - mine.length) : t('Pick up to three.')}</Body></View>
        <SearchField value={query} onChangeText={setQuery} placeholder={placeholder} />
        {found.failed && <ErrorNote>{t('Live search is unavailable right now — showing titles already on InlandEmp.')}</ErrorNote>}
      </View>

      <FlatList
        key={`${kind}-${cols}`} data={items} keyExtractor={m => m.id} numColumns={cols} style={{ flex: 1 }}
        extraData={picks} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 6, paddingBottom: 24, gap: searching ? 0 : 22 }} columnWrapperStyle={cols > 1 ? { gap: GAP } : undefined}
        ListEmptyComponent={<Empty>{!searching && loved === null ? t('Loading…') : found.searching ? t('SEARCHING…') : searching ? t('Nothing matches “{0}”.', query) : t('Search for a title to get started.')}</Empty>}
        renderItem={({ item: m }) => {
          const n = mine.findIndex(x => x.id === m.id) + 1, off = !n && full
          const press = { onPress: () => toggle(m), disabled: off, accessibilityRole: 'button', accessibilityState: { selected: n > 0, disabled: off }, accessibilityLabel: m.year ? `${m.title}, ${m.year}` : m.title } as const
          if (searching) return (
            <Pressable {...press} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2A2A2A', opacity: off ? 0.35 : pressed ? 0.8 : 1 })}>
              <Poster media={m} width={52} radius={4} />
              <View style={{ flex: 1, gap: 2 }}>
                <Body color={C.text} weight="bold" size={16} lines={2}>{m.title}</Body>
                <Body color={C.muted} size={14} lines={1}>{[m.creator, m.year || ''].filter(Boolean).join(' · ')}</Body>
              </View>
              <Body color={n ? C.lime : C.text} weight="bold" size={14}>{n ? t('Picked') : t('Add')}</Body>
            </Pressable>
          )
          return (
            <Pressable {...press} style={({ pressed }) => ({ width: w, gap: 9, opacity: off ? 0.35 : pressed ? 0.8 : 1 })}>
              <View>
                <Poster media={m} width={w} />
                {n > 0 && <View pointerEvents="none" style={{ position: 'absolute', top: -5, right: -5, bottom: -5, left: -5, borderRadius: 9, borderWidth: 3, borderColor: C.lime }} />}
                {n > 0 && <View style={{ position: 'absolute', top: 7, right: 7, width: 30, height: 30, borderRadius: 15, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Mono color={C.bg} size={15} style={{ letterSpacing: 0 }}>{n}</Mono></View>}
              </View>
              <Body color={C.text} weight="bold" size={13} lines={2} style={{ lineHeight: 17 }}>{m.title}</Body>
            </Pressable>
          )
        }}
      />

      <View style={{ backgroundColor: C.surface, paddingTop: 9, paddingBottom: insets.bottom + 6, gap: 9 }}>
        <Holes />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: PAGE }}>
          {STEPS.map(k => {
            const now = k === kind
            return (
              <View key={k} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {Array.from({ length: PER_MEDIUM }, (_, i) => { const m = of(k)[i]; return m
                    ? <Pressable key={m.id} onPress={() => toggle(m)} accessibilityRole="button" accessibilityLabel={t('Remove {0}', m.title)}><Poster media={m} width={frame} radius={3} /></Pressable>
                    : <View key={i} style={{ width: frame, aspectRatio: 2 / 3, borderRadius: 3, borderWidth: 1.5, borderStyle: 'dashed', borderColor: now ? C.lime : '#5A5A5A', alignItems: 'center', justifyContent: 'center' }}><Mono color={now ? C.lime : C.muted} size={12} style={{ letterSpacing: 0 }}>{i + 1}</Mono></View> })}
                </View>
                <Mono color={now ? C.lime : C.muted}>{t(LABEL[k])}</Mono>
              </View>
            )
          })}
        </View>
        <Holes />
        <View style={{ paddingHorizontal: PAGE, paddingTop: 4, gap: 8 }}>
          {!!error && <ErrorNote>{error}</ErrorNote>}
          <TicketButton size="lg" label={saving ? t('Saving…') : next} busy={saving} onPress={last ? finish : () => go(step + 1)} />
        </View>
      </View>
    </View>
  )
}
