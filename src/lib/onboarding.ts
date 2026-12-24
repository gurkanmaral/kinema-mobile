import * as SecureStore from 'expo-secure-store'
import { request } from './api'
import type { Media, Medium, Profile } from './types'

export const STEPS: Medium[] = ['movie', 'series', 'book']
/** The favorite nine: the API allows three of each medium. */
export const PER_MEDIUM = 3

const KEY = 'inlandemp_onboarded'
const seen = (): string[] => { try { return JSON.parse(SecureStore.getItem(KEY) || '[]') } catch { return [] } }
export function markOnboarded(id: string) {
  try { SecureStore.setItem(KEY, JSON.stringify([...new Set([...seen(), id])])) } catch { /* not saved: asked again next time */ }
}
/** A member who hasn't added anything yet, and hasn't skipped the welcome on this phone. */
export const needsOnboarding = (p: Profile) =>
  !p.favorites.length && !p.library.length && !p.watchlist.length && !p.progress.length && !seen().includes(p.id)

/**
 * Makes the picks this member's favorites. The endpoint is a toggle, so each try starts from what the server has now.
 * `tried` remembers earlier, half-finished tries, so a title unpicked since then is taken off again.
 */
export async function saveFavorites(picks: Media[], tried: Set<string>) {
  let p = await request<Profile>('/auth/me')
  const want = new Set(picks.map(m => m.id))
  const toggles = [...p.favorites.filter(id => tried.has(id) && !want.has(id)), ...[...want].filter(id => !p.favorites.includes(id))]
  for (const id of toggles) {
    tried.add(id)
    p = await request<Profile>(`/users/${p.id}/favorites/${encodeURIComponent(id)}`, { method: 'POST' })
  }
  return p
}
