import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { AccessibilityInfo, Animated, PanResponder, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon, type IconName } from '@/components/Icon'
import { SeenSheet, TonightQuestions, seenLabel } from '@/components/Tonight'
import { BackBar, Poster, openMedia } from '@/components/blocks'
import { Body, Display, Empty, ErrorNote, GhostButton, Mono, TicketButton, success, thud } from '@/components/ui'
import { mediumLabel, typeLabel } from '@/lib/media'
import { request } from '@/lib/api'
import { serverText, t, up } from '@/lib/i18n'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Media, Medium, Partner, Profile, SwipeCard, TonightState } from '@/lib/types'
import { useSwipeSession } from '@/lib/useSwipeSession'

const SWIPE_DISTANCE = 110

export default function Swipe() {
  const { partner: partnerId, type } = useLocalSearchParams<{ partner: string; type: string }>()
  const { profile, members, groups } = useStore()
  const partner: Partner | undefined = [...groups, ...members].find(m => m.id === partnerId)
  if (!profile || !partner || !(type === 'movie' || type === 'series' || type === 'book')) return <Redirect href={{ pathname: '/together', params: partnerId ? { with: partnerId } : {} }} />
  return <Gate key={`${partner.id}:${type}`} profile={profile} partner={partner} medium={type} />
}

/** Asks what you want tonight, unless you answered in the last day, then deals the cards. */
function Gate({ profile, partner, medium }: { profile: Profile; partner: Partner; medium: Medium }) {
  const insets = useSafeAreaInsets()
  const [state, setState] = useState<TonightState | null>(null)
  const [asking, setAsking] = useState(false)
  const [failed, setFailed] = useState('')
  /** Counts up with every new answer, so the deck starts over. */
  const [round, setRound] = useState(0)
  const load = useCallback(() => request<TonightState>(`/together/${partner.id}/tonight?type=${medium}`), [partner.id, medium])
  const start = useCallback(() => load().then(s => { setFailed(''); setState(s); setAsking(!s.mine) }, (e: Error) => setFailed(e.message)), [load])
  useEffect(() => { start() }, [start])
  // The questions start from the saved answers, so those have to be here first.
  const ask = () => load().then(setState, () => {}).then(() => { setRound(n => n || 1); setAsking(true) })
  const leave = useCallback(() => { if (round) setAsking(false); else router.back() }, [round])
  if (!state) return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8, gap: 24 }}>
      <BackBar />
      {failed ? <View style={{ marginHorizontal: 20, gap: 14 }}><ErrorNote>{failed}</ErrorNote><GhostButton small label={t('Try again')} icon="rewatch" onPress={start} /></View> : <Empty>{t('Loading…')}</Empty>}
    </View>
  )
  if (asking) return <TonightQuestions profile={profile} partner={partner} medium={medium} state={state} back={leave} done={() => { setRound(n => n + 1); setAsking(false) }} />
  return <Session key={round} partner={partner} medium={medium} ask={ask} />
}

