import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Body, Chip, Empty, Mono, SearchField } from '@/components/ui'
import { PageTitle, PosterGrid, Screen } from '@/components/blocks'
import { C } from '@/lib/theme'
import type { IconName } from '@/components/Icon'
import { useSearch } from '@/lib/useSearch'
import { useStore } from '@/lib/store'
import { t } from '@/lib/i18n'

const kinds = (): { id: string; label: string; icon?: IconName }[] => [
  { id: 'all', label: t('Everything') }, { id: 'movie', label: t('Films'), icon: 'film' },
  { id: 'series', label: t('Series'), icon: 'series' }, { id: 'book', label: t('Books'), icon: 'book' },
]

export default function Browse() {
  const { catalog } = useStore()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const { items, searching, failed } = useSearch(catalog, query, kind)
  return (
    <Screen refresh contentStyle={{ gap: 24 }}>
      <PageTitle eyebrow={t('DISCOVER')} title={t('Find your next story.')} sub={t('Search millions of films, series and books.')} />
      <View style={{ gap: 14 }}>
        <View style={{ paddingHorizontal: 20 }}><SearchField value={query} onChangeText={setQuery} placeholder={t('Search any film, series or book…')} /></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
          {kinds().map(k => <Chip key={k.id} label={k.label} icon={k.icon} active={kind === k.id} onPress={() => setKind(k.id)} />)}
        </ScrollView>
        <Mono style={{ paddingHorizontal: 20 }}>{searching ? t('SEARCHING…') : t('{0} RESULTS', items.length)}</Mono>
        {failed && <Body color={C.danger} size={13} style={{ paddingHorizontal: 20 }}>{t('Live search is unavailable right now.')}</Body>}
      </View>
      {items.length ? <PosterGrid items={items} /> : !searching && <Empty>{t('Nothing matches “{0}”.', query)}</Empty>}
    </Screen>
  )
}
