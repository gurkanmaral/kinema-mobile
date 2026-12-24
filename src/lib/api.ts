import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { serverText, t } from './i18n'

/**
 * API base URL.
 * - Set EXPO_PUBLIC_API_URL to override (e.g. http://192.168.1.20:5080/api for a physical phone —
 *   the API must then listen on that address, not just localhost).
 * - iOS simulator shares the Mac's localhost; the Android emulator reaches it via 10.0.2.2.
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:5080/api' : 'http://localhost:5080/api')

/** Where invite and recap links point. */
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL || 'http://localhost:5175'

const TOKEN_KEY = 'kinema_session'
let token: string | null = null

// SecureStore is native-only; on the web preview the session simply isn't persisted.
const secure = {
  get: (k: string) => SecureStore.getItemAsync(k).catch(() => null),
  set: (k: string, v: string) => SecureStore.setItemAsync(k, v).catch(() => {}),
  del: (k: string) => SecureStore.deleteItemAsync(k).catch(() => {}),
}

export async function loadToken() {
  token = await secure.get(TOKEN_KEY)
  return token
}
async function saveToken(t: string | null) {
  token = t
  if (t) await secure.set(TOKEN_KEY, t)
  else await secure.del(TOKEN_KEY)
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(API_URL + path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers as Record<string, string> | undefined),
      },
    })
  } catch (e) {
    if (init.signal?.aborted) throw e
    throw new ApiError(__DEV__ ? `Can't reach InlandEmp at ${API_URL}. Is the API running?` : t('Can’t reach InlandEmp right now.'), 0)
  }
  // The API hands out a session token on sign-in; keep it for later requests.
  const issued = r.headers.get('X-Kinema-Token')
  if (issued) await saveToken(issued)
  if (!r.ok) {
    const body = await r.json().catch(() => ({} as { message?: string }))
    throw new ApiError(serverText(body.message || 'Request failed'), r.status)
  }
  return r.status === 204 ? (undefined as T) : r.json()
}

export const clearToken = () => saveToken(null)
export const hasToken = () => !!token
