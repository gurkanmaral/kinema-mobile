import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BackHandler, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from './Icon'
import { Poster } from './blocks'
import { Body, Display, Empty, ErrorNote, Mono, SearchField, TicketButton, tap } from './ui'
import { request } from '@/lib/api'
import { locale, t, up } from '@/lib/i18n'
import { C } from '@/lib/theme'
import type { Media, Medium, Partner, Profile, TonightState } from '@/lib/types'
import { useSearch } from '@/lib/useSearch'

const MAX = 3, PAGE = 20
const dials = () => [
  { from: t('Light'), to: t('Heavy'), words: [t('LIGHT'), t('LIGHTISH'), t('IN BETWEEN'), t('DEEP'), t('HEAVY')] },
  { from: t('Calm'), to: t('Fast'), words: [t('VERY CALM'), t('CALM'), t('BALANCED'), t('LIVELY'), t('BREATHLESS')] },
  { from: t('Familiar'), to: t('Surprising'), words: [t('FAMILIAR'), t('KNOWN GROUND'), t('A LITTLE DIFFERENT'), t('DIFFERENT'), t('SURPRISING')] },
]
const flip = (list: string[], g: string) => (list.includes(g) ? list.filter(x => x !== g) : [...list, g])

export const seenLabel = (m: Medium) => (m === 'book' ? t('I’ve read it') : t('I’ve seen it'))

function TextButton({ label, back, onPress }: { label: string; back?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress() }} accessibilityRole="button" accessibilityLabel={back ? `${t('Back')}, ${label}` : label} hitSlop={8}
      style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: back ? 'flex-start' : 'center', opacity: pressed ? 0.7 : 1 })}>
      {back && <Icon name="back" size={20} />}<Body color={C.text} weight="bold">{label}</Body>
    </Pressable>
  )
}

