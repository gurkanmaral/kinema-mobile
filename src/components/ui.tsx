import { useEffect, useState, type ReactNode } from 'react'
import {
  ActivityIndicator, Animated, Pressable, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native'
import Svg, { Line, Path } from 'react-native-svg'
import * as Haptics from 'expo-haptics'
import { Icon, type IconName } from './Icon'
import { C, F, avatarColor } from '@/lib/theme'
import { locale, t, upperTranslated } from '@/lib/i18n'

export const tap = () => Haptics.selectionAsync().catch(() => {})
export const thud = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})

// ---------- type ----------

/** textTransform turns the Turkish i into I, so our own Turkish text is upper-cased here. Titles are left to textTransform. */
const upper = (c: ReactNode): ReactNode => (typeof c === 'string' ? upperTranslated(c) : c)

/** İ, Ö, Ü and Ğ rise above the tight line box and would be cut off, so Turkish gets taller lines and room on top. */
const capitals = (size: number): TextStyle => (locale() === 'tr-TR' ? { lineHeight: size * 1.08, paddingTop: size * 0.2, marginTop: size * -0.2 } : { lineHeight: size * 0.92 })

export function Display({ children, size = 44, color = C.text, style, lines }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle>; lines?: number }) {
  return (
    <Text numberOfLines={lines} style={[{ fontFamily: F.display, fontSize: size, ...capitals(size), color, textTransform: 'uppercase', letterSpacing: -0.3 }, style]}>
      {upper(children)}
    </Text>
  )
}

/**
 * Outlined display text — the web's `-webkit-text-stroke` style. RN has no text stroke, so we stack
 * eight lime copies nudged around a dark copy; it shares native text layout, so spacing never drifts.
 */
export function OutlineDisplay({ children: text, size = 44, color = C.lime, fill = C.bg, stroke = 1.4 }: { children: string; size?: number; color?: string; fill?: string; stroke?: number }) {
  const base: TextStyle = { fontFamily: F.display, fontSize: size, ...capitals(size), letterSpacing: -0.3, textTransform: 'uppercase' }
  const children = upperTranslated(text)
  const offsets = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={children}>
      {offsets.map(([x, y], i) => (
        <Text key={i} aria-hidden style={[base, { position: 'absolute', left: x * stroke, top: y * stroke, color }]}>{children}</Text>
      ))}
      <Text aria-hidden style={[base, { color: fill }]}>{children}</Text>
    </View>
  )
}

export function Mono({ children, color = C.muted, size = 11, bold = true, style, lines }: { children: ReactNode; color?: string; size?: number; bold?: boolean; style?: StyleProp<TextStyle>; lines?: number }) {
  return <Text numberOfLines={lines} style={[{ fontFamily: bold ? F.monoBold : F.mono, fontSize: size, letterSpacing: size * 0.12, color }, style]}>{children}</Text>
}

export function Body({ children, color = C.soft, size = 15, weight = 'regular', style, lines }: { children: ReactNode; color?: string; size?: number; weight?: 'regular' | 'medium' | 'bold' | 'black'; style?: StyleProp<TextStyle>; lines?: number }) {
  const fontFamily = { regular: F.body, medium: F.bodyMedium, bold: F.bodyBold, black: F.bodyBlack }[weight]
  return <Text numberOfLines={lines} style={[{ fontFamily, fontSize: size, lineHeight: size * 1.45, color }, style]}>{children}</Text>
}

// ---------- signature: blinking REC ----------

export function Rec({ label, color = C.rec }: { label: string; color?: string }) {
  const [o] = useState(() => new Animated.Value(1))
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 0, duration: 1, delay: 799, useNativeDriver: true }),
      Animated.timing(o, { toValue: 1, duration: 1, delay: 799, useNativeDriver: true }),
    ]))
    loop.start()
    return () => loop.stop()
  }, [o])
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Animated.View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color, opacity: o }} />
      <Mono color={color} size={11}>{label}</Mono>
    </View>
  )
}

// ---------- signature: viewfinder corners ----------

export function Corners({ size = 24, color = C.lime, width = 3 }: { size?: number; color?: string; width?: number }) {
  const base: ViewStyle = { position: 'absolute', width: size, height: size, borderColor: color }
  return (
    <>
      <View pointerEvents="none" style={[base, { top: 0, left: 0, borderTopWidth: width, borderLeftWidth: width }]} />
      <View pointerEvents="none" style={[base, { top: 0, right: 0, borderTopWidth: width, borderRightWidth: width }]} />
      <View pointerEvents="none" style={[base, { bottom: 0, left: 0, borderBottomWidth: width, borderLeftWidth: width }]} />
      <View pointerEvents="none" style={[base, { bottom: 0, right: 0, borderBottomWidth: width, borderRightWidth: width }]} />
    </>
  )
}

// ---------- signature: ticket with side notches ----------

