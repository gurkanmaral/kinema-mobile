import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { AccessibilityInfo, Animated, PanResponder, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Redirect, useLocalSearchParams } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon, type IconName } from '@/components/Icon'
import { BackBar, Poster, openMedia } from '@/components/blocks'
import { Body, Display, Empty, ErrorNote, GhostButton, Mono, TicketButton, success, thud } from '@/components/ui'
import { mediumLabel, typeLabel } from '@/lib/media'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Media, Medium, Member, SwipeCard } from '@/lib/types'
import { useSwipeSession } from '@/lib/useSwipeSession'

const SWIPE_DISTANCE = 110

export default function Swipe() {
  const { partner: partnerId, type } = useLocalSearchParams<{ partner: string; type: string }>()
  const { profile, members } = useStore()
  const partner = members.find(m => m.id === partnerId)
  if (!profile || !partner || !(type === 'movie' || type === 'series' || type === 'book')) return <Redirect href="/together" />
  return <Session key={`${partner.id}:${type}`} partner={partner} medium={type} />
}

function Session({ partner, medium }: { partner: Member; medium: Medium }) {
  const insets = useSafeAreaInsets()
  const { refresh } = useStore()
  // The details sheet reads from the local catalog, so pick up titles added since the app opened.
  useEffect(() => { refresh() }, [refresh])
  const s = useSwipeSession(partner.id, medium)
  const top = useRef<CardHandle>(null)
  const moving = useRef(false)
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
      <View accessibilityElementsHidden={!!s.celebrate} importantForAccessibility={s.celebrate ? 'no-hide-descendants' : 'auto'} style={{ flex: 1, gap: 14 }}>
        <BackBar title={`${label.toUpperCase()} WITH ${partner.name.toUpperCase()}`} />
        <Mono size={10} style={{ textAlign: 'center' }}>
          {s.partnerSwipes ? `${partner.name.toUpperCase()} HAS SWIPED ${s.partnerSwipes}` : `${partner.name.toUpperCase()} HASN’T STARTED YET`}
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
              <Display size={36}>That’s every card.</Display>
              <Body color={C.muted} style={{ textAlign: 'center' }}>If {partner.name} likes something you liked, it’ll show up in your matches.</Body>
              <GhostButton small label={`Check for new ${label}`} onPress={s.retry} />
            </View>
          ) : s.error && s.loaded ? (
            <GhostButton small label="Try again" icon="rewatch" onPress={s.retry} />
          ) : (
            <Empty>Dealing cards…</Empty>
          )}
        </View>

        {!!s.error && <View style={{ marginHorizontal: 20 }}><ErrorNote>{s.error}</ErrorNote></View>}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          <RoundButton name="close" label="Pass" color={C.rec} disabled={!card} onPress={() => decide(false)} />
          <RoundButton small name="rewatch" label="Undo last swipe" disabled={!s.canUndo} onPress={s.undo} />
          <RoundButton small name="more" label="See details" disabled={!card} onPress={() => { if (card) openMedia(card.media) }} />
          <RoundButton name="favorite-filled" label="Like" color={C.bg} background={C.lime} disabled={!card} onPress={() => decide(true)} />
        </View>

        {s.matches.length > 0 && (
          <View style={{ gap: 8 }}>
            <Mono color={C.lime} style={{ paddingHorizontal: 20 }}>{`YOUR MATCHES (${s.matches.length})`}</Mono>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
              {s.matches.map(m => (
                <Pressable key={m.id} onPress={() => openMedia(m)} accessibilityRole="button" accessibilityLabel={`Match: ${m.title}`}>
                  <Poster media={m} width={50} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {s.celebrate && <MatchOverlay key={s.celebrate.id} media={s.celebrate} partner={partner} close={s.dismiss} />}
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
  const details = [typeLabel(media.type), media.year || '', ...media.genres.slice(0, 2)].filter(Boolean).join(' · ')

  return (
    <Animated.View {...(depth === 0 ? responder.panHandlers : {})}
      accessible={depth === 0} accessibilityLabel={`${media.title}. ${details}. ${card.reason}`}
      accessibilityElementsHidden={depth > 0} importantForAccessibility={depth > 0 ? 'no-hide-descendants' : 'yes'}
      accessibilityActions={[{ name: 'like', label: 'Like' }, { name: 'pass', label: 'Pass' }]}
      onAccessibilityAction={e => decide(e.nativeEvent.actionName === 'like')}
      style={[StyleSheet.absoluteFill, { borderRadius: 14, overflow: 'hidden', backgroundColor: C.surface2 },
        depth ? { transform: [{ translateY: depth * 12 }, { scale: 1 - depth * 0.04 }] } : { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }]}>
      <Poster media={media} width={width} radius={14} />
      <LinearGradient colors={['#0b0b0b00', '#0b0b0be0', C.bg]} locations={[0, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, paddingTop: 80, gap: 6 }}>
        <Mono size={10} color={C.text}>{details}</Mono>
        <Display size={34} lines={3}>{media.title}</Display>
        <Body size={14} lines={2}>{card.reason}</Body>
      </LinearGradient>
      <Stamp label="Like" color={C.lime} opacity={like} side="left" />
      <Stamp label="Pass" color={C.rec} opacity={pass} side="right" />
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

function RoundButton({ name, label, onPress, disabled, small, color = C.text, background = C.surface2 }: { name: IconName; label: string; onPress: () => void; disabled?: boolean; small?: boolean; color?: string; background?: string }) {
  const size = small ? 48 : 66
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: background, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 })}>
      <Icon name={name} size={small ? 20 : 28} color={color} />
    </Pressable>
  )
}

function MatchOverlay({ media, partner, close }: { media: Media; partner: Member; close: () => void }) {
  useEffect(() => {
    success()
    AccessibilityInfo.announceForAccessibility(`It’s a match: ${media.title}`)
  }, [media.title])
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, justifyContent: 'center', padding: 28, gap: 20 }]}>
      <View style={{ alignItems: 'center', gap: 20 }}>
        <Icon name="favorite-filled" size={40} color={C.rec} />
        <Display size={60} color={C.lime}>It’s a match</Display>
        <Poster media={media} width={180} style={{ transform: [{ rotate: '-2deg' }] }} />
        <Body size={17} style={{ textAlign: 'center' }}>You and {partner.name} both want to {media.type === 'book' ? 'read' : 'watch'} {media.title}.</Body>
      </View>
      <TicketButton label="Keep swiping" size="lg" onPress={close} />
      <GhostButton label="See details" onPress={() => { close(); openMedia(media) }} />
    </View>
  )
}
