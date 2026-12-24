import { useState } from 'react'
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Icon } from '@/components/Icon'
import { Body, Display, ErrorNote, Mono, StarInput, TicketButton, success, tap } from '@/components/ui'
import { Poster } from '@/components/blocks'
import { request } from '@/lib/api'
import { TextLink } from '@/components/extras'
import { t } from '@/lib/i18n'
import { localDay, typeLabel } from '@/lib/media'
import { useStore } from '@/lib/store'
import { C, F } from '@/lib/theme'
import type { Profile } from '@/lib/types'

const DAY = 86_400_000

/** Log / update a diary entry. Rating is tap-a-star (half steps), date is a quick-pick row. */
export default function LogStory() {
  const { id, entry: entryId } = useLocalSearchParams<{ id: string; entry?: string }>()
  const { media: find, profile, setProfile, refresh, notify } = useStore()
  const media = find(id)
  const existing = profile?.library.find(x => String(x.entry.id) === entryId)?.entry
  const [rating, setRating] = useState(existing?.stars || 3.5)
  const [comment, setComment] = useState(existing?.comment || '')
  const [liked, setLiked] = useState(existing?.liked || false)
  const [spoiler, setSpoiler] = useState(existing?.spoiler || false)
  const [date, setDate] = useState(existing?.watchedOn || localDay(new Date()))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [now] = useState(() => Date.now())
  if (!media || !profile) return <View style={{ height: 200, backgroundColor: C.surface }} />

  const dates = [
    { label: t('Today'), value: localDay(new Date(now)) },
    { label: t('Yesterday'), value: localDay(new Date(now - DAY)) },
    { label: t('3 days ago'), value: localDay(new Date(now - 3 * DAY)) },
  ]
  if (!dates.some(d => d.value === date)) dates.push({ label: date, value: date })

  async function save() {
    setSaving(true); setError('')
    try {
      setProfile(await request<Profile>(`/users/${profile!.id}/library`, { method: 'POST', body: JSON.stringify({ id: existing?.id, spoiler, mediaId: media!.id, stars: rating, comment, liked, watchedOn: date }) }))
      success(); notify(t('Saved to your diary')); refresh()
      router.back()
    } catch (e) { setError((e as Error).message); setSaving(false) }
  }

  const remove = () => Alert.alert(t('Delete this diary entry?'), undefined, [
    { text: t('Cancel'), style: 'cancel' },
    { text: t('Delete'), style: 'destructive', onPress: async () => {
      try { setProfile(await request<Profile>(`/users/${profile.id}/library/${existing!.id}`, { method: 'DELETE' })); notify(t('Entry deleted')); refresh(); router.back() }
      catch (e) { setError((e as Error).message) }
    } },
  ])

  return (
    // ScrollView is the sheet's root: iOS form sheets size themselves from it (a flex:1 wrapper collapses).
    <ScrollView style={{ backgroundColor: C.surface }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ padding: 22, paddingTop: 30, paddingBottom: 40, gap: 24 }}>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          <Poster media={media} width={64} radius={4} />
          <View style={{ flex: 1, gap: 4 }}>
            <Mono color={C.lime}>{t('ADMIT ONE ·')}{' '}{existing ? t('UPDATE ENTRY') : t('LOG A STORY')}</Mono>
            <Display size={32} lines={2}>{media.title}</Display>
            <Mono size={10}>{typeLabel(media.type)} · {media.year}</Mono>
          </View>
        </View>

        <View style={{ gap: 12, alignItems: 'center', paddingVertical: 18, borderRadius: 14, backgroundColor: C.bg }}>
          <Mono>{t('TAP TO RATE')}</Mono>
          <StarInput value={rating} onChange={setRating} size={46} />
          <Display size={44} color={C.lime}>{rating.toFixed(1)}</Display>
        </View>

        <View style={{ gap: 10 }}>
          <Mono>{t('WATCHED')}</Mono>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {dates.map(d => {
              const on = d.value === date
              return (
                <Pressable key={d.value} onPress={() => { tap(); setDate(d.value) }} accessibilityRole="button" accessibilityState={{ selected: on }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: on ? C.lime : C.lineStrong, backgroundColor: on ? '#d4ff3a1f' : 'transparent' }}>
                  <Icon name="calendar" size={15} color={on ? C.lime : C.muted} />
                  <Body color={on ? C.lime : C.text} weight="bold" size={13}>{d.label}</Body>
                </Pressable>
              )
            })}
            <Pressable onPress={() => { tap(); setLiked(!liked) }} accessibilityRole="switch" accessibilityState={{ checked: liked }} accessibilityLabel={t('Liked')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: liked ? C.rec : C.lineStrong, backgroundColor: liked ? '#ff5a3622' : 'transparent' }}>
              <Icon name={liked ? 'favorite-filled' : 'favorite'} size={15} color={liked ? C.rec : C.muted} />
              <Body color={liked ? C.rec : C.text} weight="bold" size={13}>{t('Liked')}</Body>
            </Pressable>
            <Pressable onPress={() => { tap(); setSpoiler(!spoiler) }} accessibilityRole="switch" accessibilityState={{ checked: spoiler }} accessibilityLabel={t('Spoilers')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: spoiler ? C.rec : C.lineStrong, backgroundColor: spoiler ? '#ff5a3622' : 'transparent' }}>
              <Icon name="watched" size={15} color={spoiler ? C.rec : C.muted} />
              <Body color={spoiler ? C.rec : C.text} weight="bold" size={13}>{t('Spoilers')}</Body>
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Mono>{t('REVIEW')}</Mono>
          <TextInput maxLength={5000} value={comment} onChangeText={setComment} placeholder={t('Write your review…')} placeholderTextColor={C.muted} multiline selectionColor={C.lime}
            accessibilityLabel={t('Review')}
            style={{ minHeight: 120, padding: 16, paddingTop: 14, borderRadius: 10, borderWidth: 1.5, borderColor: C.lineStrong, backgroundColor: C.bg, color: C.text, fontFamily: F.body, fontSize: 16, textAlignVertical: 'top' }} />
        </View>

        {!!error && <ErrorNote>{error}</ErrorNote>}
        <TicketButton label={saving ? t('Saving…') : t('Save to diary')} icon="diary" size="lg" busy={saving} onPress={save} />
        {existing && <TextLink label={t('Delete this entry')} color={C.danger} onPress={remove} />}
        <Body color={C.muted} size={12} style={{ textAlign: 'center' }}>{t('Swipe down to cancel')}</Body>
    </ScrollView>
  )
}
