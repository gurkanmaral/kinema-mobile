import { View } from 'react-native'
import { BackBar, FeedTicket, PageTitle, Screen } from '@/components/blocks'
import { Empty } from '@/components/ui'
import { useStore } from '@/lib/store'
import { t } from '@/lib/i18n'

export default function Activity() {
  const { feed } = useStore()
  return (
    <Screen tabs={false} refresh contentStyle={{ gap: 24 }}>
      <BackBar title={t('COMMUNITY')} />
      <PageTitle eyebrow={t('COMMUNITY')} title={t('Activity')} sub={t('Reviews and ratings from the InlandEmp community.')} />
      <View style={{ gap: 16 }}>
        {feed.length ? feed.map((x, i) => <FeedTicket key={x.entry.id} item={x} index={i} />) : <Empty>{t('No activity yet. Log the first story.')}</Empty>}
      </View>
    </Screen>
  )
}
