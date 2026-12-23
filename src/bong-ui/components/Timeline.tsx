import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { BongIcon } from './Icon'
import type { IconName } from './icons'

export interface TimelineItem {
  key?: string | number
  title: ReactNode
  description?: ReactNode
  /** Thời điểm hiển thị (chuỗi đã định dạng hoặc Date) */
  time?: ReactNode | Date
  icon?: IconName
  color?: 'brand' | 'success' | 'warning' | 'danger' | 'neutral'
  /** Mốc đang diễn ra: chấm nhấp nháy */
  active?: boolean
  /** Nội dung thêm (thẻ, nút…) dưới mô tả */
  extra?: ReactNode
}

export interface TimelineProps {
  items: TimelineItem[]
  /** left: thời gian ở dòng phụ · aside: cột thời gian riêng bên trái · alternate: xen kẽ hai bên */
  mode?: 'left' | 'aside' | 'alternate'
  /** Mốc cuối dạng đang chờ (đường nét đứt + nhãn) */
  pending?: ReactNode
  /** Đảo thứ tự (mới nhất lên đầu) */
  reverse?: boolean
  /** Định dạng thời gian khi time là Date */
  formatTime?: (d: Date) => string
  className?: string
}

const DOT: Record<NonNullable<TimelineItem['color']>, string> = {
  brand: 'bg-brand text-fg-on-brand',
  success: 'bg-success text-fg-on-status',
  warning: 'bg-warning text-fg-on-status',
  danger: 'bg-danger text-fg-on-status',
  neutral: 'bg-surface-3 text-fg-2 ring-1 ring-stroke',
}
const defFmt = (d: Date) => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)

/** Dòng thời gian dọc: tiến trình xử lý, lịch sử đơn hàng, các mốc dự án */
export function BongTimeline({ items, mode = 'left', pending, reverse, formatTime = defFmt, className }: TimelineProps) {
  const list = reverse ? [...items].reverse() : items
  const timeOf = (v: TimelineItem['time']) =>
    v instanceof Date ? <time dateTime={v.toISOString()}>{formatTime(v)}</time> : v
  const all: (TimelineItem & { pendingRow?: boolean })[] = pending ? [...list, { title: pending, pendingRow: true, color: 'neutral' }] : list
  return (
    <ol className={cn('m-0 list-none p-0', className)}>
      {all.map((it, i) => {
        const last = i === all.length - 1
        const dot = (
          <span className="relative flex w-6 shrink-0 flex-col items-center">
            <span
              className={cn(
                'relative z-10 mt-0.5 grid place-items-center rounded-full',
                it.icon ? 'size-6' : 'mt-1.5 size-3',
                it.pendingRow ? 'border-2 border-dashed border-stroke bg-surface' : DOT[it.color ?? 'brand'],
              )}
            >
              {it.icon && <BongIcon name={it.icon} size={14} strokeWidth={2} />}
              {it.active && <span aria-hidden className={cn('absolute inset-0 animate-ping rounded-full opacity-60', DOT[it.color ?? 'brand'])} />}
            </span>
            {!last && <span aria-hidden className={cn('mt-1 w-0.5 flex-1', all[i + 1]?.pendingRow ? 'border-s-2 border-dashed border-stroke-2' : 'bg-stroke-2')} />}
          </span>
        )
        const body = (
          <div className={cn('min-w-0 pb-5', last && 'pb-0')}>
            <div className={cn('text-300 font-semibold', it.pendingRow ? 'text-fg-3' : 'text-fg')}>{it.title}</div>
            {mode === 'left' && it.time && <div className="text-200 text-fg-3">{timeOf(it.time)}</div>}
            {it.description && <div className="mt-0.5 text-300 text-fg-2">{it.description}</div>}
            {it.extra && <div className="mt-2">{it.extra}</div>}
          </div>
        )
        if (mode === 'aside')
          return (
            <li key={it.key ?? i} aria-current={it.active ? 'step' : undefined} className="flex gap-3">
              <div className="w-32 shrink-0 pt-0.5 text-end text-200 text-fg-3 tabular-nums">{timeOf(it.time)}</div>
              {dot}
              {body}
            </li>
          )
        if (mode === 'alternate') {
          const right = i % 2 === 0
          return (
            <li key={it.key ?? i} aria-current={it.active ? 'step' : undefined} className="grid grid-cols-[1fr_auto_1fr] gap-3">
              <div className={cn('min-w-0 pt-0.5', right ? 'text-end text-200 text-fg-3 tabular-nums' : 'text-end')}>{right ? timeOf(it.time) : <div className="[&>div]:items-end">{body}</div>}</div>
              {dot}
              <div className={cn('min-w-0 pt-0.5', !right && 'text-200 text-fg-3 tabular-nums')}>{right ? body : timeOf(it.time)}</div>
            </li>
          )
        }
        return (
          <li key={it.key ?? i} aria-current={it.active ? 'step' : undefined} className="flex gap-3">
            {dot}
            {body}
          </li>
        )
      })}
    </ol>
  )
}
