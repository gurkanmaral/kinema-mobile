import { useState, type ReactNode } from 'react'
import { Animated, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from './Icon'
import { Avatar, Body, Corners, Dashed, Display, ErrorNote, Field, Mono, Press, Rec, Stars, Tag, Ticket, TicketButton, success, tap } from './ui'
import { request } from '@/lib/api'
import { serverText, t } from '@/lib/i18n'
import { poster, shortDate, typeIcon, typeLabel } from '@/lib/media'
import { useStore } from '@/lib/store'
import { C, F, avatarColor } from '@/lib/theme'
import type { Entry, FeedItem, Media, Member, Profile } from '@/lib/types'

/** Opens details. Pass `remember` for titles that may not be in the local catalog yet, such as search results. */
export const openMedia = (m: Media, remember?: (m: Media) => void) => { remember?.(m); openDetails(m) }
const openDetails = (m: Media) => { tap(); router.push({ pathname: '/media/[id]', params: { id: m.id } }) }

/** Scrollable screen with safe-area top padding, room for the tab bar, and pull-to-refresh. */
export function Screen({ children, tabs = true, refresh, contentStyle }: { children: ReactNode; tabs?: boolean; refresh?: boolean; contentStyle?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets()
  const { refresh: reload } = useStore()
  const [refreshing, setRefreshing] = useState(false)
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={[{ paddingTop: insets.top + 8, paddingBottom: (tabs ? 110 : 40) + insets.bottom, gap: 40 }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refresh ? <RefreshControl tintColor={C.lime} refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await reload(); setRefreshing(false) }} /> : undefined}
    >
      {children}
    </ScrollView>
    <StatusFade />
    </View>
  )
}

/** Fades content out under the status bar so scrolled text never collides with the clock. */
export function StatusFade() {
  const insets = useSafeAreaInsets()
  return <LinearGradient pointerEvents="none" colors={[C.bg, C.bg + 'cc', C.bg + '00']} locations={[0, 0.55, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 18 }} />
}

/** Top bar for pushed (non-tab) screens. */
export function BackBar({ title }: { title?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
      <Pressable onPress={() => { tap(); router.back() }} accessibilityRole="button" accessibilityLabel={t('Back')} hitSlop={8}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: pressed ? C.surface2 : C.surface, alignItems: 'center', justifyContent: 'center' })}>
        <Icon name="back" size={20} />
      </Pressable>
      {title && <Mono color={C.muted}>{title}</Mono>}
    </View>
  )
}

export function PageTitle({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <View style={{ marginHorizontal: 20, padding: 24, gap: 10 }}>
      <Corners />
      <Mono color={C.lime}>{eyebrow}</Mono>
      <Display size={54}>{title}</Display>
      {sub && <Body color={C.muted} size={16}>{sub}</Body>}
      {children}
    </View>
  )
}

// ---------- posters ----------

export function Poster({ media, width, radius = 5, style }: { media: Media; width: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width, aspectRatio: 2 / 3, borderRadius: radius, overflow: 'hidden', backgroundColor: C.surface2 }, style]}>
      <Image source={poster(media)} style={{ flex: 1 }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
    </View>
  )
}

/** Horizontal film strip with sprocket holes — the web's FilmStrip, made swipeable. */
export function FilmStrip({ items }: { items: Media[] }) {
  const { remember } = useStore()
  if (!items.length) return null
  const holes = (
    <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 10, overflow: 'hidden' }}>
      {Array.from({ length: 40 }, (_, i) => <View key={i} style={{ width: 14, height: 9, borderRadius: 2, backgroundColor: C.bg }} />)}
    </View>
  )
  return (
    <View style={{ backgroundColor: '#1A1A1A', paddingVertical: 10 }}>
      {holes}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={146} decelerationRate="fast" contentContainerStyle={{ gap: 16, paddingHorizontal: 20, paddingVertical: 16 }}>
        {items.map((m, i) => (
          <Press key={m.id} onPress={() => openMedia(m, remember)} accessibilityRole="button" accessibilityLabel={m.title} style={{ width: 130, gap: 7 }}>
            <Poster media={m} width={130} />
            <Mono color={C.amber} size={10}>{14 + Math.floor(i / 2)}{i % 2 ? 'A' : ''} ▸</Mono>
            <Body color={C.text} weight="bold" size={14} lines={2} style={{ lineHeight: 18 }}>{m.title}</Body>
          </Press>
        ))}
      </ScrollView>
      {holes}
    </View>
  )
}

