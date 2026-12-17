import { useSyncExternalStore } from 'react'

/** Thang khoảng cách Fluent 2 (px). Dùng tên thay vì số để bố cục nhất quán. */
export const SPACE = {
  none: 0,
  xxs: 2,
  xs: 4,
  sNudge: 6,
  s: 8,
  mNudge: 10,
  m: 12,
  l: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const
export type Space = keyof typeof SPACE
/** Tên khoảng cách hoặc số px */
export type SpaceValue = Space | number

/** Breakpoint (min-width, px) — theo cỡ cửa sổ Fluent: sm điện thoại ngang, md tablet, lg laptop, xl màn rộng */
export const BREAKPOINTS = { sm: 640, md: 1024, lg: 1366, xl: 1920 } as const
export type Breakpoint = 'base' | keyof typeof BREAKPOINTS
const ORDER: Breakpoint[] = ['base', 'sm', 'md', 'lg', 'xl']

/** Giá trị đổi theo breakpoint: `3` hoặc `{ base: 1, md: 2, lg: 4 }` (mobile-first) */
export type Responsive<T> = T | Partial<Record<Breakpoint, T>>

export const isResponsiveObject = <T,>(v: Responsive<T>): v is Partial<Record<Breakpoint, T>> =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).every((k) => (ORDER as string[]).includes(k))

/** Lấy giá trị theo breakpoint hiện tại (lấy mốc gần nhất ≤ bp) */
export function resolveResponsive<T>(v: Responsive<T> | undefined, bp: Breakpoint): T | undefined {
  if (v === undefined || !isResponsiveObject(v)) return v as T | undefined
  for (let i = ORDER.indexOf(bp); i >= 0; i--) {
    const x = v[ORDER[i]]
    if (x !== undefined) return x
  }
  return undefined
}

export const spacePx = (v: SpaceValue | undefined) => (v === undefined ? undefined : typeof v === 'number' ? v : SPACE[v])

/** Breakpoint đang áp dụng cho một độ rộng */
export const breakpointOf = (width: number): Breakpoint => {
  let bp: Breakpoint = 'base'
  for (const k of ORDER.slice(1) as (keyof typeof BREAKPOINTS)[]) if (width >= BREAKPOINTS[k]) bp = k
  return bp
}

// ── store dùng chung: 1 listener resize cho mọi component
const listeners = new Set<() => void>()
let current: Breakpoint = typeof window === 'undefined' ? 'lg' : breakpointOf(window.innerWidth)
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    const next = breakpointOf(window.innerWidth)
    if (next !== current) {
      current = next
      listeners.forEach((l) => l())
    }
  })
}
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l))

/** Breakpoint hiện tại của cửa sổ; chỉ render lại khi đổi mốc */
export function useBreakpoint(): Breakpoint {
  return useSyncExternalStore(subscribe, () => current, () => 'lg')
}
/** true khi cửa sổ ≥ breakpoint (vd `useBreakpointUp('md')`) */
export function useBreakpointUp(bp: Exclude<Breakpoint, 'base'>): boolean {
  return ORDER.indexOf(useBreakpoint()) >= ORDER.indexOf(bp)
}
/** Giá trị responsive đã resolve theo cửa sổ */
export function useResponsive<T>(v: Responsive<T> | undefined): T | undefined {
  const bp = useBreakpoint()
  return resolveResponsive(v, bp)
}

/** Bỏ key undefined khỏi style — tránh longhand rỗng (rowGap) xoá shorthand (gap) */
export const definedStyle = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T
