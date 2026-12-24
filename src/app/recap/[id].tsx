import { useEffect, useState } from 'react'
import { Share, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { Dashed, Display, Empty, GhostButton, Mono, SectionHead, Ticket, TicketButton } from '@/components/ui'
import { BackBar, PosterGrid, Screen } from '@/components/blocks'
import { request, WEB_URL } from '@/lib/api'
import { locale, t } from '@/lib/i18n'
import { C } from '@/lib/theme'
import type { Media } from '@/lib/types'

type Recap = { id: string; name: string; year: number; total: number; movies: number; series: number; books: number; average: number; genres: string[]; months: number[]; top: Media[] }

export default function RecapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [thisYear] = useState(() => new Date().getFullYear())
  const [year, setYear] = useState(thisYear)
  const [r, setR] = useState<Recap | null>(null), [error, setError] = useState('')
  useEffect(() => {
    let live = true
    request<Recap>(`/users/${encodeURIComponent(id)}/recap/${year}`).then(x => { if (live) setR(x) }).catch(e => { if (live) setError((e as Error).message) })
    return () => { live = false }
  }, [id, year])
  const most = Math.max(...(r?.months ?? []), 1)
  return (
    <Screen tabs={false}>
      <BackBar title={t('YEAR IN REVIEW')} />
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <Display size={64}>{r ? `${r.name}, ${year}` : String(year)}</Display>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <GhostButton small label={String(year - 1)} icon="back" onPress={() => setYear(year - 1)} />
          {year < thisYear && <GhostButton small label={String(year + 1)} onPress={() => setYear(year + 1)} />}
        </View>
      </View>
      {!r || r.year !== year ? <Empty>{error || t('Loading…')}</Empty> : r.total === 0 ? <Empty>{t('Nothing logged that year.')}</Empty> : <>
        <Ticket color={C.lime} style={{ marginHorizontal: 20, padding: 28, gap: 16 }}>
          <Display size={130} color={C.bg}>{r.total}</Display>
          <Mono color={C.bg}>{t('STORIES LOGGED')}</Mono>
          <Dashed color="#0b0b0b55" />
          <View style={{ flexDirection: 'row' }}>
            {([[t('FILMS'), r.movies], [t('SERIES'), r.series], [t('BOOKS'), r.books], [t('AVERAGE'), r.average]] as const).map(([k, v]) => (
              <View key={k} style={{ flex: 1, gap: 2 }}><Mono size={9} color={C.bg}>{k}</Mono><Display size={34} color={C.bg}>{v}</Display></View>
            ))}
          </View>
          {r.genres.length > 0 && <Mono color={C.bg}>{r.genres.map(g => t(g)).join(' · ')}</Mono>}
        </Ticket>
        <View style={{ gap: 18 }}>
          <SectionHead title={t('Month by month')} />
          <View style={{ flexDirection: 'row', height: 150, gap: 5, paddingHorizontal: 20 }}>
            {r.months.map((n, i) => (
              <View key={i} accessible accessibilityLabel={`${new Date(2000, i, 1).toLocaleDateString(locale(), { month: 'long' })}: ${n}`} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', gap: 5 }}>
                <Mono size={10} color={C.text}>{n || ''}</Mono>
                <View style={{ width: '100%', height: Math.max(2, (n / most) * 100), borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: C.lime }} />
                <Mono size={10}>{i + 1}</Mono>
              </View>
            ))}
          </View>
        </View>
        <View style={{ gap: 18 }}><SectionHead title={t('Highest rated')} /><PosterGrid items={r.top} /></View>
        <TicketButton label={t('Share')} icon="share" style={{ marginHorizontal: 20 }} onPress={() => { Share.share({ message: `${WEB_URL}/recap/${r.id}/${year}` }).catch(() => {}) }} />
      </>}
    </Screen>
  )
}