/** A five-stop dial: drag it, tap a spot, or step it with the screen reader. */
function Dial({ from, to, words, value, onChange }: { from: string; to: string; words: string[]; value: number; onChange: (v: number) => void }) {
  const [width, setWidth] = useState(0)
  const at = (x: number) => { const v = Math.max(0, Math.min(4, Math.round((x - 14) / ((width - 28) / 4)))); if (width && v !== value) { tap(); onChange(v) } }
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel={t('{0} to {1}', from, to)} accessibilityValue={{ text: words[value] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onChange(Math.max(0, Math.min(4, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <Body size={14} style={{ flex: 1 }}>{from}</Body>
        <Display size={26}>{words[value]}</Display>
        <Body size={14} style={{ flex: 1, textAlign: 'right' }}>{to}</Body>
      </View>
      <View style={{ height: 46, justifyContent: 'center' }} onLayout={e => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
        onResponderGrant={e => at(e.nativeEvent.locationX)} onResponderMove={e => at(e.nativeEvent.locationX)}>
        <View pointerEvents="none" style={{ flexDirection: 'row', gap: 9, overflow: 'hidden' }}>{Array.from({ length: 50 }, (_, i) => <View key={i} style={{ width: 9, height: 6, backgroundColor: '#5A5A5A' }} />)}</View>
        {width > 0 && <View pointerEvents="none" style={{ position: 'absolute', left: ((width - 28) / 4) * value, width: 28, height: 38, borderRadius: 4, backgroundColor: C.lime }} />}
      </View>
    </View>
  )
}

/** Two short screens before the cards: a mood, then genres and titles to go by. Both can be skipped. */
export function TonightQuestions({ profile, partner, medium, state, back, done }: { profile: Profile; partner: Partner; medium: Medium; state: TonightState; back: () => void; done: () => void }) {
  const insets = useSafeAreaInsets()
  const [step, setStep] = useState<'mood' | 'wish'>('mood')
  const [mood, setMood] = useState(state.mine?.mood.length === 3 ? state.mine.mood : [2, 2, 1])
  const [useMood, setUseMood] = useState(!!state.mine?.mood.length)
  const [genres, setGenres] = useState(state.mine?.genres ?? [])
  const [avoid, setAvoid] = useState(state.mine?.avoid ?? [])
  const [like, setLike] = useState<Media[]>(state.mine?.like ?? [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    // Android's back button goes one question back.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (step === 'wish') setStep('mood'); else back(); return true })
    return () => sub.remove()
  }, [step, back])

  const save = async () => {
    setSaving(true); setError('')
    try {
      await request(`/together/${partner.id}/tonight?type=${medium}`, { method: 'PUT', body: JSON.stringify({ mood: useMood ? mood : [], genres, avoid, like: like.map(m => m.id) }) })
      done()
    } catch (e) { setError((e as Error).message); setSaving(false) }
  }
  const go = (withMood: boolean) => { setUseMood(withMood); setStep('wish') }
  const page = { flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8 }
  const foot = { paddingHorizontal: PAGE, paddingTop: 10, paddingBottom: insets.bottom + 8, gap: 4 }

  if (step === 'mood') return (
    <View style={page}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: PAGE, paddingBottom: 12, gap: 14 }}>
        <TextButton back label={medium === 'movie' ? t('A film with {0}', partner.name) : medium === 'series' ? t('A series with {0}', partner.name) : t('A book with {0}', partner.name)} onPress={back} />
        <Display size={46}>{t('HOW’S YOUR HEAD?')}</Display>
        <MoodFan medium={medium} mood={mood} />
        {dials().map((d, i) => <Dial key={d.from} {...d} value={mood[i]} onChange={v => setMood(mood.map((x, j) => (j === i ? v : x)))} />)}
      </ScrollView>
      <View style={foot}>
        <TicketButton size="lg" label={t('Continue')} onPress={() => go(true)} />
        <TextButton label={t('Skip this')} onPress={() => go(false)} />
      </View>
    </View>
  )

  const empty = !useMood && !genres.length && !avoid.length && !like.length
  return (
    <View style={page}>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: PAGE, paddingBottom: 20, gap: 28 }}>
        <View style={{ gap: 10 }}>
          <TextButton back label={t('Mood')} onPress={() => setStep('mood')} />
          <Display size={42}>{t('WHAT ARE YOU AFTER TONIGHT?')}</Display>
          <View accessibilityLiveRegion="polite"><Body>{genres.length >= MAX ? t('Three genres, all set.') : genres.length ? t('You can pick {0} more.', MAX - genres.length) : t('Pick up to three genres.')}</Body></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginLeft: -8 }}>
            {state.genres.map(g => {
              const on = genres.includes(g), off = !on && (genres.length >= MAX || avoid.includes(g))
              return (
                <Pressable key={g} disabled={off} onPress={() => { tap(); setGenres(flip(genres, g)) }} accessibilityRole="button" accessibilityLabel={t(g)} accessibilityState={{ selected: on, disabled: off }}
                  style={({ pressed }) => ({ minHeight: 46, paddingHorizontal: 8, justifyContent: 'center', borderRadius: 3, backgroundColor: on ? C.lime : 'transparent', opacity: off ? 0.35 : pressed ? 0.7 : 1 })}>
                  <Display size={36} color={on ? C.bg : C.text}>{up(t(g))}</Display>
                </Pressable>
              )
            })}
          </View>
        </View>
        <View style={{ gap: 12 }}>
          <Body color={C.text} weight="bold" size={17}>{t('Not tonight')}</Body>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {state.genres.filter(g => !genres.includes(g)).map(g => {
              const on = avoid.includes(g)
              return (
                <Pressable key={g} onPress={() => { tap(); setAvoid(flip(avoid, g)) }} accessibilityRole="button" accessibilityLabel={t(g)} accessibilityState={{ selected: on }}
                  style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 15, justifyContent: 'center', borderRadius: 22, borderWidth: 1.5, borderColor: on ? C.rec : '#4A4A4A', backgroundColor: on ? C.rec : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                  <Body size={14} weight="bold" color={on ? C.bg : C.soft} style={on && { textDecorationLine: 'line-through' }}>{t(g)}</Body>
                </Pressable>
              )
            })}
          </View>
        </View>
        <LikePicker medium={medium} genres={genres} like={like} setLike={setLike} />
        <HalfTicket name={profile.name} partner={partner} state={state} mood={useMood ? mood : []} genres={genres} avoid={avoid} like={like} />
      </ScrollView>
      <View style={foot}>
        {!!error && <ErrorNote>{error}</ErrorNote>}
        <TicketButton size="lg" label={saving ? t('Saving…') : empty ? t('Surprise us') : t('Deal my cards')} busy={saving} onPress={save} />
      </View>
    </View>
  )
}

