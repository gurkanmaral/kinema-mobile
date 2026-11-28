import { View } from 'react-native'
import { BackBar, FeedTicket, PageTitle, Screen } from '@/components/blocks'
import { Empty } from '@/components/ui'
import { useStore } from '@/lib/store'

export default function Activity() {
  const { feed } = useStore()
  return (
    <Screen tabs={false} refresh contentStyle={{ gap: 24 }}>
      <BackBar title="COMMUNITY" />
      <PageTitle eyebrow="COMMUNITY" title="Activity" sub="Reviews and ratings from the InlandEmp community." />
      <View style={{ gap: 16 }}>
        {feed.length ? feed.map((x, i) => <FeedTicket key={`${x.user.id}-${x.media.id}-${i}`} item={x} index={i} />) : <Empty>No activity yet. Log the first story.</Empty>}
      </View>
    </Screen>
  )
}