const ticketPath = (w: number, h: number, n: number) =>
  `M0 0H${w}V${h / 2 - n}A${n} ${n} 0 0 0 ${w} ${h / 2 + n}V${h}H0V${h / 2 + n}A${n} ${n} 0 0 0 0 ${h / 2 - n}Z`

/** A surface with half-circle notches on both sides, drawn as SVG (RN has no CSS masks). */
export function Ticket({ children, color = C.surface, notch = 12, style, onPress, accessibilityLabel, disabled }: {
  children?: ReactNode; color?: string; notch?: number; style?: StyleProp<ViewStyle>
  onPress?: () => void; accessibilityLabel?: string; disabled?: boolean
}) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  const shape = size.w > 0 && (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={size.w} height={size.h}>
      <Path d={ticketPath(size.w, size.h, notch)} fill={color} />
    </Svg>
  )
  const onLayout = (e: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = e.nativeEvent.layout
    if (width !== size.w || height !== size.h) setSize({ w: width, h: height })
  }
  if (!onPress) return <View onLayout={onLayout} style={style}>{shape}{children}</View>
  // Keep any transform the caller set (e.g. the rotated home stubs) and add the press scale on top.
  const flat = StyleSheet.flatten(style) || {}
  const base = (Array.isArray(flat.transform) ? flat.transform : []) as NonNullable<ViewStyle['transform']> & object[]
  return (
    <Pressable onLayout={onLayout} onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [flat, { opacity: disabled ? 0.45 : 1, transform: [...base, { scale: pressed ? 0.98 : 1 }] as ViewStyle['transform'] }]}>
      {shape}{children}
    </Pressable>
  )
}

export function Dashed({ vertical, color = C.lineStrong, style }: { vertical?: boolean; color?: string; style?: StyleProp<ViewStyle> }) {
  const [len, setLen] = useState(0)
  return (
    <View style={[vertical ? { width: 2, alignSelf: 'stretch' } : { height: 2, alignSelf: 'stretch' }, style]}
      onLayout={e => setLen(vertical ? e.nativeEvent.layout.height : e.nativeEvent.layout.width)}>
      {len > 0 && (
        <Svg width={vertical ? 2 : len} height={vertical ? len : 2}>
          <Line x1={1} y1={1} x2={vertical ? 1 : len} y2={vertical ? len : 1} stroke={color} strokeWidth={2} strokeDasharray="6 5" />
        </Svg>
      )}
    </View>
  )
}

// ---------- buttons ----------

export function TicketButton({ label, icon, onPress, size = 'md', disabled, busy, color = C.lime, textColor = C.bg, style }: {
  label: string; icon?: IconName; onPress: () => void; size?: 'sm' | 'md' | 'lg'; disabled?: boolean; busy?: boolean
  color?: string; textColor?: string; style?: StyleProp<ViewStyle>
}) {
  const h = size === 'lg' ? 56 : size === 'sm' ? 42 : 48
  return (
    <Ticket color={color} notch={size === 'lg' ? 9 : 7} onPress={() => { tap(); onPress() }} disabled={disabled || busy} accessibilityLabel={label}
      style={[{ height: h, paddingHorizontal: size === 'sm' ? 18 : 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }, style]}>
      {busy ? <ActivityIndicator color={textColor} /> : icon ? <Icon name={icon} size={size === 'lg' ? 20 : 18} color={textColor} /> : null}
      <Text style={{ fontFamily: F.bodyBold, fontSize: size === 'lg' ? 16 : 15, color: textColor }}>{label}</Text>
    </Ticket>
  )
}

export function GhostButton({ label, icon, onPress, small, style, iconRight }: { label: string; icon?: IconName; onPress: () => void; small?: boolean; style?: StyleProp<ViewStyle>; iconRight?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress() }} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [{
        minHeight: small ? 40 : 48, paddingHorizontal: small ? 16 : 22, borderRadius: 999, borderWidth: 1.5,
        borderColor: pressed ? C.text : C.lineStrong, backgroundColor: pressed ? '#ffffff0d' : 'transparent',
        flexDirection: iconRight ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      }, style]}>
      {icon && <View style={iconRight ? { transform: [{ scaleX: -1 }] } : undefined}><Icon name={icon} size={small ? 16 : 18} /></View>}
      <Text style={{ fontFamily: F.bodyBold, fontSize: small ? 14 : 15, color: C.text }}>{label}</Text>
    </Pressable>
  )
}

export function IconButton({ name, onPress, label, active, size = 44, color }: { name: IconName; onPress: () => void; label: string; active?: boolean; size?: number; color?: string }) {
  return (
    <Pressable onPress={() => { tap(); onPress() }} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? '#2c2c2c' : C.surface2, borderWidth: active ? 1.5 : 0, borderColor: C.rec })}>
      <Icon name={name} size={size * 0.45} color={color ?? (active ? C.rec : C.text)} />
    </Pressable>
  )
}

