import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { ErrorNote, TicketButton } from '@/components/ui'
import { BackBar, PageTitle, Screen } from '@/components/blocks'
import { request } from '@/lib/api'
import { useStore } from '@/lib/store'
import { t } from '@/lib/i18n'

/** Opened by inlandemp://invite/<code>. */
export default function InviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>()
  const { profile, acceptInvite } = useStore()
  const [invite, setInvite] = useState<{ from: string; group?: string } | null>(null), [error, setError] = useState('')
  useEffect(() => { request<{ from: string; group?: string }>(`/invites/${encodeURIComponent(code)}`).then(setInvite).catch(e => setError((e as Error).message)) }, [code])
  const accept = async () => { setError(''); try { await acceptInvite(code) } catch (e) { setError((e as Error).message) } }
  return (
    <Screen tabs={false}>
      <BackBar />
      <PageTitle eyebrow={t('TOGETHER')} title={invite ? (invite.group ? t('Join {0}.', invite.group) : t('{0} wants to watch with you.', invite.from)) : t('Your invite.')} sub={t('Everyone swipes. When you all like the same title, it’s a match.')} />
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        {invite && <TicketButton size="lg" icon="together" label={profile ? t('Accept invite') : t('Sign in to accept')} onPress={profile ? accept : () => router.push('/login')} />}
        {!!error && <ErrorNote>{error}</ErrorNote>}
      </View>
    </Screen>
  )
}
