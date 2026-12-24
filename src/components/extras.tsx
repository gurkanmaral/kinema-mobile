import { useEffect, useState } from 'react'
import { Alert, Linking, Pressable, ScrollView, Share, TextInput, View } from 'react-native'
import { Image } from 'expo-image'
import { Icon } from './Icon'
import { Body, Display, ErrorNote, Field, GhostButton, Mono, Stars, TicketButton, success, tap } from './ui'
import { openMedia } from './blocks'
import { request, WEB_URL } from '@/lib/api'
import { shortDate } from '@/lib/media'
import { useStore } from '@/lib/store'
import { t } from '@/lib/i18n'
import { C, F } from '@/lib/theme'
import type { Entry, Group, Logged, Media, Profile, Progress } from '@/lib/types'

type Services = { link?: string; stream: { name: string; logo?: string }[]; rent: { name: string; logo?: string }[] }
/** Many people in Türkiye use a phone in English, so the time zone decides first. */
const region = () => {
  const o = Intl.DateTimeFormat().resolvedOptions()
  return o.timeZone === 'Europe/Istanbul' ? 'TR' : o.locale.match(/-([A-Z]{2})\b/)?.[1] ?? 'TR'
}

export function WhereToWatch({ media }: { media: Media }) {
  const [found, setFound] = useState<Services | null>(null)
  useEffect(() => {
    if (media.type === 'book') return
    let live = true
    request<Services>(`/media/${media.id}/providers?region=${region()}`).then(r => { if (live) setFound(r) }).catch(() => {})
    return () => { live = false }
  }, [media.id, media.type])
  if (!found || (!found.stream.length && !found.rent.length)) return null
  const row = (label: string, list: Services['stream']) => list.length > 0 && (
    <View style={{ gap: 8 }}>
      <Mono size={10}>{label}</Mono>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {list.map(s => (
          <View key={s.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            {s.logo && <Image source={s.logo} style={{ width: 24, height: 24, borderRadius: 6 }} />}
            <Body size={13}>{s.name}</Body>
          </View>
        ))}
      </View>
    </View>
  )
  return (
    <View style={{ gap: 14 }}>
      {row(t('STREAM'), found.stream)}
      {row(t('RENT'), found.rent)}
      <Pressable accessibilityRole="link" disabled={!found.link} onPress={() => { if (found.link) Linking.openURL(found.link) }}><Body color={C.muted} size={12}>{t('Data from JustWatch')}</Body></Pressable>
    </View>
  )
}

export const progressText = (p: Pick<Progress, 'season' | 'episode' | 'page'>) => (p.page ? t('PAGE {0}', p.page) : t('S{0} · E{1}', p.season ?? 1, p.episode ?? 1))

export function ProgressEditor({ media, profile }: { media: Media; profile: Profile }) {
  const { setProfile, notify } = useStore()
  const now = profile.progress.find(p => p.mediaId === media.id)
  const [season, setSeason] = useState(String(now?.season ?? 1)), [episode, setEpisode] = useState(String(now?.episode ?? '')), [page, setPage] = useState(String(now?.page ?? ''))
  const [error, setError] = useState('')
  const book = media.type === 'book'
  const send = async (body: object | null) => {
    setError('')
    try {
      setProfile(await request<Profile>(`/users/${profile.id}/progress/${media.id}`, body ? { method: 'PUT', body: JSON.stringify(body) } : { method: 'DELETE' }))
      success(); notify(body ? t('Progress saved') : t('Progress cleared'))
    } catch (e) { setError((e as Error).message) }
  }
  const num = (label: string, value: string, set: (s: string) => void) => (
    <View style={{ flex: 1 }}><Field label={label} value={value} onChangeText={s => set(s.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={5} accessibilityLabel={label} /></View>
  )
  return (
    <View style={{ gap: 12 }}>
      <Mono>{t('WHERE ARE YOU?')}</Mono>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        {book ? num(t('Page'), page, setPage) : <>{num(t('Season'), season, setSeason)}{num(t('Episode'), episode, setEpisode)}</>}
        <GhostButton label={t('Save')} onPress={() => send(book ? { page: +page } : { season: +season, episode: +episode })} />
      </View>
      {now && <TextLink label={t('Clear')} onPress={() => send(null)} />}
      {!!error && <ErrorNote>{error}</ErrorNote>}
    </View>
  )
}

export function TextLink({ label, onPress, color = C.lime }: { label: string; onPress: () => void; color?: string }) {
  return <Pressable onPress={() => { tap(); onPress() }} hitSlop={10} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 28, justifyContent: 'center' }}><Body color={color} weight="bold" size={14}>{label}</Body></Pressable>
}

export function CurrentlyRail({ items }: { items: Progress[] }) {
  if (!items.length) return null
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
      {items.map(p => (
        <Pressable key={p.mediaId} onPress={() => openMedia(p.media)} accessibilityRole="button" style={{ paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: C.surface, gap: 3, maxWidth: 220 }}>
          <Body color={C.text} weight="bold" lines={1}>{p.media.title}</Body>
          <Mono color={C.lime}>{progressText(p)}</Mono>
        </Pressable>
      ))}
    </ScrollView>
  )
}

