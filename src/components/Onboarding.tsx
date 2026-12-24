import { useEffect, useRef, useState } from 'react'
import { BackHandler, FlatList, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from './Icon'
import { Poster } from './blocks'
import { Body, Display, Empty, ErrorNote, GhostButton, Mono, SearchField, TicketButton, success, tap } from './ui'
import { t } from '@/lib/i18n'
import { PER_MEDIUM, STEPS, saveFavorites } from '@/lib/onboarding'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Media, Profile } from '@/lib/types'
import { useSearch } from '@/lib/useSearch'

const GAP = 12, PAGE = 20

/** A new member's first screen: up to three favorite films, series and books. Every step can be skipped. */
export function Onboarding({ profile, done }: { profile: Profile; done: (p: Profile) => void }) {
  const { catalog, trending } = useStore()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const [step, setStep] = useState(0)
  const [query, setQuery] = useState('')
  const [picks, setPicks] = useState<Media[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const tried = useRef(new Set<string>())

  const kind = STEPS[step], last = step === STEPS.length - 1
  const mine = picks.filter(m => m.type === kind), full = mine.length >= PER_MEDIUM
  const found = useSearch(catalog, query, kind)
  const popular = trending.filter(m => m.type === kind)
  const known = new Set(popular.map(m => m.id))
  const items = query.trim() ? found.items.slice(0, 36) : [...popular, ...catalog.filter(m => m.type === kind && !known.has(m.id))].slice(0, 24)
  const cols = width > 600 ? 5 : 3
  const w = (width - PAGE * 2 - GAP * (cols - 1)) / cols

  const go = (next: number) => { setQuery(''); setError(''); setStep(next) }
  useEffect(() => {
    // Android's back button goes one step back instead of leaving the app from under this screen.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (step > 0 && !saving) { setQuery(''); setError(''); setStep(step - 1) } return true })
    return () => sub.remove()
  }, [step, saving])

  const toggle = (m: Media) => {
    if (saving) return
    tap(); setError('')
    if (picks.some(x => x.id === m.id)) setPicks(picks.filter(x => x.id !== m.id))
    else if (!full) setPicks([...picks, m])
  }
  const finish = async () => {
    if (!picks.length && !tried.current.size) return done(profile)
    setSaving(true); setError('')
    try { const p = await saveFavorites(picks, tried.current); success(); done(p) }
    catch (e) { setError((e as Error).message); setSaving(false) }
  }

  const title = kind === 'movie' ? t('Which films do you love?') : kind === 'series' ? t('Which series do you love?') : t('Which books do you love?')
  const placeholder = kind === 'movie' ? t('Search any film…') : kind === 'series' ? t('Search any series…') : t('Search any book or author…')

  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, paddingTop: insets.top + 8 }]}>
      <View style={{ paddingHorizontal: PAGE, paddingBottom: 14, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
          <Mono color={C.lime}>{t('STEP {0} OF {1}', step + 1, STEPS.length)}</Mono>
          {!saving && (error || !last || !picks.length) ? <GhostButton small label={error || !picks.length ? t('Skip for now') : t('Save and finish')} onPress={error ? () => done(profile) : finish} /> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {STEPS.map((s, i) => <View key={s} style={{ flex: 1, height: 4, borderRadius: 4, backgroundColor: i <= step ? C.lime : C.surface2 }} />)}
        </View>
      </View>

      <FlatList
        key={`${kind}-${cols}`} data={items} keyExtractor={m => m.id} numColumns={cols} style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingHorizontal: PAGE, paddingBottom: 28, gap: 20 }} columnWrapperStyle={{ gap: GAP }}
        ListHeaderComponent={
          <View style={{ gap: 18 }}>
            <View style={{ gap: 8 }}>
              <Display size={42}>{title}</Display>
              <Body color={C.muted}>{step === 0 ? t('Welcome, {0}. Pick up to three of each: they go on your profile and shape what we suggest.', profile.name) : t('Pick up to three. You can change them later.')}</Body>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {Array.from({ length: PER_MEDIUM }, (_, i) => mine[i] ? (
                <Pressable key={mine[i].id} onPress={() => toggle(mine[i])} accessibilityRole="button" accessibilityLabel={t('Remove {0}', mine[i].title)}>
                  <Poster media={mine[i]} width={52} radius={4} />
                  <View style={{ position: 'absolute', top: 3, right: 3, width: 20, height: 20, borderRadius: 10, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={12} stroke={2.5} /></View>
                </Pressable>
              ) : (
                <View key={i} style={{ width: 52, aspectRatio: 2 / 3, borderRadius: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' }}><Mono size={13}>{i + 1}</Mono></View>
              ))}
              <Mono style={{ marginLeft: 6, flexShrink: 1 }}>{t('{0} / {1} PICKED', mine.length, PER_MEDIUM)}</Mono>
            </View>
            <SearchField value={query} onChangeText={setQuery} placeholder={placeholder} />
            {found.failed && <ErrorNote>{t('Live search is unavailable right now — showing titles already on InlandEmp.')}</ErrorNote>}
          </View>
        }
        ListEmptyComponent={<Empty>{found.searching ? t('SEARCHING…') : query.trim() ? t('Nothing matches “{0}”.', query) : t('Search for a title to get started.')}</Empty>}
        renderItem={({ item: m }) => {
          const on = picks.some(x => x.id === m.id), off = !on && full
          return (
            <Pressable onPress={() => toggle(m)} disabled={off} accessibilityRole="button" accessibilityState={{ selected: on, disabled: off }} accessibilityLabel={m.year ? `${m.title}, ${m.year}` : m.title}
              style={({ pressed }) => ({ width: w, gap: 6, opacity: off ? 0.4 : pressed ? 0.8 : 1 })}>
              <View>
                <Poster media={m} width={w} />
                {on && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 5, borderWidth: 3, borderColor: C.lime }]} />}
                {on && <View style={{ position: 'absolute', top: 7, right: 7, width: 30, height: 30, borderRadius: 15, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={18} stroke={2.5} color={C.bg} /></View>}
              </View>
              <Body color={C.text} weight="bold" size={13} lines={2}>{m.title}</Body>
            </Pressable>
          )
        }}
      />

      <View style={{ paddingHorizontal: PAGE, paddingTop: 12, paddingBottom: insets.bottom + 12, gap: 10, borderTopWidth: 1, borderTopColor: C.line }}>
        {!!error && <ErrorNote>{error}</ErrorNote>}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {step > 0 && !saving && <GhostButton label={t('Back')} icon="back" onPress={() => go(step - 1)} />}
          <TicketButton label={saving ? t('Saving…') : last ? t('Finish') : t('Next')} busy={saving} onPress={last ? finish : () => go(step + 1)} style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  )
}
