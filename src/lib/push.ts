import { Platform } from 'react-native'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { request } from './api'

/**
 * Match notifications. They need a development or store build with an EAS project id: Expo Go can't receive them,
 * so there the module is never even loaded and matches only show in the app's own notification list.
 */
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId
const available = Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && !!projectId

export async function registerPush() {
  if (!available) return
  try {
    const N = await import('expo-notifications')
    N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) })
    // Android shows no permission prompt until a channel exists.
    if (Platform.OS === 'android') await N.setNotificationChannelAsync('default', { name: 'Matches', importance: N.AndroidImportance.HIGH })
    const now = await N.getPermissionsAsync()
    if (!now.granted && !(await N.requestPermissionsAsync()).granted) return
    const { data } = await N.getExpoPushTokenAsync({ projectId })
    await request('/push-tokens', { method: 'POST', body: JSON.stringify({ token: data }) })
  } catch { /* offline or refused: tried again at the next launch */ }
}

/** Calls `open` with what a tapped notification points at. Returns the clean-up. */
export function onPushTap(open: (audience: string, type: string) => void) {
  if (!available) return () => {}
  let remove = () => {}, stopped = false
  import('expo-notifications').then(async N => {
    const handle = (data?: Record<string, unknown>) => { if (typeof data?.audience === 'string' && typeof data.type === 'string') open(data.audience, data.type) }
    if (stopped) return
    const sub = N.addNotificationResponseReceivedListener(r => handle(r.notification.request.content.data))
    remove = () => sub.remove()
    // The tap that launched the app arrives here instead.
    const first = await N.getLastNotificationResponseAsync()
    if (first && !stopped) { handle(first.notification.request.content.data); await N.clearLastNotificationResponseAsync() }
  }).catch(() => {})
  return () => { stopped = true; remove() }
}