/** The three titles closest to the mood. The last ones stay up while new ones load. */
function MoodFan({ medium, mood }: { medium: Medium; mood: number[] }) {
  const { width, height } = useWindowDimensions()
  const [items, setItems] = useState<Media[]>([])
  const [failed, setFailed] = useState(false)
  const [version, setVersion] = useState(0)
  /** The last title marked as seen here, so a slip can be taken back. */
  const [last, setLast] = useState<Media | null>(null)
  const [heavy, fast, strange] = mood
  useEffect(() => {
    const ctl = new AbortController()
    const id = setTimeout(() => {
      request<Media[]>(`/mood?type=${medium}&heavy=${heavy}&fast=${fast}&strange=${strange}`, { signal: ctl.signal })
        .then(r => { setItems(r); setFailed(false) }, () => { if (!ctl.signal.aborted) setFailed(true) })
    }, 180)
    return () => { clearTimeout(id); ctl.abort() }
  }, [medium, heavy, fast, strange, version])
  const gone = async (m: Media) => {
    tap()
    try { await request(`/seen/${m.id}`, { method: 'PUT', body: JSON.stringify({ verdict: 0 }) }); setLast(m); setVersion(v => v + 1) } catch { setFailed(true) }
  }
  const undo = async (m: Media) => {
    tap()
    try { await request(`/seen/${m.id}`, { method: 'DELETE' }); setLast(null); setVersion(v => v + 1) } catch { setFailed(true) }
  }
  const big = Math.min(140, height * 0.16, width * 0.36), small = big * 0.8, side = (width - PAGE * 2) / 2
  // The closest one goes in the middle, on top.
  const fan = [items[1], items[0], items[2]]
  return (
    <View style={{ gap: 10 }}>
      <View style={{ height: big * 1.5 + 6 }}>
        {fan.map((m, i) => {
          if (!m) return null
          const w = i === 1 ? big : small
          return (
            <Pressable key={m.id} onPress={() => gone(m)} accessibilityRole="button" accessibilityLabel={`${seenLabel(medium)}: ${m.title}`}
              style={({ pressed }) => ({ position: 'absolute', zIndex: i === 1 ? 1 : 0, top: i === 1 ? 0 : big * 0.12, left: side - w / 2 + (i - 1) * big * 0.84, transform: [{ rotate: `${(i - 1) * 7}deg` }], borderWidth: 4, borderColor: C.bg, borderRadius: 10, margin: -4, opacity: pressed ? 0.8 : 1 })}>
              <Poster media={m} width={w} radius={6} />
            </Pressable>
          )
        })}
      </View>
      {last && !failed ? (
        // Takes the hint's place, so the dials below don't move.
        <Pressable onPress={() => undo(last)} accessibilityRole="button" accessibilityLiveRegion="polite" hitSlop={12}>
          <Body size={14} lines={1} style={{ textAlign: 'center' }}>{medium === 'book' ? t('Marked as read: {0}.', last.title) : t('Marked as seen: {0}.', last.title)} <Body size={14} weight="bold" color={C.lime}>{t('Undo')}</Body></Body>
        </Pressable>
      ) : <Body size={14} style={{ textAlign: 'center' }}>{failed ? t('Couldn’t load suggestions. Your mood still counts.') : medium === 'book' ? t('Closest to you right now. Tap one you’ve read to swap it.') : t('Closest to you right now. Tap one you’ve seen to swap it.')}</Body>}
    </View>
  )
}

function LikePicker({ medium, genres, like, setLike }: { medium: Medium; genres: string[]; like: Media[]; setLike: (m: Media[]) => void }) {
  const [query, setQuery] = useState('')
  const [loved, setLoved] = useState<Media[]>([])
  useEffect(() => { let live = true; request<Media[]>(`/loved?type=${medium}`).then(r => { if (live) setLoved(r) }, () => {}); return () => { live = false } }, [medium])
  const found = useSearch(loved, query, medium)
  const searching = !!query.trim()
  const fits = (m: Media) => m.genres.filter(g => genres.includes(g)).length
  const picked = new Set(like.map(m => m.id))
  const items = (searching ? found.items : [...like, ...loved.filter(m => !picked.has(m.id)).sort((a, b) => fits(b) - fits(a))]).slice(0, 15)
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <Body color={C.text} weight="bold" size={17}>{t('Something like…')}</Body>
        <Body size={14}>{t('Pick up to three you know and love. They won’t come up as cards.')}</Body>
      </View>
      <SearchField value={query} onChangeText={setQuery} placeholder={t('Search')} />
      {found.failed && <ErrorNote>{t('Live search is unavailable right now — showing titles already on InlandEmp.')}</ErrorNote>}
      {items.length ? (
        // One row to swipe through keeps the page short.
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAGE }} contentContainerStyle={{ gap: 14, paddingHorizontal: PAGE, paddingVertical: 5 }}>
          {items.map(m => {
            const n = like.findIndex(x => x.id === m.id) + 1, off = !n && like.length >= MAX
            return (
              <Pressable key={m.id} disabled={off} onPress={() => { tap(); setLike(n ? like.filter(x => x.id !== m.id) : [...like, m]) }} accessibilityRole="button" accessibilityLabel={m.year ? `${m.title}, ${m.year}` : m.title} accessibilityState={{ selected: n > 0, disabled: off }}
                style={({ pressed }) => ({ width: 96, gap: 9, opacity: off ? 0.35 : pressed ? 0.8 : 1 })}>
                <View>
                  <Poster media={m} width={96} />
                  {n > 0 && <View pointerEvents="none" style={{ position: 'absolute', top: -5, right: -5, bottom: -5, left: -5, borderRadius: 9, borderWidth: 3, borderColor: C.lime }} />}
                  {n > 0 && <View style={{ position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={16} color={C.bg} stroke={2.5} /></View>}
                </View>
                <Body color={C.text} weight="bold" size={13} lines={2} style={{ lineHeight: 17 }}>{m.title}</Body>
              </Pressable>
            )
          })}
        </ScrollView>
      ) : <Empty>{found.searching ? t('SEARCHING…') : searching ? t('Nothing matches “{0}”.', query) : t('Loading…')}</Empty>}
    </View>
  )
}

