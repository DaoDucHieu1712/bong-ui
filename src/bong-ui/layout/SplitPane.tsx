import { useT } from '../provider/BongProvider'
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { cn } from '../components/tv'

export interface SplitPaneProps {
  /** horizontal: 2 vùng cạnh nhau (thanh chia dọc) · vertical: trên / dưới */
  direction?: 'horizontal' | 'vertical'
  /** Kích thước vùng cố định (px) — điều khiển */
  size?: number
  defaultSize?: number
  onSizeChange?: (px: number) => void
  /** Vùng giữ kích thước cố định; vùng kia co giãn */
  primary?: 'first' | 'second'
  min?: number
  max?: number
  /** Kích thước tối thiểu của vùng co giãn */
  minFlexible?: number
  /** Enter / bấm đúp thanh chia để thu gọn vùng cố định về 0 */
  collapsible?: boolean
  /** Nhớ kích thước vào localStorage */
  storageKey?: string
  separatorLabel?: string
  className?: string
  style?: CSSProperties
  children: [ReactNode, ReactNode]
}

const STEP = 16
const BIG_STEP = 64
const read = (k?: string) => {
  if (!k) return undefined
  try {
    const v = Number(localStorage.getItem(`bong-split:${k}`))
    return Number.isFinite(v) && v >= 0 ? v : undefined
  } catch {
    return undefined
  }
}

/** Chia 2 vùng có thanh kéo đổi kích thước (danh sách | khung đọc kiểu Outlook) — chuột, cảm ứng và bàn phím */
export function BongSplitPane({
  direction = 'horizontal', size, defaultSize = 320, onSizeChange, primary = 'first', min = 120, max, minFlexible = 160, collapsible, storageKey,
  separatorLabel: separatorLabelProp, className, style, children,
}: SplitPaneProps) {
  const tr = useT()
  const separatorLabel = separatorLabelProp ?? tr('resizeRegion')
  const root = useRef<HTMLDivElement>(null)
  const paneId = useId()
  const [inner, setInner] = useState(() => read(storageKey) ?? defaultSize)
  const cur = size ?? inner
  const restore = useRef(cur || defaultSize)
  const [dragging, setDragging] = useState(false)
  const horizontal = direction === 'horizontal'

  const limit = () => {
    const measured = root.current ? (horizontal ? root.current.clientWidth : root.current.clientHeight) : 0
    // 0 = chưa layout / đang ẩn (tab ẩn, display:none) → không giới hạn, tránh ép về min và ghi đè kích thước đã lưu
    const total = measured > 0 ? measured : Infinity
    return Math.max(min, Math.min(max ?? Infinity, total - minFlexible - 1))
  }
  const set = (v: number, allowZero = false) => {
    const hi = limit()
    const next = Math.round(allowZero && v <= 0 ? 0 : Math.max(min, Math.min(hi, v)))
    if (next > 0) restore.current = next
    if (size === undefined) setInner(next)
    onSizeChange?.(next)
    if (storageKey) try { localStorage.setItem(`bong-split:${storageKey}`, String(next)) } catch { /* bỏ qua */ }
  }
  // Khung co lại: vùng cố định tự co bằng CSS (flex-shrink), vùng co giãn giữ ≥ minFlexible.
  // Không ghi lại size khi khung tạm hẹp → kích thước người dùng chọn được giữ nguyên.

  const sign = primary === 'first' ? 1 : -1
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    const start = horizontal ? e.clientX : e.clientY
    const from = cur
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    setDragging(true)
    const move = (ev: globalThis.PointerEvent) => set(from + sign * ((horizontal ? ev.clientX : ev.clientY) - start) * (document.dir === 'rtl' && horizontal ? -1 : 1))
    const up = () => {
      setDragging(false)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
  }
  const toggleCollapse = () => collapsible && (cur > 0 ? set(0, true) : set(restore.current))
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? BIG_STEP : STEP
    const dec = horizontal ? 'ArrowLeft' : 'ArrowUp'
    const inc = horizontal ? 'ArrowRight' : 'ArrowDown'
    let handled = true
    if (e.key === dec) set(cur - sign * step)
    else if (e.key === inc) set(cur + sign * step)
    else if (e.key === 'Home') set(primary === 'first' ? min : limit())
    else if (e.key === 'End') set(primary === 'first' ? limit() : min)
    else if (e.key === 'Enter' && collapsible) toggleCollapse()
    else handled = false
    if (handled) e.preventDefault()
  }

  const fixed = (
    <div id={paneId} key="fixed" tabIndex={0} className="relative min-h-0 min-w-0 overflow-auto bong-scroll outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--bong-focus)]" style={{ flex: `0 1 ${cur}px`, visibility: cur === 0 ? 'hidden' : undefined }}>
      {primary === 'first' ? children[0] : children[1]}
    </div>
  )
  const flexible = (
    <div key="flex" className="relative min-h-0 min-w-0 flex-1 overflow-auto bong-scroll" style={horizontal ? { minWidth: minFlexible } : { minHeight: minFlexible }}>
      {primary === 'first' ? children[1] : children[0]}
    </div>
  )
  const sep = (
    <div
      key="sep"
      role="separator"
      tabIndex={0}
      aria-label={separatorLabel}
      aria-controls={paneId}
      aria-orientation={horizontal ? 'vertical' : 'horizontal'}
      aria-valuenow={cur}
      aria-valuemin={collapsible ? 0 : min}
      aria-valuemax={Number.isFinite(limit()) ? limit() : undefined}
      data-dragging={dragging || undefined}
      onPointerDown={onPointerDown}
      onDoubleClick={toggleCollapse}
      onKeyDown={onKeyDown}
      className={cn(
        'group/sep relative z-[1] shrink-0 bg-stroke-2 outline-none touch-none',
        horizontal ? 'w-px cursor-col-resize' : 'h-px cursor-row-resize',
        // vùng bắt chuột rộng hơn nét kẻ
        "before:absolute before:content-['']",
        horizontal ? 'before:inset-y-0 before:-inset-x-1' : 'before:inset-x-0 before:-inset-y-1',
        // vạch nổi khi hover / kéo / focus
        "after:pointer-events-none after:absolute after:bg-brand after:opacity-0 after:transition-opacity after:content-[''] hover:after:opacity-100 focus-visible:after:opacity-100 data-dragging:after:opacity-100",
        horizontal ? 'after:inset-y-0 after:-inset-x-px' : 'after:inset-x-0 after:-inset-y-px',
      )}
    />
  )
  return (
    <div ref={root} data-bong-split={direction} className={cn('flex min-h-0 min-w-0 overflow-hidden', horizontal ? 'flex-row' : 'flex-col', dragging && 'select-none', className)} style={style}>
      {primary === 'first' ? [fixed, sep, flexible] : [flexible, sep, fixed]}
    </div>
  )
}
