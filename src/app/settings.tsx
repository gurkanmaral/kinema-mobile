import { useState } from 'react'
import { Alert, View } from 'react-native'
import { router } from 'expo-router'
import { Body, Chip, Display, ErrorNote, Field, GhostButton } from '@/components/ui'
import { BackBar, Screen } from '@/components/blocks'
import { request, clearToken } from '@/lib/api'
import { setLanguage, t, useLanguage } from '@/lib/i18n'
import { useStore } from '@/lib/store'
import { C } from '@/lib/theme'

export default function Settings() {
  const { profile, forgetMe, notify } = useStore()
  const language = useLanguage()
  const [password, setPassword] = useState(''), [error, setError] = useState('')
  const remove = async () => {
    setError('')
    try {
      await request(`/users/${profile!.id}/delete`, { method: 'POST', body: JSON.stringify({ password }) })
      await clearToken(); forgetMe(); router.replace('/'); notify(t('Your account was deleted'))
    } catch (e) { setError((e as Error).message) }
  }
  const ask = () => Alert.alert(t('Delete account'), t('Delete your account and your whole diary? This can’t be undone.'), [
    { text: t('Cancel'), style: 'cancel' }, { text: t('Delete'), style: 'destructive', onPress: remove },
  ])
  const resend = () => request('/auth/verify/resend', { method: 'POST' }).then(() => notify(t('Sent. Check your inbox.')), e => setError((e as Error).message))
  return (
    <Screen tabs={false}>
      <BackBar title={t('SETTINGS')} />
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <Display size={32}>{t('Language')}</Display>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label={t('English')} active={language === 'en'} onPress={() => setLanguage('en')} />
          <Chip label={t('Türkçe')} active={language === 'tr'} onPress={() => setLanguage('tr')} />
        </View>
      </View>
      {profile && <>
        <View style={{ paddingHorizontal: 20, gap: 14, alignItems: 'flex-start' }}>
          <Display size={32}>{t('Email')}</Display>
          <Body>{profile.email}</Body>
          <Body color={C.muted}>{profile.emailVerified ? t('Confirmed') : t('Not confirmed yet')}</Body>
          {!profile.emailVerified && <GhostButton small label={t('Send the link again')} onPress={resend} />}
        </View>
        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          <Display size={32}>{t('Import your diary')}</Display>
          <Body>{t('To bring in Letterboxd or Goodreads files, open Settings on the InlandEmp website.')}</Body>
        </View>
        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          <Display size={32}>{t('Delete account')}</Display>
          <Body>{t('Your diary, reviews, swipes and groups are removed for good.')}</Body>
          <Field label={t('YOUR PASSWORD')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
          <GhostButton label={t('Delete my account')} onPress={ask} />
        </View>
      </>}
      {!!error && <View style={{ paddingHorizontal: 20 }}><ErrorNote>{error}</ErrorNote></View>}
    </Screen>
  )
}