export function PosterGrid({ items }: { items: Media[] }) {
  const { remember } = useStore()
  const { width } = useWindowDimensions()
  const cols = width > 600 ? 4 : 2
  const w = (width - 40 - 16 * (cols - 1)) / cols
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, rowGap: 26, paddingHorizontal: 20 }}>
      {items.map(m => (
        <Press key={m.id} onPress={() => openMedia(m, remember)} accessibilityRole="button" accessibilityLabel={`${m.title}, ${typeLabel(m.type)}, ${m.year}`} style={{ width: w, gap: 7 }}>
          <View>
            <Poster media={m} width={w} />
            <View style={{ position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 4, backgroundColor: C.bg }}>
              <Icon name={typeIcon(m.type)} size={12} color={C.lime} />
              <Mono color={C.lime} size={9.5}>{typeLabel(m.type)}</Mono>
            </View>
          </View>
          <Body color={C.text} weight="bold" size={15} lines={2} style={{ lineHeight: 19 }}>{m.title}</Body>
          <Body color={C.muted} size={12.5} lines={1} style={{ marginTop: -4 }}>{m.year} · {m.genres.map(g => t(g)).join(', ')}</Body>
        </Press>
      ))}
    </View>
  )
}

// ---------- feed ----------

const STUB_COLORS = [C.lime, C.rec, C.amber]

/** A review; one marked as a spoiler stays covered until you ask for it. */
export function Comment({ entry, lines }: { entry: Entry; lines?: number }) {
  const [shown, setShown] = useState(false)
  if (!entry.comment) return null
  if (entry.spoiler && !shown) return (
    <Pressable onPress={() => { tap(); setShown(true) }} accessibilityRole="button" style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.lineStrong }}>
      <Body color={C.muted} size={13}>{t('Contains spoilers. Show review')}</Body>
    </Pressable>
  )
  return <Body size={14} lines={shown ? undefined : lines}>{entry.comment}</Body>
}