function Session({ partner, medium, ask }: { partner: Partner; medium: Medium; ask: () => void }) {
  const insets = useSafeAreaInsets()
  const { refresh, remember } = useStore()
  // The details sheet reads from the local catalog, so pick up titles added since the app opened.
  useEffect(() => { refresh() }, [refresh])
  const s = useSwipeSession(partner.id, medium)
  const top = useRef<CardHandle>(null)
  const moving = useRef(false)
  /** The card being marked as seen. */
  const [rating, setRating] = useState<SwipeCard | null>(null)
  const [area, setArea] = useState({ w: 0, h: 0 })
  const card = s.deck[0]
  const label = mediumLabel(medium)
  // Leave room for the two cards peeking out below the top one.
  const width = Math.max(0, Math.min(area.w, ((area.h - 28) * 2) / 3))

  const decide = async (liked: boolean) => {
    if (!card || !top.current || moving.current) return
    moving.current = true
    thud()
    const gone = top.current.flyOut(liked)
    s.swipe(card, liked, gone)
    await gone
    moving.current = false
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12, gap: 14 }}>
      <View accessibilityElementsHidden={!!s.celebrate || !!rating} importantForAccessibility={s.celebrate || rating ? 'no-hide-descendants' : 'auto'} style={{ flex: 1, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}><BackBar title={`${up(label)} · ${up(partner.name)}`} /></View>
          <Pressable onPress={ask} accessibilityRole="button" accessibilityLabel={t('What I want tonight')} hitSlop={8} style={({ pressed }) => ({ width: 44, height: 44, marginRight: 20, borderRadius: 22, backgroundColor: pressed ? C.surface2 : C.surface, alignItems: 'center', justifyContent: 'center' })}>
            <Icon name="filter" size={20} />
          </Pressable>
        </View>
        <Mono size={10} style={{ textAlign: 'center' }}>
          {s.partnerSwipes ? t('{0} HAS SWIPED {1}', up(partner.name), s.partnerSwipes) : t('{0} HASN’T STARTED YET', up(partner.name))}
        </Mono>

        <View style={{ flex: 1, marginHorizontal: 20, alignItems: 'center', justifyContent: card ? 'flex-start' : 'center' }}
          onLayout={e => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {card ? (
            <View style={{ width, height: width * 1.5 }}>
              {width > 0 && s.deck.slice(0, 3).map((c, i) => (
                <Card key={`${c.media.id}:${c.deal ?? 0}`} ref={i === 0 ? top : undefined} card={c} depth={i} width={width} decide={decide} />
              )).reverse()}
            </View>
          ) : s.finished ? (
            <View style={{ gap: 16, alignItems: 'center' }}>
              <Display size={36}>{t('That’s every card.')}</Display>
              <Body color={C.muted} style={{ textAlign: 'center' }}>{t('If {0} likes something you liked, it’ll show up in your matches.', partner.name)}</Body>
              <GhostButton small label={t('Check for new {0}', label)} onPress={s.retry} />
            </View>
          ) : s.error && s.loaded ? (
            <GhostButton small label={t('Try again')} icon="rewatch" onPress={s.retry} />
          ) : (
            <Empty>{t('Dealing cards…')}</Empty>
          )}
        </View>

        {!!s.error && <View style={{ marginHorizontal: 20 }}><ErrorNote>{s.error}</ErrorNote></View>}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <RoundButton small name="rewatch" label={t('Undo last swipe')} disabled={!s.canUndo} onPress={s.undo} />
          <RoundButton caption name="close" label={t('Pass')} color={C.rec} disabled={!card} onPress={() => decide(false)} />
          <RoundButton caption name="watched" label={seenLabel(medium)} disabled={!card} onPress={() => { if (card) setRating(card) }} />
          <RoundButton caption name="favorite-filled" label={t('Like')} color={C.bg} background={C.lime} disabled={!card} onPress={() => decide(true)} />
          <RoundButton small name="more" label={t('See details')} disabled={!card} onPress={() => { if (card) openMedia(card.media, remember) }} />
        </View>

        {s.matches.length > 0 && (
          <View style={{ gap: 8 }}>
            <Mono color={C.lime} style={{ paddingHorizontal: 20 }}>{t('YOUR MATCHES ({0})', s.matches.length)}</Mono>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
              {s.matches.map(m => (
                <Pressable key={m.id} onPress={() => openMedia(m, remember)} accessibilityRole="button" accessibilityLabel={t('Match: {0}', m.title)}>
                  <Poster media={m} width={50} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {rating && <SeenSheet media={rating.media} close={() => setRating(null)} rate={v => s.markSeen(rating, v)} />}
      {s.celebrate && !rating && <MatchOverlay key={s.celebrate.id} media={s.celebrate} partner={partner} close={s.dismiss} />}
    </View>
  )
}

type CardHandle = { flyOut: (liked: boolean) => Promise<void> }

function Card({ card, depth, width, decide, ref }: { card: SwipeCard; depth: number; width: number; decide: (liked: boolean) => void; ref?: Ref<CardHandle> }) {
  const { media } = card
  const { width: screen } = useWindowDimensions()
  const [pan] = useState(() => new Animated.ValueXY())
  // The responder must survive re-renders (a poll can land mid-drag), so it reads the newest callback from here.
  const latest = useRef(decide)
  useEffect(() => { latest.current = decide }, [decide])
  // eslint-disable-next-line react-hooks/refs -- `latest` is only read inside gesture callbacks, never during render
  const [responder] = useState(() => {
    const settle = () => Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: false }).start()
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => pan.setValue({ x: g.dx, y: g.dy * 0.3 }),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > SWIPE_DISTANCE) latest.current(g.dx > 0)
        else settle()
      },
      onPanResponderTerminate: settle,
    })
  })

  useImperativeHandle(ref, () => ({
    flyOut: async liked => {
      const still = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false)
      await new Promise<void>(done => {
        Animated.timing(pan.x, { toValue: (liked ? 1 : -1) * screen * 1.4, duration: still ? 0 : 240, useNativeDriver: false }).start(() => done())
      })
    },
  }), [pan, screen])

  const rotate = pan.x.interpolate({ inputRange: [-screen, screen], outputRange: ['-16deg', '16deg'] })
  const like = pan.x.interpolate({ inputRange: [0, SWIPE_DISTANCE], outputRange: [0, 1], extrapolate: 'clamp' })
  const pass = pan.x.interpolate({ inputRange: [-SWIPE_DISTANCE, 0], outputRange: [1, 0], extrapolate: 'clamp' })
  const details = [typeLabel(media.type), media.year || '', ...media.genres.slice(0, 2).map(g => t(g))].filter(Boolean).join(' · ')

  return (
    <Animated.View {...(depth === 0 ? responder.panHandlers : {})}
      accessible={depth === 0} accessibilityLabel={`${media.title}. ${details}. ${serverText(card.reason)}`}
      accessibilityElementsHidden={depth > 0} importantForAccessibility={depth > 0 ? 'no-hide-descendants' : 'yes'}
      accessibilityActions={[{ name: 'like', label: t('Like') }, { name: 'pass', label: t('Pass') }]}
      onAccessibilityAction={e => decide(e.nativeEvent.actionName === 'like')}
      style={[StyleSheet.absoluteFill, { borderRadius: 14, overflow: 'hidden', backgroundColor: C.surface2 },
        depth ? { transform: [{ translateY: depth * 12 }, { scale: 1 - depth * 0.04 }] } : { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}>
      <Poster media={media} width={width} radius={14} />
      <LinearGradient colors={['#0b0b0b00', '#0b0b0be0', C.bg]} locations={[0, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, paddingTop: 80, gap: 6 }}>
        <Mono size={10} color={C.text}>{details}</Mono>
        <Display size={34} lines={3}>{media.title}</Display>
        <Body size={14} lines={2}>{serverText(card.reason)}</Body>
      </LinearGradient>
      <Stamp label={t('Like')} color={C.lime} opacity={like} side="left" />
      <Stamp label={t('Pass')} color={C.rec} opacity={pass} side="right" />
    </Animated.View>
  )
}

function Stamp({ label, color, opacity, side }: { label: string; color: string; opacity: Animated.AnimatedInterpolation<number>; side: 'left' | 'right' }) {
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 24, [side]: 18, opacity, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 4, borderRadius: 8, borderColor: color, backgroundColor: '#0b0b0bb3', transform: [{ rotate: side === 'left' ? '-12deg' : '12deg' }] }}>
      <Display size={34} color={color}>{label}</Display>
    </Animated.View>
  )
}

