import { Pressable, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Body, Corners, Dashed, Display, GhostButton, Mono, OutlineDisplay, Rec, SectionHead, Stars, Ticket, TicketButton } from '@/components/ui'
import { FeedTicket, FilmStrip, Screen, Showtimes, openMedia } from '@/components/blocks'
import { TopBar } from '@/components/TopBar'
import { poster, shelf, shortDate, ticketNo, typeLabel } from '@/lib/media'
import { locale, t } from '@/lib/i18n'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Media } from '@/lib/types'

export default function Home() {
  const { profile, catalog, feed: all, popular, members } = useStore()
  // "Your circle" is you and the people you follow; until they have logged something, everyone.
  const circle = profile?.following.length ? all.filter(x => x.user.id === profile.id || profile.following.includes(x.user.id)) : []
  const feed = circle.length ? circle : all
  const { width } = useWindowDimensions()
  const watch = profile ? shelf(profile, profile.watchlist) : []
  // Something from the watchlist, or a popular film they haven't logged or already named a favorite.
  const had = new Set(profile ? [...profile.favorites, ...profile.library.map(x => x.entry.mediaId)] : [])
  const pick = watch[0] || [...popular, ...catalog].find(m => !had.has(m.id)) || catalog[0]
  const recent = (profile?.library || []).slice(0, 3)
  const today = new Date().toLocaleDateString(locale(), { weekday: 'short', day: '2-digit', month: 'short' }).toLocaleUpperCase(locale())
  const heroSize = Math.min(86, width * 0.21)
  const startLog = () => router.push(profile ? '/quick-log' : '/login')

  return (
    <Screen refresh>
      <TopBar />

      {/* viewfinder hero */}
      <View style={{ marginHorizontal: 20, paddingHorizontal: 22, paddingVertical: 26 }}>
        <Corners />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
          <Rec label={t('REC')} />
          <Mono>{t('YOUR STORY DIARY')}</Mono>
          <Mono>{today}</Mono>
        </View>
        <Display size={heroSize}>{t('Watch it.')}</Display>
        <OutlineDisplay size={heroSize}>{t('Feel it.')}</OutlineDisplay>
        <Display size={heroSize} color={C.lime}>{t('Log it.')}</Display>
        <Body color={C.muted} size={16} style={{ marginTop: 18 }}>{t('One home for every film, series and book that shaped you, and the people whose taste you trust.')}</Body>
        <View style={{ gap: 12, marginTop: 22 }}>
          {profile
            ? <TicketButton label={t('Log a story')} icon="ticket" size="lg" onPress={startLog} />
            : <TicketButton label={t('Start your diary')} icon="sign-in" size="lg" onPress={startLog} />}
          <GhostButton label={t('Find together')} icon="match" onPress={() => router.navigate('/together')} />
        </View>
        <Mono style={{ marginTop: 20 }} size={10.5}>
          {profile
            ? t('{0} LOGGED · {1} FOLLOWING · {2} FAVORITES', profile.library.length, profile.following.length, profile.favorites.length)
            : t('{0} STORIES · {1} MEMBERS · FREE TO JOIN', catalog.length, members.length)}
        </Mono>
      </View>

      {/* fanned ticket stubs: your last three logs */}
      <View style={{ height: recent.length > 1 ? 350 : 190, marginHorizontal: 20 }}>
        {profile && recent.length ? [...recent].reverse().map((x, i, arr) => {
          const depth = arr.length - 1 - i // 0 = newest, on top
          const look = [
            { bg: C.lime, fg: C.bg, star: C.bg, rot: '-3deg', top: arr.length > 1 ? 190 : 10, left: 0 },
            { bg: C.rec, fg: C.bg, star: C.bg, rot: '4deg', top: 98, left: 22 },
            { bg: C.surface2, fg: C.text, star: C.amber, rot: '-7deg', top: 8, left: 6 },
          ][depth]
          return (
            <Ticket key={x.entry.id} color={look.bg} onPress={() => openMedia(x.media)} accessibilityLabel={t('{0}, {1} stars', x.media.title, x.entry.stars)}
              style={{ position: 'absolute', top: look.top, left: look.left, right: 14, height: 140, flexDirection: 'row', transform: [{ rotate: look.rot }] }}>
              <View style={{ flex: 1, paddingVertical: 18, paddingLeft: 24, paddingRight: 10, gap: 6 }}>
                <Mono color={look.fg} size={10}>{t('ADMIT ONE ·')}{' '}{shortDate(x.entry.watchedOn)}{depth === 0 ? t(' · LAST LOG') : ''}</Mono>
                <Display size={32} color={look.fg} lines={1}>{x.media.title}</Display>
                <Stars value={x.entry.stars} size={14} color={look.star} />
              </View>
              <Dashed vertical color={look.fg + '55'} />
              <View style={{ width: 58, alignItems: 'center', justifyContent: 'center' }}>
                <Mono color={look.fg} size={11} style={{ transform: [{ rotate: '-90deg' }], width: 80, textAlign: 'center' }}>{ticketNo(profile.library.length - depth)}</Mono>
              </View>
            </Ticket>
          )
        }) : (
          <Ticket color={C.lime} onPress={startLog} accessibilityLabel={profile ? t('Log your first story') : t('Sign in to start your diary')}
            style={{ position: 'absolute', top: 10, left: 0, right: 14, height: 150, flexDirection: 'row', transform: [{ rotate: '-3deg' }] }}>
            <View style={{ flex: 1, paddingVertical: 20, paddingLeft: 24, gap: 6 }}>
              <Mono color={C.bg} size={10}>{t('ADMIT ONE')}</Mono>
              <Display size={34} color={C.bg}>{profile ? t('First ticket') : t('Start here')}</Display>
              <Body color={C.bg} size={14}>{profile ? t('Log a story to start your diary') : t('Sign in to start your diary')}</Body>
            </View>
            <Dashed vertical color="#0b0b0b55" />
            <View style={{ width: 58, alignItems: 'center', justifyContent: 'center' }}>
              <Mono color={C.bg} size={11} style={{ transform: [{ rotate: '-90deg' }], width: 80, textAlign: 'center' }}>{t('Nº 001')}</Mono>
            </View>
          </Ticket>
        )}
      </View>

      {/* "Your circle" only means something once you're signed in. */}
      {profile && <Showtimes items={feed.slice(0, 5)} onAll={() => router.push('/activity')} />}

      {pick && <TonightsPick media={pick} fromWatchlist={!!watch.length} onLog={() => router.push(profile ? { pathname: '/log/[id]', params: { id: pick.id } } : '/login')} />}

      <View style={{ gap: 18 }}>
        <SectionHead title={t('Popular\nthis week')} action={<GhostButton small label={t('Browse')} icon="back" iconRight onPress={() => router.navigate('/browse')} />} />
        <FilmStrip items={popular} />
      </View>

      {watch.length > 0 && (
        <View style={{ gap: 18 }}>
          <SectionHead title={t('Your\nwatchlist')} />
          <FilmStrip items={watch.slice(0, 8)} />
        </View>
      )}

      <View style={{ gap: 18 }}>
        <SectionHead title={circle.length ? t('From your\ncircle') : t('From the\ncommunity')} action={<GhostButton small label={t('All')} onPress={() => router.push('/activity')} />} />
        {feed.slice(0, 3).map((x, i) => <FeedTicket key={`${x.user.id}-${x.media.id}-${i}`} item={x} index={i} />)}
      </View>

      <View style={{ alignItems: 'center', gap: 8, paddingTop: 32, marginHorizontal: 20, borderTopWidth: 1, borderTopColor: C.line }}>
        <Mono size={11} style={{ letterSpacing: 3 }}>{t('DIRECTED BY')}</Mono>
        <Display size={40}>{profile ? profile.name : t('You')}</Display>
      </View>
    </Screen>
  )
}

