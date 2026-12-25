import { useSyncExternalStore } from 'react'
import * as SecureStore from 'expo-secure-store'
import { tr } from './tr'

/** English is the key: `t('Page {0}', 3)`. Anything without a Turkish entry shows in English. */
export type Language = 'en' | 'tr'
const KEY = 'inlandemp_language'
const saved = () => { try { return SecureStore.getItem(KEY) } catch { return null } }
let lang: Language = (saved() ?? Intl.DateTimeFormat().resolvedOptions().locale).startsWith('tr') ? 'tr' : 'en'
const listeners = new Set<() => void>()

/** The root layout is keyed by this, so changing language redraws every screen. */
export const useLanguage = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f) }, () => lang)
export function setLanguage(next: Language) {
  lang = next
  try { SecureStore.setItem(KEY, next) } catch { /* not saved: applies until the app closes */ }
  listeners.forEach(f => f())
}
export const locale = () => (lang === 'tr' ? 'tr-TR' : 'en-GB')

export function t(key: string, ...args: (string | number)[]) {
  const turkish = lang === 'tr' ? tr[key] : undefined
  const text = (turkish || key).replace(/\{(\d)\}/g, (_, i) => String(args[+i] ?? ''))
  if (turkish) translated.add(text)
  return text
}
/** Text that came from the dictionary, as opposed to a film's title or a member's name. */
const translated = new Set<string>()
export const upperTranslated = (s: string) => (translated.has(s) ? up(s) : s)

/** Upper case by the rules of the current language (Turkish i → İ). Not for titles, which are mostly English. */
export const up = (s: string) => s.toLocaleUpperCase(locale())

const names = (list: string) => list.split(' and ').map(g => t(g)).join(', ')
/** Sentences the API builds around a name or a genre. */
const PATTERNS: [RegExp, (...m: string[]) => string][] = [
  [/^On (.+)'s watchlist, and fits (.+)'s taste$/, (a, b) => t('On {0}’s watchlist, and fits {1}’s taste', a, b)],
  [/^On (.+)'s watchlist$/, a => t('On {0}’s watchlist', a)],
  [/^You both rate (.+) highly$/, g => t('You both rate {0} highly', names(g))],
  [/^You all rate (.+) highly$/, g => t('You all rate {0} highly', names(g))],
  [/^Bridges (.+)'s (.+) with (.+)'s (.+)$/, (a, g, b, h) => t('Bridges {0}’s {1} with {2}’s {3}', a, t(g), b, t(h))],
  [/^Strong (.+) pick that (?:neither|none) of you has seen$/, g => t('Strong {0} pick that none of you has seen', t(g))],
  [/^Something new for (?:both|all) of you: (.*)$/, g => t('Something new for you: {0}', names(g))],
  [/^What you want tonight: (.*)$/, g => t('What you want tonight: {0}', names(g))],
  [/^Because you liked (.+)$/, m => t('Because you liked {0}', m)],
  [/^You already have 3 favorite (.+)\.$/, k => t(`You already have 3 favorite ${k}.`)],
]
export function serverText(s: string) {
  if (lang === 'en') return s
  for (const [re, say] of PATTERNS) { const m = s.match(re); if (m) return say(...m.slice(1)) }
  return t(s)
}
