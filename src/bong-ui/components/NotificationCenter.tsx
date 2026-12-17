import { useMemo, useState, type ReactNode } from 'react'
import { useBong } from '../provider/BongProvider'
import { BongButton } from './Button'
import { BongIcon } from './Icon'
import { BongPopover } from './Popover'
import { BongSegmented } from './Segmented'
import { cn } from './tv'

export interface NotificationItem {
  id: string
  title: ReactNode
  body?: ReactNode
  at: Date
  read?: boolean
  intent?: 'info' | 'success' | 'warning' | 'error'
  /** Mở hồ sơ liên quan */
  onOpen?: () => void
}
export interface NotificationCenterProps {
  items: NotificationItem[]
  onMarkRead: (ids: string[]) => void
  onOpenItem?: (item: NotificationItem) => void
  /** Chân panel (vd. liên kết “Xem tất cả”) */
  footer?: ReactNode
  now?: Date
}
const ICON = { info: ['info', 'text-brand-fg bg-brand-subtle'], success: ['success', 'text-success bg-success-bg'], warning: ['warning', 'text-warning bg-warning-bg'], error: ['error', 'text-danger bg-danger-bg'] } as const

/** Chuông thông báo: số chưa đọc trên nút, panel lọc Tất cả / Chưa đọc, đánh dấu đã đọc từng cái hoặc tất cả */
export function BongNotificationCenter({ items, onMarkRead, onOpenItem, footer, now = new Date() }: NotificationCenterProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const [tab, setTab] = useState<'all' | 'unread'>('all')
  const unread = items.filter((i) => !i.read)
  const list = useMemo(() => [...(tab === 'unread' ? unread : items)].sort((a, b) => b.at.getTime() - a.at.getTime()), [items, tab, unread])
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const rel = (d: Date) => {
    const m = Math.round((d.getTime() - now.getTime()) / 60000)
    return Math.abs(m) < 60 ? rtf.format(m, 'minute') : Math.abs(m) < 1440 ? rtf.format(Math.round(m / 60), 'hour') : rtf.format(Math.round(m / 1440), 'day')
  }
  const label = en ? `Notifications, ${unread.length} unread` : `Thông báo, ${unread.length} chưa đọc`
  return (
    <BongPopover
      placement="bottom-end"
      width={380}
      trapFocus
      className="p-0"
      trigger={
        <button type="button" aria-label={label} className="relative grid size-8 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-inherit hover:bg-hover focus-visible:ring-fluent">
          <BongIcon name="mail" size={20} />
          {unread.length > 0 && (
            <span aria-hidden className="absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-fg-on-brand ring-2 ring-surface">
              {unread.length > 99 ? '99+' : unread.length}
            </span>
          )}
        </button>
      }
    >
      <div className="flex flex-col">
        <div className="flex items-center gap-2 border-b border-stroke-2 px-4 py-3">
          <h3 className="m-0 flex-1 text-400 font-semibold">{en ? 'Notifications' : 'Thông báo'}</h3>
          <BongButton size="small" appearance="transparent" disabled={!unread.length} onClick={() => onMarkRead(unread.map((i) => i.id))}>{en ? 'Mark all read' : 'Đánh dấu đã đọc hết'}</BongButton>
        </div>
        <div className="px-4 pt-2">
          <BongSegmented size="small" aria-label={en ? 'Filter' : 'Lọc'} value={tab} onChange={setTab} options={[{ label: en ? 'All' : 'Tất cả', value: 'all' }, { label: `${en ? 'Unread' : 'Chưa đọc'} (${unread.length})`, value: 'unread' }]} />
        </div>
        <ul className="bong-scroll m-0 flex max-h-96 list-none flex-col overflow-y-auto p-2" aria-live="polite">
          {!list.length && <li className="p-6 text-center text-300 text-fg-3">{tab === 'unread' ? (en ? "You're all caught up" : 'Bạn đã đọc hết thông báo') : en ? 'No notifications' : 'Chưa có thông báo'}</li>}
          {list.map((n) => {
            const [ic, tone] = ICON[n.intent ?? 'info']
            return (
              <li key={n.id} className={cn('group relative flex gap-3 rounded-md p-2 hover:bg-hover', !n.read && 'bg-brand-subtle/40')}>
                <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-full', tone)}><BongIcon name={ic} size={16} /></span>
                <button
                  type="button"
                  onClick={() => (!n.read && onMarkRead([n.id]), n.onOpen?.(), onOpenItem?.(n))}
                  className="flex min-w-0 flex-1 cursor-pointer flex-col border-0 bg-transparent p-0 text-start font-sans text-inherit focus-visible:ring-fluent"
                >
                  <span className={cn('text-300', !n.read && 'font-semibold')}>
                    {!n.read && <span className="sr-only">{en ? 'Unread: ' : 'Chưa đọc: '}</span>}
                    {n.title}
                  </span>
                  {n.body && <span className="text-200 text-fg-2">{n.body}</span>}
                  <time dateTime={n.at.toISOString()} title={n.at.toLocaleString(locale)} className="text-200 text-fg-3">{rel(n.at)}</time>
                </button>
                {!n.read && (
                  <button type="button" aria-label={en ? 'Mark as read' : 'Đánh dấu đã đọc'} onClick={() => onMarkRead([n.id])} className="grid size-6 shrink-0 cursor-pointer place-items-center self-center rounded-full border-0 bg-transparent p-0 hover:bg-hover focus-visible:ring-fluent">
                    <span className="size-2.5 rounded-full bg-brand" aria-hidden />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        {footer && <div className="border-t border-stroke-2 px-4 py-2 text-300">{footer}</div>}
      </div>
    </BongPopover>
  )
}
