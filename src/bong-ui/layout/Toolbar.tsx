import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { BongDivider } from '../components/Divider'
import { cn } from '../components/tv'

export interface ToolbarProps {
  /** Tên đọc cho trình đọc màn hình (bắt buộc với a11y) */
  label: string
  size?: 'small' | 'medium'
  /** Nền + kẻ dưới như ribbon / thanh lệnh */
  appearance?: 'transparent' | 'bar'
  wrap?: boolean
  className?: string
  children?: ReactNode
}

const ITEMS = 'button:not(:disabled), [role=button]:not([aria-disabled=true]), a[href]'

/** Thanh lệnh (role=toolbar): ← → Home End di chuyển giữa các nút; Tab ra khỏi thanh trong 1 lần */
export function BongToolbar({ label, size = 'medium', appearance = 'transparent', wrap, className, children }: ToolbarProps) {
  const el = useRef<HTMLDivElement>(null)
  const items = () => Array.from(el.current?.querySelectorAll<HTMLElement>(ITEMS) ?? []).filter((x) => x.closest('[role=toolbar]') === el.current && x.offsetParent !== null)
  // roving tabindex: chỉ 1 nút nằm trong thứ tự Tab
  const sync = (active?: HTMLElement) => {
    const list = items()
    const cur = active ?? list.find((x) => x.tabIndex === 0) ?? list[0]
    list.forEach((x) => {
      const want = x === cur ? 0 : -1
      if (x.tabIndex !== want) x.tabIndex = want
    })
    // nút đang vô hiệu: không nằm trong thứ tự Tab (Base UI vẫn giữ tabindex=0 trên nút disabled)
    el.current?.querySelectorAll<HTMLElement>('button:disabled').forEach((x) => x.tabIndex !== -1 && (x.tabIndex = -1))
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = items()
    const i = list.indexOf(document.activeElement as HTMLElement)
    if (i < 0) return
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
    const next = { ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: list.length - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    const target = list[(next + list.length) % list.length]
    sync(target)
    target.focus()
  }
  return (
    <div
      ref={(n) => {
        el.current = n
        if (!n) return
        queueMicrotask(() => sync())
        // nút (vd. shadcn / Base UI) có thể tự đặt lại tabindex khi render lại → giữ roving tabindex
        const mo = new MutationObserver(() => sync())
        mo.observe(n, { subtree: true, childList: true, attributes: true, attributeFilter: ['tabindex', 'disabled'] })
        return () => mo.disconnect()
      }}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      onFocus={(e) => items().includes(e.target as HTMLElement) && sync(e.target as HTMLElement)}
      className={cn(
        // nút trong thanh lệnh co theo nội dung (bỏ min-width 96px của Button)
        'box-border flex items-center font-sans [&_button]:min-w-0',
        size === 'small' ? 'min-h-8 gap-0.5' : 'min-h-10 gap-1',
        wrap ? 'flex-wrap' : 'overflow-x-auto bong-scroll',
        appearance === 'bar' && 'border-b border-stroke-2 bg-surface px-2',
        className,
      )}
    >
      {children}
    </div>
  )
}

/** Vạch ngăn nhóm lệnh */
export function BongToolbarDivider() {
  return <BongDivider vertical className="mx-1 h-5 self-center" />
}

/** Nhóm lệnh liên quan (role=group) */
export function BongToolbarGroup({ label, children, className }: { label?: string; children: ReactNode; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('flex items-center gap-0.5', className)}>
      {children}
    </div>
  )
}
