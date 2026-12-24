import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { router } from 'expo-router'
import { Icon } from '@/components/Icon'
import { Body, Display, Mono, SearchField, tap } from '@/components/ui'
import { Poster } from '@/components/blocks'
import { typeLabel } from '@/lib/media'
import { useSearch } from '@/lib/useSearch'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'
import { t } from '@/lib/i18n'

/** "What did you finish?" — search, tap, rate. Opened from the ticket button in the tab bar. */
export default function QuickLog() {
  const { catalog, profile, remember } = useStore()
  const [q, setQ] = useState('')
  const logged = new Set(profile?.library.map(x => x.media.id))
  const { items, searching } = useSearch(catalog, q)
  const results = items.slice(0, 20)
  return (
    // ScrollView is the sheet's root (form sheets size from it); the search bar sticks while results scroll.
    <ScrollView style={{ backgroundColor: C.surface }} stickyHeaderIndices={[1]} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ paddingTop: 30, paddingBottom: 40 }}>
      <View style={{ paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 16 }}>
        <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="ticket" size={24} stroke={2} color={C.bg} />
        </View>
        <View>
          <Mono color={C.lime}>{t('QUICK LOG')}</Mono>
          <Display size={30}>{t('What did you finish?')}</Display>
        </View>
      </View>
      <View style={{ paddingHorizontal: 22, paddingBottom: 12, backgroundColor: C.surface }}>
        <SearchField value={q} onChangeText={setQ} placeholder={t('Search films, series or books…')} autoFocus />
      </View>
      <View style={{ paddingHorizontal: 14 }}>
        {results.map(m => (
          <Pressable key={m.id} onPress={() => { tap(); remember(m); router.replace({ pathname: '/log/[id]', params: { id: m.id } }) }}
            accessibilityRole="button" accessibilityLabel={t('Log {0}', m.title)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 8, borderRadius: 10, backgroundColor: pressed ? C.surface2 : 'transparent' })}>
            <Poster media={m} width={42} radius={3} />
            <View style={{ flex: 1 }}>
              <Body color={C.text} weight="bold" size={15} lines={1}>{m.title}</Body>
              <Mono bold={false} size={10}>{m.year} · {typeLabel(m.type)}{logged.has(m.id) ? t(' · IN DIARY') : ''}</Mono>
            </View>
            <Icon name={logged.has(m.id) ? 'rewatch' : 'add'} size={20} color={C.lime} />
          </Pressable>
        ))}
        {searching ? <Mono style={{ padding: 12 }}>{t('SEARCHING…')}</Mono> : !results.length && <Body color={C.muted} style={{ padding: 12 }}>{t('Nothing matches “{0}”.', q)}</Body>}
      </View>
    </ScrollView>
  )
}
