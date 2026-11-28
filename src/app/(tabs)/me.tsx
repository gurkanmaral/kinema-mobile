import { useState } from 'react'
import { Alert, View } from 'react-native'
import { Avatar, Body, Corners, Display, Field, GhostButton, IconButton, Mono, SectionHead, TicketButton, Empty } from '@/components/ui'
import { FeedTicket, FilmStrip, LoginGate, PosterGrid, Screen } from '@/components/blocks'
import { request } from '@/lib/api'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import type { Media, Profile } from '@/lib/types'

export default function Me() {
  const { profile } = useStore()
  if (!profile) return <LoginGate kind="me" />
  return <Diary profile={profile} />
}

function Diary({ profile }: { profile: Profile }) {
  const { catalog, setProfile, signOut, notify } = useStore()
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(profile.name), [bio, setBio] = useState(profile.bio)
  const [saving, setSaving] = useState(false)
  const fav = profile.favorites.map(id => catalog.find(x => x.id === id)).filter(Boolean) as Media[]
  const watch = profile.watchlist.map(id => catalog.find(x => x.id === id)).filter(Boolean) as Media[]
  const diary = [...profile.library].sort((a, b) => b.entry.watchedOn.localeCompare(a.entry.watchedOn))

  async function save() {
    setSaving(true)
    try { setProfile(await request<Profile>(`/users/${profile.id}/profile`, { method: 'PUT', body: JSON.stringify({ name, bio }) })); setEdit(false); notify('Profile saved') }
    finally { setSaving(false) }
  }
  const confirmSignOut = () => Alert.alert('Sign out?', 'You can sign back in any time.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: signOut },
  ])

  return (
    <Screen refresh>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20 }}>
        <IconButton name="sign-out" label="Sign out" onPress={confirmSignOut} />
      </View>

      <View style={{ marginHorizontal: 20, padding: 24, gap: 14 }}>
        <Corners />
        <Avatar name={profile.name} size={84} square />
        {edit ? (
          <View style={{ gap: 14 }}>
            <Field label="DISPLAY NAME" value={name} onChangeText={setName} />
            <Field label="BIO" value={bio} onChangeText={setBio} multiline style={{ height: 96, paddingTop: 14, textAlignVertical: 'top' }} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TicketButton label="Save profile" icon="check" busy={saving} onPress={save} style={{ flex: 1 }} />
              <GhostButton label="Cancel" onPress={() => { setEdit(false); setName(profile.name); setBio(profile.bio) }} />
            </View>
          </View>
        ) : (
          <View style={{ gap: 8, alignItems: 'flex-start' }}>
            <Mono color={C.lime}>@{profile.id}</Mono>
            <Display size={58}>{profile.name}</Display>
            <Body color={C.muted} size={16}>{profile.bio}</Body>
            <GhostButton small label="Edit profile" icon="edit" onPress={() => setEdit(true)} style={{ marginTop: 6 }} />
          </View>
        )}
        <View style={{ flexDirection: 'row', marginTop: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 16 }}>
          {[[profile.library.length, 'ENTRIES'], [profile.followers, 'FOLLOWERS'], [profile.following.length, 'FOLLOWING']].map(([n, l]) => (
            <View key={l} style={{ flex: 1, gap: 2 }}>
              <Display size={36}>{n}</Display>
              <Mono size={10}>{l}</Mono>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 18 }}>
        <SectionHead eyebrow="UP TO THREE FROM EVERY MEDIUM" title="Favorite nine" />
        {fav.length ? <PosterGrid items={fav} /> : <Empty>Tap the heart on any title to add it here.</Empty>}
      </View>

      {watch.length > 0 && (
        <View style={{ gap: 18 }}>
          <SectionHead eyebrow="SAVED FOR LATER" title="Watchlist" />
          <FilmStrip items={watch} />
        </View>
      )}

      <View style={{ gap: 16 }}>
        <SectionHead eyebrow="YOUR RATINGS AND REVIEWS" title="Diary" />
        {diary.length
          ? diary.map((x, i) => <FeedTicket key={x.media.id} index={i} item={{ user: { id: profile.id, name: profile.name }, ...x }} />)
          : <Empty>No entries yet. Tap the ticket below to log your first story.</Empty>}
      </View>
    </Screen>
  )
}