export function Chip({ label, icon, active, onPress }: { label: string; icon?: IconName; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress() }} accessibilityRole="button" accessibilityState={{ selected: active }}
      style={{ height: 40, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: active ? C.text : C.lineStrong, backgroundColor: active ? C.text : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {icon && <Icon name={icon} size={15} color={active ? C.bg : C.text} />}
      <Text style={{ fontFamily: F.bodyBold, fontSize: 14, color: active ? C.bg : C.text }}>{label}</Text>
    </Pressable>
  )
}

// ---------- bits ----------

export function Avatar({ name, size = 36, square }: { name: string; size?: number; square?: boolean }) {
  return (
    <View style={{ width: size, height: size, borderRadius: square ? size * 0.27 : size / 2, backgroundColor: avatarColor(name), alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: square ? F.display : F.bodyBlack, fontSize: size * (square ? 0.5 : 0.42), color: C.bg }}>{name[0]?.toUpperCase()}</Text>
    </View>
  )
}

export function Stars({ value, size = 14, color = C.lime }: { value: number; size?: number; color?: string }) {
  const full = Math.floor(value), half = value % 1 >= 0.5 ? 1 : 0, empty = Math.max(0, 5 - full - half)
  return (
    <View accessible accessibilityLabel={t('{0} out of 5 stars', value)} style={{ flexDirection: 'row', gap: 2 }}>
      {Array.from({ length: full }, (_, i) => <Icon key={'f' + i} name="star-filled" size={size} color={color} />)}
      {half ? <Icon name="star-half" size={size} color={color} /> : null}
      {Array.from({ length: empty }, (_, i) => <Icon key={'e' + i} name="star" size={size} color={color} />)}
    </View>
  )
}

/** Tap-to-rate in half steps: the left half of a star gives .5, the right half a full star. */
export function StarInput({ value, onChange, size = 40 }: { value: number; onChange: (v: number) => void; size?: number }) {
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel={t('Rating')} accessibilityValue={{ text: `${value} out of 5` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => onChange(Math.max(0.5, Math.min(5, value + (e.nativeEvent.actionName === 'increment' ? 0.5 : -0.5))))}
      style={{ flexDirection: 'row', gap: 6 }}>
      {[1, 2, 3, 4, 5].map(n => {
        const icon: IconName = value >= n ? 'star-filled' : value >= n - 0.5 ? 'star-half' : 'star'
        return (
          <View key={n} style={{ width: size, height: size }}>
            <Icon name={icon} size={size} color={C.lime} stroke={1.5} />
            <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
              <Pressable style={{ flex: 1 }} onPress={() => { tap(); onChange(n - 0.5) }} />
              <Pressable style={{ flex: 1 }} onPress={() => { tap(); onChange(n) }} />
            </View>
          </View>
        )
      })}
    </View>
  )
}

export function Tag({ label, icon, muted }: { label: string; icon?: IconName; muted?: boolean }) {
  const color = muted ? C.muted : C.lime
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: muted ? C.surface2 : '#d4ff3a1f' }}>
      {icon && <Icon name={icon} size={12} color={color} />}
      <Mono color={color} size={10}>{label}</Mono>
    </View>
  )
}

export function SectionHead({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20 }}>
      <View style={{ flex: 1, gap: 6 }}>
        {eyebrow && <Mono color={C.lime}>{eyebrow}</Mono>}
        <Display size={36}>{title}</Display>
      </View>
      {action}
    </View>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <View style={{ marginHorizontal: 20, padding: 28, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.lineStrong, alignItems: 'center' }}>
      <Body color={C.muted} style={{ textAlign: 'center' }}>{children}</Body>
    </View>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <View accessibilityRole="alert" style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, backgroundColor: '#ff5a3622' }}>
      <Body color={C.danger} size={14}>{children}</Body>
    </View>
  )
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  const [focus, setFocus] = useState(false)
  return (
    <View style={{ gap: 8 }}>
      <Mono size={11}>{label}</Mono>
      <TextInput
        placeholderTextColor={C.muted}
        selectionColor={C.lime}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={[{ height: 54, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1.5, borderColor: focus ? C.lime : C.lineStrong, backgroundColor: C.bg, color: C.text, fontFamily: F.body, fontSize: 16 }, style]}
        {...props}
      />
    </View>
  )
}

export function SearchField({ value, onChangeText, placeholder, autoFocus }: { value: string; onChangeText: (s: string) => void; placeholder: string; autoFocus?: boolean }) {
  const [focus, setFocus] = useState(false)
  return (
    <View style={{ height: 50, borderRadius: 999, backgroundColor: C.surface, borderWidth: 1.5, borderColor: focus ? C.lime : 'transparent', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
      <Icon name="search" size={18} color={C.muted} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted} autoFocus={autoFocus}
        selectionColor={C.lime} returnKeyType="search" clearButtonMode="while-editing" autoCorrect={false}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={{ flex: 1, color: C.text, fontFamily: F.body, fontSize: 16, height: '100%' }} accessibilityLabel={placeholder} />
    </View>
  )
}

export function Press({ children, style, ...props }: PressableProps & { style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable {...props} style={({ pressed }) => [style, { opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      {children}
    </Pressable>
  )
}