/** Every time you watched or read this title, each with its own rating. */
export function YourEntries({ entries, edit }: { entries: Logged[]; edit: (e: Entry) => void }) {
  return (
    <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: C.surface2 }}>
      {entries.map(({ entry }, i) => (
        <Pressable key={entry.id} onPress={() => { tap(); edit(entry) }} accessibilityRole="button" accessibilityLabel={t('Edit entry')}
          style={{ padding: 16, gap: 6, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Stars value={entry.stars} size={16} />
            <Mono size={10} style={{ flex: 1 }}>{shortDate(entry.watchedOn)} {entry.watchedOn.slice(0, 4)}</Mono>
            <Icon name="edit" size={16} color={C.muted} />
          </View>
          {!!entry.comment && <Body size={14}>{entry.comment}</Body>}
        </Pressable>
      ))}
    </View>
  )
}

/** Makes an invite link and opens the phone's share sheet. */
export async function shareInvite(groupId?: string) {
  const { path } = await request<{ path: string }>('/invites', { method: 'POST', body: JSON.stringify({ groupId }) })
  await Share.share({ message: t('Pick something to watch with me on InlandEmp: {0}', WEB_URL + path) })
}

export function InviteLinkField() {
  const { acceptInvite } = useStore()
  const [text, setText] = useState(''), [error, setError] = useState('')
  const accept = async () => {
    const code = text.trim().split('/').pop() || ''
    setError('')
    try { await acceptInvite(code); setText('') } catch (e) { setError((e as Error).message) }
  }
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TextInput value={text} onChangeText={setText} placeholder={t('Paste an invite link')} accessibilityLabel={t('Paste an invite link')} placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false}
          style={{ flex: 1, height: 48, borderRadius: 10, borderWidth: 1.5, borderColor: C.lineStrong, paddingHorizontal: 14, color: C.text, fontFamily: F.body, fontSize: 15 }} />
        <GhostButton small label={t('Join')} onPress={accept} />
      </View>
      {!!error && <ErrorNote>{error}</ErrorNote>}
    </View>
  )
}

export function Groups({ chosen, choose }: { chosen: string; choose: (id: string | null) => void }) {
  const { groups, reloadGroups } = useStore()
  const [name, setName] = useState(''), [error, setError] = useState('')
  const run = async (work: () => Promise<unknown>) => { setError(''); try { await work(); await reloadGroups() } catch (e) { setError((e as Error).message) } }
  const create = () => { if (name.trim()) run(async () => { const g = await request<Group>('/groups', { method: 'POST', body: JSON.stringify({ name }) }); setName(''); choose(g.id) }) }
  const leave = (g: Group) => Alert.alert(t('Leave this group?'), t('Your swipes in it are deleted.'), [
    { text: t('Cancel'), style: 'cancel' },
    { text: t('Leave'), style: 'destructive', onPress: () => run(async () => { await request(`/groups/${g.id}/leave`, { method: 'POST' }); if (g.id === chosen) choose(null) }) },
  ])
  return (
    <View style={{ paddingHorizontal: 20, gap: 12 }}>
      <Mono>{t('OR A GROUP OF UP TO FIVE')}</Mono>
      {groups.map(g => {
        const on = g.id === chosen
        return (
          <View key={g.id} style={{ padding: 14, gap: 10, borderRadius: 12, borderWidth: 1.5, borderColor: on ? C.lime : C.line, backgroundColor: on ? '#1c2110' : C.surface }}>
            <Pressable onPress={() => { tap(); choose(g.id) }} accessibilityRole="radio" accessibilityState={{ checked: on }}>
              <Display size={24}>{g.name}</Display>
              <Body color={C.muted} size={13}>{g.members.map(m => m.name).join(', ')}</Body>
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              {g.members.length < 5 && <TextLink label={t('Invite')} onPress={() => run(() => shareInvite(g.id))} />}
              <TextLink label={t('Leave')} color={C.muted} onPress={() => leave(g)} />
            </View>
          </View>
        )
      })}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TextInput value={name} onChangeText={setName} maxLength={40} placeholder={t('Name a new group')} accessibilityLabel={t('Name a new group')} placeholderTextColor={C.muted} onSubmitEditing={create}
          style={{ flex: 1, height: 48, borderRadius: 10, borderWidth: 1.5, borderColor: C.lineStrong, paddingHorizontal: 14, color: C.text, fontFamily: F.body, fontSize: 15 }} />
        <GhostButton small label={t('Create')} onPress={create} />
      </View>
      <TicketButton size="sm" label={t('Invite a friend')} icon="share" onPress={() => run(() => shareInvite())} />
      <InviteLinkField />
      {!!error && <ErrorNote>{error}</ErrorNote>}
    </View>
  )
}
