// InlandEmp Noir tokens — the same palette and type roles as the web app (frontend/src/noir.css).
export const C = {
  bg: '#0B0B0B',
  surface: '#161616',
  surface2: '#202020',
  board: '#121212',
  line: '#ffffff1f',
  lineStrong: '#ffffff3d',
  text: '#F2F0EA',
  soft: '#D6D3CC',
  muted: '#A19E97',
  lime: '#D4FF3A',
  rec: '#FF5A36',
  amber: '#FFC94D',
  danger: '#FF9A80',
} as const

/** Font family keys registered in the root layout. */
export const F = {
  display: 'Display', // Bricolage Grotesque ExtraBold, condensed (75% width) — the web's font-stretch: 75%
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodyBold: 'DMSans_700Bold',
  bodyBlack: 'DMSans_800ExtraBold',
  mono: 'JetBrainsMono_400Regular',
  monoBold: 'JetBrainsMono_700Bold',
} as const

export const AVATAR = [C.lime, C.rec, C.amber] as const
export const avatarColor = (name: string) => AVATAR[(name.charCodeAt(0) || 0) % 3]

export const space = { page: 20, gap: 16 } as const
