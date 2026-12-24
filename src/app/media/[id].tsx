import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/Icon'
import { Avatar, Body, Display, ErrorNote, GhostButton, IconButton, Mono, Stars, TicketButton, success, tap } from '@/components/ui'
import { Comment, Poster } from '@/components/blocks'
import { ProgressEditor, WhereToWatch, YourEntries } from '@/components/extras'
import { request } from '@/lib/api'
import { typeIcon, typeLabel } from '@/lib/media'
import { t, up } from '@/lib/i18n'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Media, Profile, Review } from '@/lib/types'

/** Title details as a bottom sheet — swipe down to dismiss, drag up for reviews. */
export default function MediaDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { media: find, profile, setProfile, notify, remember } = useStore()
  const media = find(id)
  const [reviews, setReviews] = useState<Review[]>([])
  const [error, setError] = useState('')
  useEffect(() => { request<Review[]>(`/reviews/${id}`).then(setReviews).catch(() => {}) }, [id, profile?.library.length])

  // Titles from search arrive without a synopsis.
  const known = !!media
  const missing = !media || (/^(tmdb-|ol-|gb-)/.test(id) && media.overview === undefined)
  useEffect(() => { if (missing) request<Media>(`/media/${id}`).then(m => remember({ ...m, overview: m.overview ?? '' })).catch(e => { if (!known) setError((e as Error).message) }) }, [missing, known, id, remember])

  if (!media) return <View style={{ flex: 1, backgroundColor: C.surface, padding: 22, paddingTop: 40 }}>{error ? <ErrorNote>{error}</ErrorNote> : <Body color={C.muted}>{t('Loading…')}</Body>}</View>
  const mine = profile?.library.filter(x => x.media.id === media.id) ?? []
  const inWatch = !!profile?.watchlist.includes(media.id), fav = !!profile?.favorites.includes(media.id)

  const toggle = async (kind: 'watchlist' | 'favorites') => {
    if (!profile) return router.push('/login')
    tap(); setError('')
    try {
      const has = kind === 'watchlist' ? inWatch : fav
      setProfile(await request<Profile>(`/users/${profile.id}/${kind}/${media.id}`, { method: has && kind === 'watchlist' ? 'DELETE' : 'POST' }))
      success()
      notify(kind === 'watchlist' ? (has ? t('Removed from watchlist') : t('Added to watchlist')) : has ? t('Removed from favorites') : t('Added to favorites'))
    } catch (e) { setError((e as Error).message) }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.surface }} contentContainerStyle={{ padding: 22, paddingTop: 30, paddingBottom: 60, gap: 26 }}>
      <View style={{ flexDirection: 'row', gap: 18 }}>
        <Poster media={media} width={120} radius={6} style={{ transform: [{ rotate: '-2deg' }], shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 20, shadowOffset: { width: 0, height: 14 } }} />
        <View style={{ flex: 1, gap: 8, justifyContent: 'flex-end' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={typeIcon(media.type)} size={14} color={C.lime} />
            <Mono color={C.lime}>{typeLabel(media.type)} · {media.year}</Mono>
          </View>
          <Display size={40}>{media.title}</Display>
          <Mono size={10}>{up(media.genres.map(g => t(g)).join(' · '))}</Mono>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <TicketButton style={{ flex: 1 }} icon={profile ? 'diary' : 'sign-in'}
          label={!profile ? t('Sign in to log') : mine.length ? (media.type === 'book' ? t('Log a reread') : t('Log a rewatch')) : t('Log this story')}
          onPress={() => (profile ? router.replace({ pathname: '/log/[id]', params: { id: media.id } }) : router.push('/login'))} />
        <IconButton name={inWatch ? 'check' : 'watchlist-add'} label={inWatch ? t('Remove from watchlist') : t('Add to watchlist')} onPress={() => toggle('watchlist')} size={48} color={inWatch ? C.lime : undefined} />
        <IconButton name={fav ? 'favorite-filled' : 'favorite'} label={fav ? t('Remove from favorites') : t('Add to favorites')} active={fav} onPress={() => toggle('favorites')} size={48} />
      </View>
      {!!error && <ErrorNote>{error}</ErrorNote>}

      {!!media.overview && <Body>{media.overview}</Body>}
      {mine.length > 0 && <YourEntries entries={mine} edit={e => router.replace({ pathname: '/log/[id]', params: { id: media.id, entry: String(e.id) } })} />}
      {profile && media.type !== 'movie' && <ProgressEditor key={media.id} media={media} profile={profile} />}
      <WhereToWatch media={media} />

      <View style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, paddingTop: 18, borderTopWidth: 1, borderTopColor: C.line }}>
          <Display size={28}>{t('Community reviews')}</Display>
          <Mono color={C.lime}>{reviews.length}</Mono>
        </View>
        {reviews.map(r => (
          <View key={r.entry.id} style={{ gap: 8, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={r.user.name} size={32} />
              <View style={{ flex: 1 }}>
                <Body color={C.text} weight="bold" size={14} style={{ lineHeight: 17 }}>{r.user.name}</Body>
                <Body color={C.muted} size={12} style={{ lineHeight: 15 }}>@{r.user.id}</Body>
              </View>
              <Stars value={r.entry.stars} size={13} />
            </View>
            <Comment entry={r.entry} />
          </View>
        ))}
        {!reviews.length && <Body color={C.muted}>{t('Be the first to review this story.')}</Body>}
      </View>
      <GhostButton label={t('Close')} onPress={() => router.back()} />
    </ScrollView>
  )
}
