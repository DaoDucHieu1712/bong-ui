import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react'

// ---------------------------------------------------------------------------
// cx — ghép className (chuỗi / mảng / object điều kiện)
// ---------------------------------------------------------------------------
export type ClassValue = string | number | false | null | undefined | ClassValue[] | Record<string, any>
export function cx(...args: ClassValue[]): string {
  const out: string[] = []
  const walk = (v: ClassValue) => {
    if (!v) return
    if (typeof v === 'string' || typeof v === 'number') out.push(String(v))
    else if (Array.isArray(v)) v.forEach(walk)
    else for (const k in v) if (v[k]) out.push(k)
  }
  args.forEach(walk)
  return out.join(' ')
}

// ---------------------------------------------------------------------------
// useControllable — prop điều khiển (value + onChange) hoặc tự giữ state (defaultValue)
// ---------------------------------------------------------------------------
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState<T>(defaultValue)
  const controlled = value !== undefined
  const current = controlled ? (value as T) : inner
  const ref = useRef(current)
  ref.current = current
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const v = typeof next === 'function' ? (next as (p: T) => T)(ref.current) : next
      if (Object.is(v, ref.current)) return
      ref.current = v
      if (!controlled) setInner(v)
      onChange?.(v)
    },
    [controlled, onChange],
  )
  return [current, set] as const
}

/** Ref luôn trỏ tới giá trị mới nhất (dùng trong listener / callback dài hạn) */
export function useLatest<T>(v: T) {
  const r = useRef(v)
  r.current = v
  return r
}

export const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// ---------------------------------------------------------------------------
// Field context — BongField cung cấp id / trạng thái lỗi cho control con
// ---------------------------------------------------------------------------
export interface FieldContextValue {
  id: string
  invalid: boolean
  describedBy?: string
  /** id của <label> — cho control không phải input gốc (combobox span, textbox contentEditable) dùng aria-labelledby */
  labelId?: string
  size?: 'small' | 'medium' | 'large'
}
export const FieldContext = createContext<FieldContextValue | null>(null)
export const useField = () => useContext(FieldContext)

// ---------------------------------------------------------------------------
// useClickOutside
// ---------------------------------------------------------------------------
export function useClickOutside(
  targets: RefObject<HTMLElement | null>[],
  handler: (e: MouseEvent) => void,
  enabled = true,
) {
  const h = useLatest(handler)
  const t = useLatest(targets)
  useEffect(() => {
    if (!enabled) return
    const listener = (e: MouseEvent) => {
      const path = e.composedPath()
      if (t.current.some((r) => r.current && path.includes(r.current))) return
      h.current(e)
    }
    document.addEventListener('mousedown', listener, true)
    return () => document.removeEventListener('mousedown', listener, true)
  }, [enabled])
}

// ---------------------------------------------------------------------------
// useFloating — định vị popover (portal ra body, position: fixed, tự lật)
// ---------------------------------------------------------------------------
export type Placement = 'bottom-start' | 'bottom' | 'bottom-end' | 'top-start' | 'top' | 'top-end' | 'left' | 'right'
export interface FloatingOptions {
  placement?: Placement
  offset?: number
  /** popover có min-width = chiều rộng trigger */
  matchWidth?: boolean
}

export function useFloating(
  reference: RefObject<HTMLElement | null>,
  floating: RefObject<HTMLElement | null>,
  open: boolean,
  opts: FloatingOptions = {},
) {
  const [style, setStyle] = useState<CSSProperties>({ position: 'fixed', top: 0, left: 0, visibility: 'hidden' })
  const [placement, setPlacement] = useState<Placement>(opts.placement ?? 'bottom-start')
  const o = useLatest(opts)

  const update = useCallback(() => {
    const r = reference.current
    const f = floating.current
    if (!r || !f) return
    const { placement: want = 'bottom-start', offset: off = 4, matchWidth } = o.current
    const rr = r.getBoundingClientRect()
    if (matchWidth) f.style.minWidth = `${rr.width}px`
    const fr = f.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    let [side, align] = want.split('-') as [string, string | undefined]
    if (side === 'bottom' && rr.bottom + off + fr.height > vh && rr.top - off - fr.height > 0) side = 'top'
    else if (side === 'top' && rr.top - off - fr.height < 0 && rr.bottom + off + fr.height < vh) side = 'bottom'
    else if (side === 'right' && rr.right + off + fr.width > vw) side = 'left'
    else if (side === 'left' && rr.left - off - fr.width < 0) side = 'right'
    let top: number
    let left: number
    if (side === 'bottom' || side === 'top') {
      top = side === 'bottom' ? rr.bottom + off : rr.top - off - fr.height
      left = align === 'start' ? rr.left : align === 'end' ? rr.right - fr.width : rr.left + rr.width / 2 - fr.width / 2
    } else {
      left = side === 'right' ? rr.right + off : rr.left - off - fr.width
      top = rr.top + rr.height / 2 - fr.height / 2
    }
    left = Math.max(8, Math.min(left, vw - fr.width - 8))
    top = Math.max(8, Math.min(top, vh - fr.height - 8))
    setStyle({ position: 'fixed', top, left })
    setPlacement((align ? `${side}-${align}` : side) as Placement)
  }, [])

  useIsoLayoutEffect(() => {
    if (!open) {
      setStyle((s) => ({ ...s, visibility: 'hidden' }))
      return
    }
    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [open])

  return { style, placement, update }
}

// ---------------------------------------------------------------------------
// useScrollLock — khoá cuộn body khi mở Dialog / Drawer
// ---------------------------------------------------------------------------
let lockCount = 0
let prevOverflow = ''
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    if (lockCount++ === 0) {
      prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }
    return () => {
      if (--lockCount === 0) document.body.style.overflow = prevOverflow
    }
  }, [active])
}

// ---------------------------------------------------------------------------
// useFocusTrap — giữ Tab trong modal, trả focus khi đóng
// ---------------------------------------------------------------------------
export const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

export function useFocusTrap(container: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return
    const previous = document.activeElement as HTMLElement | null
    const el = container.current
    const target = el?.querySelector<HTMLElement>('[autofocus],[data-autofocus]') ?? el?.querySelector<HTMLElement>(FOCUSABLE) ?? el
    target?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !container.current) return
      const els = Array.from(container.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.offsetParent !== null)
      if (!els.length) return
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus?.({ preventScroll: true })
    }
  }, [active])
}

/** Escape toàn cục khi active */
export function useEscape(active: boolean, handler: () => void) {
  const h = useLatest(handler)
  useEffect(() => {
    if (!active) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && h.current()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [active])
}

export { toast, useToast, useToasts, type ToastItem, type ToastIntent, type ToastOptions } from './toast'
