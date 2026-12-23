import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'

export interface VirtualListHandle {
  scrollToIndex(index: number, align?: 'start' | 'center' | 'end' | 'auto'): void
  scrollToTop(): void
}

export interface VirtualListProps<T> {
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  /** Chiều cao cố định mỗi dòng (nhanh nhất), hoặc ước lượng khi dòng cao khác nhau (đo thật sau khi vẽ) */
  itemHeight: number
  /** Dòng cao khác nhau: bật đo chiều cao thật */
  variableHeight?: boolean
  /** Chiều cao khung cuộn */
  height: number | string
  /** Số dòng vẽ thêm ngoài khung để cuộn mượt. Mặc định 6 */
  overscan?: number
  getKey?: (item: T, index: number) => string | number
  /** Gần cuối danh sách (cuộn vô hạn): tải thêm */
  onEndReached?: () => void
  /** Cách đáy bao nhiêu px thì gọi onEndReached. Mặc định 200 */
  endThreshold?: number
  /** Nội dung cuối danh sách (đang tải…) */
  footer?: ReactNode
  /** Nhãn danh sách cho trình đọc màn hình */
  label?: string
  className?: string
  ref?: Ref<VirtualListHandle>
}

/**
 * Danh sách ảo: chỉ vẽ các dòng đang thấy — mượt với 10.000–1.000.000 dòng. Hỗ trợ dòng cao khác nhau (tự đo),
 * cuộn vô hạn, cuộn tới dòng. Mỗi dòng có aria-setsize / aria-posinset để trình đọc màn hình biết tổng số.
 */
export function BongVirtualList<T>({ items, renderItem, itemHeight, variableHeight, height, overscan = 6, getKey, onEndReached, endThreshold = 200, footer, label, className, ref }: VirtualListProps<T>) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  const [scroll, setScroll] = useState(0)
  const [viewH, setViewH] = useState(typeof height === 'number' ? height : 400)
  const sizes = useRef(new Map<number, number>())
  const [, bump] = useState(0)
  const endFired = useRef(false)

  // vị trí bắt đầu mỗi dòng (cộng dồn) — tính lại khi số dòng / chiều cao đo thay đổi
  const offsetOf = useCallback((i: number) => {
    if (!variableHeight) return i * itemHeight
    let y = 0
    for (let k = 0; k < i; k++) y += sizes.current.get(k) ?? itemHeight
    return y
  }, [variableHeight, itemHeight])
  const sizeOf = (i: number) => (variableHeight ? sizes.current.get(i) ?? itemHeight : itemHeight)
  const total = variableHeight ? offsetOf(items.length) : items.length * itemHeight

  let start = 0
  let end = 0
  if (!variableHeight) {
    start = Math.max(0, Math.floor(scroll / itemHeight) - overscan)
    end = Math.min(items.length, Math.ceil((scroll + viewH) / itemHeight) + overscan)
  } else {
    let y = 0
    let i = 0
    while (i < items.length && y + sizeOf(i) < scroll) (y += sizeOf(i)), i++
    start = Math.max(0, i - overscan)
    let y2 = y
    let j = i
    while (j < items.length && y2 < scroll + viewH) (y2 += sizeOf(j)), j++
    end = Math.min(items.length, j + overscan)
  }

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setViewH(el.clientHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // đo chiều cao thật khi dòng cao khác nhau
  const measure = useRef<ResizeObserver | null>(null)
  useEffect(() => {
    if (!variableHeight) return
    measure.current = new ResizeObserver((entries) => {
      let changed = false
      for (const e of entries) {
        const i = Number((e.target as HTMLElement).dataset.index)
        const h = (e.target as HTMLElement).offsetHeight
        if (sizes.current.get(i) !== h) (sizes.current.set(i, h), (changed = true))
      }
      if (changed) bump((n) => n + 1)
    })
    return () => measure.current?.disconnect()
  }, [variableHeight])

  useEffect(() => {
    endFired.current = false
  }, [items.length])

  useImperativeHandle(ref, () => ({
    scrollToIndex: (i, align = 'auto') => {
      const el = box.current
      if (!el) return
      const top = offsetOf(i)
      const h = sizeOf(i)
      let y = top
      if (align === 'center') y = top - (el.clientHeight - h) / 2
      else if (align === 'end') y = top - el.clientHeight + h
      else if (align === 'auto') {
        if (top >= el.scrollTop && top + h <= el.scrollTop + el.clientHeight) return
        y = top < el.scrollTop ? top : top - el.clientHeight + h
      }
      el.scrollTo({ top: Math.max(0, y) })
    },
    scrollToTop: () => box.current?.scrollTo({ top: 0 }),
  }))

  const rows: ReactNode[] = []
  for (let i = start; i < end; i++) {
    rows.push(
      <div
        key={getKey ? getKey(items[i], i) : i}
        role="listitem"
        aria-setsize={items.length}
        aria-posinset={i + 1}
        data-index={i}
        ref={variableHeight ? (el) => { if (el) measure.current?.observe(el) } : undefined}
        className="absolute inset-x-0"
        style={{ top: offsetOf(i), height: variableHeight ? undefined : itemHeight }}
      >
        {renderItem(items[i], i)}
      </div>,
    )
  }

  return (
    <div
      ref={box}
      tabIndex={0}
      role="list"
      aria-label={label ?? t('listOf', items.length.toLocaleString())}
      className={cn('bong-scroll relative overflow-y-auto outline-none focus-visible:ring-fluent', className)}
      style={{ height }}
      onScroll={(e) => {
        const el = e.currentTarget
        setScroll(el.scrollTop)
        if (onEndReached && !endFired.current && el.scrollTop + el.clientHeight >= el.scrollHeight - endThreshold) {
          endFired.current = true
          onEndReached()
        }
      }}
    >
      <div className="relative" style={{ height: total }}>{rows}</div>
      {footer}
    </div>
  )
}
