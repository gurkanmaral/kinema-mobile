import { memo } from 'react'
import Svg, { Path, Rect, SvgXml } from 'react-native-svg'
import { C } from '@/lib/theme'

// Same 24px icon set as the web app (frontend/src/icons.tsx), rendered with react-native-svg.
const PATHS = {
  "home": "<path d=\"M3.5 10.5 12 3.5l8.5 7\"/><path d=\"M5.5 9v10.5H10v-5.5h4v5.5h4.5V9\"/>",
  "browse": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"m15.5 8.5-2 5-5 2 2-5z\"/>",
  "activity": "<path d=\"M3 12h4l2.5-6 5 12 2.5-6h4\"/>",
  "members": "<circle cx=\"9\" cy=\"8.5\" r=\"3.5\"/><path d=\"M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5\"/><path d=\"M15.5 5.3a3.5 3.5 0 0 1 0 6.4\"/><path d=\"M17.5 14.8c1.8.6 3 2.2 3.5 4.7\"/>",
  "together": "<circle cx=\"9\" cy=\"12\" r=\"6\"/><circle cx=\"15\" cy=\"12\" r=\"6\"/>",
  "search": "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m15.5 15.5 5 5\"/>",
  "back": "<path d=\"M19.5 12h-15M10 6.5 4.5 12l5.5 5.5\"/>",
  "close": "<path d=\"M6.5 6.5l11 11M17.5 6.5l-11 11\"/>",
  "more": "<circle cx=\"5.5\" cy=\"12\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"18.5\" cy=\"12\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/>",
  "log": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"4\"/><path d=\"M12 8.5v7M8.5 12h7\"/>",
  "add": "<path d=\"M12 5v14M5 12h14\"/>",
  "edit": "<path d=\"M15 5l4 4L8.5 19.5h-4v-4z\"/><path d=\"m13 7 4 4\"/>",
  "share": "<path d=\"M12 3.5v11M8 7.5l4-4 4 4\"/><path d=\"M5 12.5v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6\"/>",
  "filter": "<path d=\"M4 7h10M18 7h2M4 17h2M10 17h10\"/><circle cx=\"16\" cy=\"7\" r=\"2\"/><circle cx=\"8\" cy=\"17\" r=\"2\"/>",
  "follow": "<circle cx=\"10\" cy=\"8.5\" r=\"3.5\"/><path d=\"M3.5 19.5c.6-3.3 3.2-5 6.5-5 1.6 0 3 .4 4.1 1.2\"/><path d=\"M18.5 14v6M15.5 17h6\"/>",
  "following": "<circle cx=\"10\" cy=\"8.5\" r=\"3.5\"/><path d=\"M3.5 19.5c.6-3.3 3.2-5 6.5-5 1.6 0 3 .4 4.1 1.2\"/><path d=\"m15.5 17.5 2 2 3.5-4\"/>",
  "sign-in": "<path d=\"M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14\"/><path d=\"M9.5 8l4 4-4 4M13.5 12H4\"/>",
  "check":"<path d=\"m5 12.5 4.5 4.5L19 7.5\"/>",
  "sign-out": "<path d=\"M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10\"/><path d=\"M15 8l4 4-4 4M19 12H9.5\"/>",
  "film": "<rect x=\"4\" y=\"3.5\" width=\"16\" height=\"17\" rx=\"2\"/><path d=\"M8 3.5v17M16 3.5v17M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4\"/>",
  "series": "<rect x=\"3\" y=\"6.5\" width=\"18\" height=\"13\" rx=\"2.5\"/><path d=\"m8.5 2.5 3.5 4 3.5-4\"/>",
  "book": "<path d=\"M4.5 19V5.5a2 2 0 0 1 2-2h13V17h-13a2 2 0 0 0-2 2 2 2 0 0 0 2 2h13\"/>",
  "diary": "<rect x=\"5\" y=\"3.5\" width=\"14\" height=\"17\" rx=\"2\"/><path d=\"M9 3.5v17M12.5 8.5h3M12.5 12h3\"/>",
  "watched": "<path d=\"M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z\"/><circle cx=\"12\" cy=\"12\" r=\"2.75\"/>",
  "rewatch": "<path d=\"M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9\"/><path d=\"M4.5 4.5V9H9\"/>",
  "calendar": "<rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15.5\" rx=\"2.5\"/><path d=\"M3.5 10h17M8 3v4M16 3v4\"/>",
  "ticket": "<path d=\"M3.5 7.5A1.5 1.5 0 0 1 5 6h14a1.5 1.5 0 0 1 1.5 1.5V10a2 2 0 0 0 0 4v2.5A1.5 1.5 0 0 1 19 18H5a1.5 1.5 0 0 1-1.5-1.5V14a2 2 0 0 0 0-4z\"/><path d=\"M14.5 6v2M14.5 11v2M14.5 16v2\"/>",
  "review": "<path d=\"M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.3A7.5 7.5 0 1 1 20 11.5z\"/>",
  "favorite": "<path d=\"M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z\"/>",
  "favorite-filled": "<path d=\"M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z\" fill=\"currentColor\"/>",
  "watchlist": "<path d=\"M6.5 4.5h11V20L12 16l-5.5 4z\"/>",
  "watchlist-add": "<path d=\"M6.5 4.5h11V20L12 16l-5.5 4z\"/><path d=\"M12 7.5v5M9.5 10h5\"/>",
  "star": "<path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z\"/>",
  "star-filled": "<path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z\" fill=\"currentColor\"/>",
  "star-half": "<path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z\"/><path d=\"M12 3.5v13.4l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z\" fill=\"currentColor\"/>",
  "match": "<path d=\"M11 3.5l1.8 5.2 5.2 1.8-5.2 1.8L11 17.5l-1.8-5.2L4 10.5l5.2-1.8z\"/><path d=\"M18.5 15v5M16 17.5h5\"/>",
  "notifications": "<path d=\"M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z\"/><path d=\"M10 21h4\"/>",
} as const

export type IconName = keyof typeof PATHS

export const Icon = memo(function Icon({ name, size = 20, color = C.text, stroke = 1.75 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const xml = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" color="${color}">${PATHS[name]}</svg>`
  return <SvgXml xml={xml} width={size} height={size} color={color} />
})

/** The InlandEmp "IE" monogram: an I bar and an E whose middle arm is a play button. */
export function Mark({ size = 32, color = C.bg, accent = C.rec }: { size?: number; color?: string; accent?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect x="9" y="12" width="6" height="24" rx="3" fill={color} />
      <Rect x="19" y="12" width="6" height="24" rx="1.5" fill={color} />
      <Rect x="19" y="12" width="19" height="6" rx="1.5" fill={color} />
      <Rect x="19" y="30" width="19" height="6" rx="1.5" fill={color} />
      <Path d="M25 20.5l11 3.5-11 3.5z" fill={accent} stroke={accent} strokeWidth={1.5} strokeLinejoin="round" />
    </Svg>
  )
}
