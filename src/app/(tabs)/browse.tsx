import { useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Chip, Empty, Mono, SearchField } from '@/components/ui'
import { PageTitle, PosterGrid, Screen } from '@/components/blocks'
import type { IconName } from '@/components/Icon'
import { useStore } from '@/lib/store'

const KINDS: { id: string; label: string; icon?: IconName }[] = [
  { id: 'all', label: 'Everything' }, { id: 'movie', label: 'Films', icon: 'film' },
  { id: 'series', label: 'Series', icon: 'series' }, { id: 'book', label: 'Books', icon: 'book' },
]

export default function Browse() {
  const { catalog } = useStore()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const items = useMemo(
    () => catalog.filter(m => (kind === 'all' || m.type === kind) && `${m.title} ${m.genres.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())),
    [catalog, kind, query],
  )
  return (
    <Screen refresh contentStyle={{ gap: 24 }}>
      <PageTitle eyebrow="DISCOVER" title="Find your next story." sub="Search the catalog by title, medium or genre." />
      <View style={{ gap: 14 }}>
        <View style={{ paddingHorizontal: 20 }}><SearchField value={query} onChangeText={setQuery} placeholder="Search titles or genres…" /></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
          {KINDS.map(k => <Chip key={k.id} label={k.label} icon={k.icon} active={kind === k.id} onPress={() => setKind(k.id)} />)}
        </ScrollView>
        <Mono style={{ paddingHorizontal: 20 }}>{items.length} RESULTS</Mono>
      </View>
      {items.length ? <PosterGrid items={items} /> : <Empty>Nothing matches “{query}”.</Empty>}
    </Screen>
  )
}