function HalfTicket({ name, partner, state, mood, genres, avoid, like }: { name: string; partner: Partner; state: TonightState; mood: number[]; genres: string[]; avoid: string[]; like: Media[] }) {
  const { answered, others } = state
  return (
    <View style={{ gap: 14 }}>
      <View>
        <View style={{ backgroundColor: C.lime, borderTopLeftRadius: 6, borderTopRightRadius: 6, padding: 20, paddingBottom: 14, gap: 8 }}>
          <Mono color={C.bg}>{up(name)}</Mono>
          <Display size={32} color={C.bg}>{genres.length ? genres.map(g => up(t(g))).join('   ') : t('SURPRISE')}</Display>
          {mood.length === 3 && <Body size={14} weight="bold" color={C.bg}>{dials().map((d, i) => d.words[mood[i]].toLocaleLowerCase(locale())).join(', ')}</Body>}
          {avoid.length > 0 && <Body size={14} weight="bold" color={C.bg}>{t('Not tonight: {0}', avoid.map(g => t(g)).join(', '))}</Body>}
          {like.length > 0 && <View style={{ flexDirection: 'row', gap: 7 }}>{like.map(m => <View key={m.id} accessible accessibilityRole="image" accessibilityLabel={m.title}><Poster media={m} width={50} radius={3} /></View>)}</View>}
        </View>
        <View style={{ flexDirection: 'row', height: 7, marginTop: -1, overflow: 'hidden' }}>{Array.from({ length: 60 }, (_, i) => <View key={i} style={{ width: 12, height: 12, marginTop: -6, borderRadius: 6, backgroundColor: C.lime }} />)}</View>
      </View>
      <View style={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#5A5A5A', borderRadius: 6, padding: 18, gap: 6 }}>
        <Mono color={C.soft}>{up(partner.name)}</Mono>
        <Body>{answered >= others ? t('Answered. The cards fit you both.') : answered ? t('{0} of {1} have answered.', answered, others) : t('No answer yet, but there’s no need to wait.')}</Body>
      </View>
      <Body size={14}>{partner.id.startsWith('g-') ? t('Your answers stay private, and so do theirs.') : t('{0} can’t see your answers, and you can’t see theirs.', partner.name)}</Body>
    </View>
  )
}

/** "How was it?" for a card someone has already seen. */
export function SeenSheet({ media, close, rate }: { media: Media; close: () => void; rate: (verdict: number) => void }) {
  const insets = useSafeAreaInsets()
  const latest = useRef(close)
  useEffect(() => { latest.current = close }, [close])
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { latest.current(); return true }); return () => sub.remove() }, [])
  const answer = (v: number, label: ReactNode) => (
    <Pressable key={v} onPress={() => { tap(); rate(v); close() }} accessibilityRole="button"
      style={({ pressed }) => ({ flex: 1, minHeight: 54, paddingHorizontal: 4, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: v === 1 ? C.lime : '#2C2C2C', opacity: pressed ? 0.8 : 1 })}>
      <Body weight="bold" color={v === 1 ? C.bg : C.text}>{label}</Body>
    </Pressable>
  )
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
      <Pressable onPress={close} accessibilityRole="button" accessibilityLabel={t('Close')} style={[StyleSheet.absoluteFill, { backgroundColor: '#000000b3' }]} />
      <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 22, paddingBottom: insets.bottom + 18, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Poster media={media} width={56} radius={4} />
          <View style={{ flex: 1, gap: 4 }}><Display size={36}>{t('HOW WAS IT?')}</Display><Body color={C.text} weight="bold" lines={2}>{media.title}</Body></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>{answer(-1, t('Didn’t like it'))}{answer(0, t('It was okay'))}{answer(1, t('Loved it'))}</View>
        <Body size={14}>{t('It won’t come up again, and the next cards take your answer into account. It isn’t added to your diary.')}</Body>
      </View>
    </View>
  )
}