/** The letterboxed "Tonight's pick" frame, recomposed for a portrait screen. */
function TonightsPick({ media, fromWatchlist, onLog }: { media: Media; fromWatchlist: boolean; onLog: () => void }) {
  return (
    <View style={{ marginHorizontal: 20 }}>
      <Pressable onPress={() => openMedia(media)} accessibilityRole="button" accessibilityLabel={t('Tonight\'s pick: {0}', media.title)}
        style={{ height: 300, borderRadius: 6, overflow: 'hidden', backgroundColor: media.color }}>
        <LinearGradient colors={[media.color, '#0b0b0b']} start={{ x: 0.8, y: 0.2 }} end={{ x: 0.1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <Image source={poster(media)} contentFit="cover" style={{ position: 'absolute', right: 18, top: 52, width: 120, height: 180, borderRadius: 3, transform: [{ rotate: '3deg' }], opacity: 0.92 }} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 36, backgroundColor: C.bg }} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 36, backgroundColor: C.bg }} />
        <Mono bold={false} color="#ffffffb3" size={10} style={{ position: 'absolute', right: 14, top: 42 }}>00:42:17:08</Mono>
        <View style={{ position: 'absolute', left: 18, top: 52, right: 150, gap: 8 }}>
          <Mono color={C.lime} size={10}>{fromWatchlist ? t('TONIGHT’S PICK\nFROM YOUR WATCHLIST') : t('TONIGHT’S PICK')}</Mono>
          <Display size={44} lines={3}>{media.title}</Display>
          <Mono size={10} color={C.soft}>{typeLabel(media.type)} · {media.year}</Mono>
        </View>
        <Body color={C.amber} weight="medium" size={14} style={{ position: 'absolute', left: 16, right: 16, bottom: 46, textAlign: 'center', textShadowColor: '#000', textShadowRadius: 6 }}>{t('Saved for the right moment. Tonight might be it.')}
        </Body>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Mono style={{ flex: 1 }} size={10}>{t('READY WHEN YOU ARE')}</Mono>
        <GhostButton small label={t('Details')} icon="watched" onPress={() => openMedia(media)} />
        <TicketButton size="sm" label={t('Log it')} icon="diary" onPress={onLog} />
      </View>
    </View>
  )
}

