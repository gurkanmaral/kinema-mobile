import { useState } from 'react'
import { Alert, View } from 'react-native'
import { router } from 'expo-router'
import { Avatar, Body, Corners, Display, Field, GhostButton, IconButton, Mono, SectionHead, TicketButton, Empty } from '@/components/ui'
import { FeedTicket, FilmStrip, LoginGate, PosterGrid, Screen } from '@/components/blocks'
import { request } from '@/lib/api'
import { CurrentlyRail } from '@/components/extras'
import { serverText, t } from '@/lib/i18n'
import { shelf } from '@/lib/media'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Profile } from '@/lib/types'

export default function Me() {
  const { profile } = useStore()
  if (!profile) return <LoginGate kind="me" />
  return <Diary profile={profile} />
}

function Diary({ profile }: { profile: Profile }) {
  const { setProfile, signOut, notify, notices } = useStore()
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(profile.name), [bio, setBio] = useState(profile.bio)
  const [saving, setSaving] = useState(false)
  const fav = shelf(profile, profile.favorites)
  const watch = shelf(profile, profile.watchlist)
  const diary = profile.library

  async function save() {
    setSaving(true)
    try { setProfile(await request<Profile>(`/users/${profile.id}/profile`, { method: 'PUT', body: JSON.stringify({ name, bio }) })); setEdit(false); notify(t('Profile saved')) }
    catch (e) { notify((e as Error).message) }
    finally { setSaving(false) }
  }
  const confirmSignOut = () => Alert.alert(t('Sign out?'), t('You can sign back in any time.'), [
    { text: t('Cancel'), style: 'cancel' },
    { text: t('Sign out'), style: 'destructive', onPress: signOut },
  ])

  return (
    <Screen refresh>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, paddingHorizontal: 20 }}>
        <IconButton name="notifications" label={t('Notifications, {0} new', notices.filter(n => !n.read).length)} color={notices.some(n => !n.read) ? C.rec : undefined} onPress={() => router.push('/notifications')} />
        <IconButton name="calendar" label={t('Year in review')} onPress={() => router.push({ pathname: '/recap/[id]', params: { id: profile.id } })} />
        <IconButton name="filter" label={t('Settings')} onPress={() => router.push('/settings')} />
        <IconButton name="sign-out" label={t('Sign out')} onPress={confirmSignOut} />
      </View>

      <View style={{ marginHorizontal: 20, padding: 24, gap: 14 }}>
        <Corners />
        <Avatar name={profile.name} size={84} square />
        {edit ? (
          <View style={{ gap: 14 }}>
            <Field label={t('DISPLAY NAME')} value={name} maxLength={40} onChangeText={setName} />
            <Field label={t('BIO')} value={bio} maxLength={300} onChangeText={setBio} multiline style={{ height: 96, paddingTop: 14, textAlignVertical: 'top' }} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TicketButton label={t('Save profile')} icon="check" busy={saving} onPress={save} style={{ flex: 1 }} />
              <GhostButton label={t('Cancel')} onPress={() => { setEdit(false); setName(profile.name); setBio(profile.bio) }} />
            </View>
          </View>
        ) : (
          <View style={{ gap: 8, alignItems: 'flex-start' }}>
            <Mono color={C.lime}>@{profile.id}</Mono>
            <Display size={58}>{profile.name}</Display>
            <Body color={C.muted} size={16}>{serverText(profile.bio)}</Body>
            <GhostButton small label={t('Edit profile')} icon="edit" onPress={() => setEdit(true)} style={{ marginTop: 6 }} />
          </View>
        )}
        <View style={{ flexDirection: 'row', marginTop: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 16 }}>
          {[[profile.library.length, t('ENTRIES')], [profile.followers, t('FOLLOWERS')], [profile.following.length, t('FOLLOWING')]].map(([n, l]) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <Display size={36}>{n}</Display>
              <Mono size={10}>{l}</Mono>
            </View>
          ))}
        </View>
      </View>

      {profile.progress.length > 0 && <View style={{ gap: 18 }}><SectionHead title={t('In progress')} /><CurrentlyRail items={profile.progress} /></View>}

      <View style={{ gap: 18 }}>
        <SectionHead eyebrow={t('UP TO THREE FROM EVERY MEDIUM')} title={t('Favorite nine')} />
        {fav.length ? <PosterGrid items={fav} /> : <Empty>{t('Tap the heart on any title to add it here.')}</Empty>}
      </View>

      {watch.length > 0 && (
        <View style={{ gap: 18 }}>
          <SectionHead eyebrow={t('SAVED FOR LATER')} title={t('Watchlist')} />
          <FilmStrip items={watch} />
        </View>
      )}

      <View style={{ gap: 16 }}>
        <SectionHead eyebrow={t('YOUR RATINGS AND REVIEWS')} title={t('Diary')} />
        {diary.length
          ? diary.map((x, i) => <FeedTicket key={x.entry.id} index={i} item={{ user: { id: profile.id, name: profile.name }, ...x }} />)
          : <Empty>{t('No entries yet. Tap the ticket below to log your first story.')}</Empty>}
      </View>
    </Screen>
  )
}
