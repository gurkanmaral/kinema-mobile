import { locale, t } from './i18n'
import type { Media, Medium, Profile } from './types'

// require() of an image yields a numeric asset id; imported titles use their remote poster URL. expo-image accepts both.
type PosterSource = number | string

// Posters are bundled with the app (copied from frontend/public), so they work offline and load instantly.
export const POSTERS: Record<string, PosterSource> = {
  m01: require('../../assets/posters/m01.jpg'), m02: require('../../assets/posters/m02.jpg'),
  m03: require('../../assets/posters/m03.jpg'), m04: require('../../assets/posters/m04.jpg'),
  m05: require('../../assets/posters/m05.jpg'), m06: require('../../assets/posters/m06.jpg'),
  m07: require('../../assets/posters/m07.jpg'), m08: require('../../assets/posters/m08.jpg'),
  m09: require('../../assets/posters/m09.jpg'), m10: require('../../assets/posters/m10.jpg'),
  m11: require('../../assets/posters/m11.jpg'), m12: require('../../assets/posters/m12.jpg'),
  m13: require('../../assets/posters/m13.jpg'), m14: require('../../assets/posters/m14.jpg'),
  m15: require('../../assets/posters/m15.jpg'), m16: require('../../assets/posters/m16.jpg'),
  m17: require('../../assets/posters/m17.jpg'), m18: require('../../assets/posters/m18.png'),
  m19: require('../../assets/posters/m19.jpg'), m20: require('../../assets/posters/m20.jpg'),
  t01: require('../../assets/posters/t01.jpg'), t02: require('../../assets/posters/t02.jpg'),
  b01: require('../../assets/posters/b01.jpg'), b02: require('../../assets/posters/b02.jpg'),
  b03: require('../../assets/posters/b03.jpg'), b04: require('../../assets/posters/b04.jpg'),
  b05: require('../../assets/posters/b05.jpg'), b06: require('../../assets/posters/b06.jpg'),
}
const SERIES_ART = require('../../assets/art/tower-series.png')
const MOVIE_ART = require('../../assets/art/portal-movie.png')

export const poster = (m: Media): PosterSource =>
  m.poster ?? POSTERS[m.id] ?? (m.type === 'series' ? SERIES_ART : MOVIE_ART)

export const typeLabel = (kind: string) => (kind === 'series' ? t('SERIES') : kind === 'book' ? t('BOOK') : t('FILM'))
export const mediumLabel = (m: Medium) => (m === 'movie' ? t('films') : m === 'series' ? t('series') : t('books'))
export const typeIcon = (t: string) => (t === 'series' ? 'series' : t === 'book' ? 'book' : 'film') as 'series' | 'book' | 'film'

export const shortDate = (iso: string) => {
  const d = new Date(iso + 'T00:00') // local midnight, so the day never shifts
  return isNaN(+d) ? iso : d.toLocaleDateString(locale(), { day: '2-digit', month: 'short' }).toLocaleUpperCase(locale())
}
/** The day where the member is. `toISOString` would give the UTC day, which is yesterday just after midnight in Türkiye. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const shelf = (p: Profile, ids: string[]) => ids.map(id => p.shelf.find(m => m.id === id)).filter(Boolean) as Media[]
export const ticketNo = (n: number) => 'Nº ' + String(n).padStart(3, '0')