export function FeedTicket({ item, index }: { item: FeedItem; index: number }) {
  const { remember } = useStore()
  const accent = STUB_COLORS[index % 3]
  const { entry, media, user } = item
  return (
    <Ticket style={{ marginHorizontal: 20, flexDirection: 'row', minHeight: 170 }}>
      <View style={{ flex: 1, paddingVertical: 18, paddingLeft: 24, paddingRight: 14, gap: 12 }}>
        <Pressable onPress={() => { tap(); router.push({ pathname: '/member/[id]', params: { id: user.id } }) }} accessibilityRole="button" accessibilityLabel={user.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={user.name} size={32} />
          <View style={{ flex: 1 }}>
            <Body color={C.text} weight="bold" size={14} style={{ lineHeight: 17 }}>{user.name}</Body>
            <Body color={C.muted} size={12} style={{ lineHeight: 15 }}>@{user.id}</Body>
          </View>
          <Mono bold={false} size={10}>{shortDate(entry.watchedOn)}</Mono>
        </Pressable>
        <Press onPress={() => openMedia(media, remember)} accessibilityRole="button" accessibilityLabel={media.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Poster media={media} width={38} radius={3} />
          <View style={{ flex: 1 }}>
            <Display size={24} lines={2}>{media.title}</Display>
            <Mono bold={false} size={10} style={{ marginTop: 3 }}>{typeLabel(media.type)} · {media.year}</Mono>
          </View>
        </Press>
        <Comment entry={entry} lines={3} />
      </View>
      <Dashed vertical />
      <View style={{ width: 78, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
        <Mono bold={false} size={9}>{t('RATED')}</Mono>
        <Display size={38} color={accent}>{entry.stars}</Display>
        <Mono bold={false} size={9}>/ 5</Mono>
        {entry.liked && <View style={{ marginTop: 6 }}><Icon name="favorite-filled" size={18} color={C.rec} /></View>}
      </View>
    </Ticket>
  )
}

/** "Now showing" departure board — compact rows sized for a phone. */
export function Showtimes({ items, onAll }: { items: FeedItem[]; onAll: () => void }) {
  if (!items.length) return null
  return (
    <View style={{ marginHorizontal: 20, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Mono color={C.rec}>{t('● NOW SHOWING')}</Mono>
        <Pressable onPress={() => { tap(); onAll() }} hitSlop={10} accessibilityRole="button"><Mono color={C.lime}>{t('ALL ACTIVITY ▸')}</Mono></Pressable>
      </View>
      <View style={{ backgroundColor: C.board, borderRadius: 10, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
        {items.map((x, i) => (
          <Pressable key={`${x.user.id}-${x.media.id}-${i}`} onPress={() => openMedia(x.media)} accessibilityRole="button"
            accessibilityLabel={t('{0} logged {1}, {2} stars', x.user.name, x.media.title, x.entry.stars)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: '#ffffff10', backgroundColor: pressed ? '#ffffff08' : 'transparent' })}>
            <View style={{ backgroundColor: '#1f1f1f', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 5 }}>
              <Mono color={C.amber} size={11}>{shortDate(x.entry.watchedOn)}</Mono>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.monoBold, fontSize: 13, color: C.text, letterSpacing: 0.6 }}>{x.media.title.toUpperCase()}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: avatarColor(x.user.name) }} />
                <Body color={C.muted} size={12} style={{ lineHeight: 15 }}>{x.user.name} · {x.entry.liked ? t('loved it') : t('logged')}</Body>
              </View>
            </View>
            <Stars value={x.entry.stars} size={11} />
          </Pressable>
        ))}
      </View>
    </View>
  )
}

// ---------- together ----------

export function PartnerCard({ member, on, following, onPress, width }: { member: Member; on: boolean; following: boolean; onPress: () => void; width: number }) {
  return (
    <Pressable onPress={() => { tap(); onPress() }} accessibilityRole="radio" accessibilityState={{ checked: on }}
      accessibilityLabel={t('{0}, {1} logged{2}', member.name, member.entries, following ? `, ${t('Following')}` : '')}
      style={({ pressed }) => ({
        width, padding: 16, gap: 12, borderRadius: 14, borderWidth: on ? 2 : 1.5,
        borderColor: on ? C.lime : C.line, backgroundColor: on ? '#1c2110' : pressed ? C.surface2 : C.surface,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Avatar name={member.name} size={48} square />
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: on ? C.lime : C.lineStrong, backgroundColor: on ? C.lime : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {on && <Icon name="check" size={14} stroke={2.5} color={C.bg} />}
        </View>
      </View>
      <View>
        <Display size={24} lines={1}>{member.name}</Display>
        <Mono bold={false} size={11} style={{ marginTop: 2 }}>@{member.id}</Mono>
      </View>
      <Body size={13} lines={2} style={{ lineHeight: 18, minHeight: 36 }}>{serverText(member.bio)}</Body>
      <Dashed />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <Mono size={10}><Text style={{ color: C.text }}>{member.entries}</Text>{' '}{t('LOGGED')}</Mono>
        {following ? <Tag label={t('FOLLOWING')} /> : member.entries === 0 ? <Tag label={t('NEW')} muted /> : null}
      </View>
    </Pressable>
  )
}

// ---------- auth ----------

export function AuthForm({ compact, onDone }: { compact?: boolean; onDone?: (p: Profile) => void }) {
  const { signIn, notify } = useStore()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState('')
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  async function submit() {
    if (!email.trim() || password.length < 8 || (mode === 'register' && !name.trim())) {
      setError(mode === 'register' ? t('Add a name, an email and a password of at least 8 characters.') : t('Enter your email and password (8+ characters).'))
      return
    }
    setBusy(true); setError('')
    try { const p = await signIn(mode, { name, email, password }); success(); onDone?.(p) }
    catch (e) { setError((e as Error).message); setBusy(false) }
  }
  async function forgot() {
    if (!email.trim()) return setError(t('Enter your email first.'))
    setError('')
    try { await request('/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) }); notify(t('If that email has an account, a link is on its way.')) }
    catch (e) { setError((e as Error).message) }
  }
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 8 }}>
        <Mono color={C.lime}>{mode === 'login' ? t('WELCOME BACK') : t('JOIN INLANDEMP')}</Mono>
        <Display size={compact ? 38 : 52}>{mode === 'login' ? (compact ? t('Sign in') : t('Continue your diary.')) : (compact ? t('Create account') : t('Start your story.'))}</Display>
      </View>
      {mode === 'register' && <Field label={t('DISPLAY NAME')} value={name} onChangeText={setName} autoComplete="name" textContentType="name" returnKeyType="next" />}
      <Field label={t('EMAIL')} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" returnKeyType="next" />
      <Field label={t('PASSWORD')} value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'login' ? 'current-password' : 'new-password'} textContentType={mode === 'login' ? 'password' : 'newPassword'} returnKeyType="go" onSubmitEditing={submit} />
      {!!error && <ErrorNote>{error}</ErrorNote>}
      <TicketButton label={busy ? t('Please wait…') : mode === 'login' ? t('Sign in') : t('Create account')} icon="ticket" size="lg" busy={busy} onPress={submit} />
      {mode === 'login' && (
        <Pressable onPress={forgot} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'center' }}><Body color={C.lime} weight="bold" size={14}>{t('Forgot your password?')}</Body></Pressable>
      )}
      {__DEV__ && mode === 'login' && (
        <Pressable onPress={() => { tap(); setEmail('maya@kinema.local'); setPassword('demo1234') }} accessibilityRole="button"
          style={{ height: 48, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
          <Body color={C.muted} weight="bold" size={14}>{t('Fill demo credentials')}</Body>
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
        <Body color={C.muted} size={14}>{mode === 'login' ? t('New here?') : t('Already a member?')}</Body>
        <Pressable onPress={() => { tap(); setMode(mode === 'login' ? 'register' : 'login'); setError('') }} hitSlop={10} accessibilityRole="button">
          <Body color={C.lime} weight="bold" size={14}>{mode === 'login' ? t('Create account') : t('Sign in')}</Body>
        </Pressable>
      </View>
    </View>
  )
}

const gates = (): Record<string, { eyebrow: string; title: string; body: string; perks: string[] }> => ({
  together: {
    eyebrow: t('MEMBERS ONLY · TOGETHER'),
    title: t('Find what you both want to watch.'),
    body: t('Choose films, series or books, then you and a friend both swipe. When you both like the same title, it’s a match.'),
    perks: [t('Cards picked from both taste profiles'), t('Nothing either of you has already logged'), t('Likes stay private until you match')],
  },
  me: {
    eyebrow: t('MEMBERS ONLY · YOUR DIARY'),
    title: t('Your diary lives here.'),
    body: t('Sign in to see your ratings, favorites and watchlist.'),
    perks: [t('Log films, series and books'), t('Pick a favorite nine'), t('Follow people whose taste you trust')],
  },
})

/** What guests see on member-only tabs: the pitch, then the sign-in form right there. */
export function LoginGate({ kind }: { kind: 'together' | 'me' }) {
  const g = gates()[kind]
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Screen>
        <View style={{ marginHorizontal: 20, padding: 24, gap: 14 }}>
          <Corners />
          <Rec label={g.eyebrow} />
          <Display size={50}>{g.title}</Display>
          <Body color={C.muted} size={16}>{g.body}</Body>
          <View style={{ gap: 10, marginTop: 4 }}>
            {g.perks.map(p => (
              <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Icon name="check" size={18} stroke={2.25} color={C.lime} />
                <Body color={C.text} weight="bold" size={15}>{p}</Body>
              </View>
            ))}
          </View>
        </View>
        <View style={{ marginHorizontal: 20, padding: 22, borderRadius: 14, backgroundColor: C.surface, borderTopWidth: 4, borderTopColor: C.lime }}>
          <AuthForm compact />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  )
}

export function Toast() {
  const { toast } = useStore()
  const insets = useSafeAreaInsets()
  if (!toast) return null
  return (
    <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 100, alignItems: 'center' }}>
      <Ticket color={C.lime} notch={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 26, height: 48 }}>
        <Icon name="check" size={18} stroke={2.25} color={C.bg} />
        <Body color={C.bg} weight="bold" size={15}>{toast}</Body>
      </Ticket>
    </Animated.View>
  )
}