function RoundButton({ name, label, onPress, disabled, small, caption, color = C.text, background = C.surface2 }: { name: IconName; label: string; onPress: () => void; disabled?: boolean; small?: boolean; caption?: boolean; color?: string; background?: string }) {
  const size = small ? 48 : 66
  const button = (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: background, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 })}>
      <Icon name={name} size={small ? 20 : 28} color={color} />
    </Pressable>
  )
  // Small buttons sit level with the big circles, whose names are written below them.
  return caption
    ? <View style={{ width: 72, alignItems: 'center', gap: 6 }}>{button}<View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Body size={13} weight="bold" color={C.text} lines={1}>{label}</Body></View></View>
    : <View style={{ marginBottom: 24 }}>{button}</View>
}

function MatchOverlay({ media, partner, close }: { media: Media; partner: Partner; close: () => void }) {
  useEffect(() => {
    success()
    AccessibilityInfo.announceForAccessibility(`It’s a match: ${media.title}`)
  }, [media.title])
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, justifyContent: 'center', padding: 28, gap: 20 }]}>
      <View style={{ alignItems: 'center', gap: 20 }}>
        <Icon name="favorite-filled" size={40} color={C.rec} />
        <Display size={60} color={C.lime}>{t('It’s a match')}</Display>
        <Poster media={media} width={180} style={{ transform: [{ rotate: '-2deg' }] }} />
        <Body size={17} style={{ textAlign: 'center' }}>{partner.id.startsWith('g-') ? t('Everyone in {0} liked it.', partner.name) : t('You and {0} both liked it.', partner.name)}</Body>
      </View>
      <TicketButton label={t('Keep swiping')} size="lg" onPress={close} />
      <GhostButton label={t('See details')} onPress={() => { close(); openMedia(media) }} />
    </View>
  )
}
