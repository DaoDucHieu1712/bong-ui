import { useMemo, useState, type ReactNode } from 'react'
import { BongAvatar } from '../components/Avatar'
import { BongButton } from '../components/Button'
import { BongIcon } from '../components/Icon'
import { BongSearchBox } from '../components/SearchBox'
import { cn } from '../components/tv'
import { useBong } from '../provider/BongProvider'
import { diffWords, fold, relativeTime, type FieldChange } from './text'

export type AuditAction = 'create' | 'update' | 'delete' | 'status' | 'comment' | 'approve' | 'reject' | (string & {})
export interface AuditEntry {
  id: string
  at: Date
  actor: { id?: string; name: string }
  action: AuditAction
  /** Mô tả ngắn thay cho nhãn mặc định của action */
  summary?: ReactNode
  changes?: FieldChange[]
  /** Ghi chú / lý do (vd. lý do từ chối) */
  note?: string
}
export interface AuditLogProps {
  entries: AuditEntry[]
  /** Định dạng giá trị theo trường (tiền, ngày, mã → tên…) */
  formatValue?: (field: string, value: unknown) => ReactNode
  /** Ô tìm theo người / trường / giá trị */
  searchable?: boolean
  /** Thu gọn khi một lần sửa có nhiều hơn n trường */
  collapseAfter?: number
  now?: Date
  className?: string
}

const ACTION: Record<string, { icon: string; vi: string; en: string; tone: string }> = {
  create: { icon: 'add', vi: 'đã tạo', en: 'created', tone: 'bg-success-bg text-success' },
  update: { icon: 'edit', vi: 'đã cập nhật', en: 'updated', tone: 'bg-brand-subtle text-brand-fg' },
  delete: { icon: 'delete', vi: 'đã xoá', en: 'deleted', tone: 'bg-danger-bg text-danger' },
  status: { icon: 'flag', vi: 'đã đổi trạng thái', en: 'changed status', tone: 'bg-warning-bg text-warning' },
  comment: { icon: 'mail', vi: 'đã bình luận', en: 'commented', tone: 'bg-surface-3 text-fg-2' },
  approve: { icon: 'checkmark', vi: 'đã phê duyệt', en: 'approved', tone: 'bg-success-bg text-success' },
  reject: { icon: 'dismiss', vi: 'đã từ chối', en: 'rejected', tone: 'bg-danger-bg text-danger' },
}

const defaultFormat = (v: unknown, locale: string): string => {
  if (v === null || v === undefined || v === '') return '∅'
  if (v instanceof Date) return v.toLocaleDateString(locale)
  if (typeof v === 'number') return v.toLocaleString(locale)
  if (typeof v === 'boolean') return v ? '✓' : '✗'
  if (Array.isArray(v)) return v.join(', ')
  return String(v)
}

/** Lịch sử thay đổi / nhật ký kiểm toán: theo ngày, ai — làm gì — trường nào từ → thành, văn bản dài so từng từ */
export function BongAuditLog({ entries, formatValue, searchable = true, collapseAfter = 4, now, className }: AuditLogProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Set<string>>(new Set())
  const fmt = (field: string, v: unknown): ReactNode => formatValue?.(field, v) ?? defaultFormat(v, locale)
  const shown = useMemo(() => {
    const f = fold(q.trim())
    const list = [...entries].sort((a, b) => b.at.getTime() - a.at.getTime())
    if (!f) return list
    return list.filter((e) =>
      fold([e.actor.name, e.note ?? '', typeof e.summary === 'string' ? e.summary : '', ...(e.changes ?? []).flatMap((c) => [c.label ?? c.field, defaultFormat(c.from, locale), defaultFormat(c.to, locale)])].join(' ')).includes(f),
    )
  }, [entries, q, locale])
  const groups = useMemo(() => {
    const m = new Map<string, AuditEntry[]>()
    for (const e of shown) {
      const k = e.at.toLocaleDateString(locale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
      m.set(k, [...(m.get(k) ?? []), e])
    }
    return [...m]
  }, [shown, locale])

  const renderChange = (c: FieldChange) => {
    const label = c.label ?? c.field
    const long = typeof c.from === 'string' && typeof c.to === 'string' && (c.from.length > 60 || c.to.length > 60)
    if (long) {
      return (
        <li key={c.field} className="flex flex-col gap-1">
          <span className="text-200 font-semibold text-fg-2">{label}</span>
          <p className="m-0 rounded bg-surface-2 p-2 text-300 leading-5">
            {diffWords(c.from as string, c.to as string).map((p, i) =>
              p.type === 'same' ? (
                <span key={i}>{p.text}</span>
              ) : p.type === 'del' ? (
                <del key={i} className="bg-danger-bg text-danger"><span className="sr-only">{en ? '[removed: ' : '[bỏ: '}</span>{p.text}<span className="sr-only">]</span></del>
              ) : (
                <ins key={i} className="bg-success-bg text-success no-underline"><span className="sr-only">{en ? '[added: ' : '[thêm: '}</span>{p.text}<span className="sr-only">]</span></ins>
              ),
            )}
          </p>
        </li>
      )
    }
    const empty = (v: unknown) => v === null || v === undefined || v === ''
    return (
      <li key={c.field} className="grid grid-cols-[minmax(110px,max-content)_1fr] items-baseline gap-x-3 text-300">
        <span className="text-200 font-semibold text-fg-2">{label}</span>
        <span className="flex flex-wrap items-center gap-1.5">
          {!empty(c.from) && (
            <>
              <del className="text-fg-3 decoration-fg-3"><span className="sr-only">{en ? 'from ' : 'từ '}</span>{fmt(c.field, c.from)}</del>
              <BongIcon name="chevron-right" size={12} className="text-fg-3 rtl:rotate-180" aria-hidden />
            </>
          )}
          <ins className="font-semibold text-fg no-underline"><span className="sr-only">{empty(c.from) ? (en ? 'set to ' : 'đặt là ') : en ? 'to ' : 'thành '}</span>{fmt(c.field, c.to)}</ins>
        </span>
      </li>
    )
  }

  return (
    <div className={cn('flex flex-col gap-4 font-sans text-fg', className)}>
      {searchable && <BongSearchBox value={q} onChange={setQ} placeholder={en ? 'Search person, field, value…' : 'Tìm người, trường, giá trị…'} aria-label={en ? 'Search history' : 'Tìm trong lịch sử'} className="max-w-80" />}
      {!groups.length && <p className="m-0 text-300 text-fg-3">{en ? 'No matching changes.' : 'Không có thay đổi phù hợp.'}</p>}
      {groups.map(([day, list]) => (
        <section key={day} aria-label={day} className="flex flex-col gap-2">
          <h4 className="m-0 text-200 font-semibold text-fg-3 first-letter:uppercase">{day}</h4>
          <ol className="m-0 flex list-none flex-col p-0">
            {list.map((e, i) => {
              const a = ACTION[e.action] ?? { icon: 'info', vi: e.action, en: e.action, tone: 'bg-surface-3 text-fg-2' }
              const changes = e.changes ?? []
              const isOpen = open.has(e.id) || changes.length <= collapseAfter + 1
              const visible = isOpen ? changes : changes.slice(0, collapseAfter)
              return (
                <li key={e.id} className="relative flex gap-3 pb-4">
                  {i < list.length - 1 && <span aria-hidden className="absolute start-[13px] top-8 bottom-0 w-px bg-stroke-2" />}
                  <span aria-hidden className={cn('relative grid size-7 shrink-0 place-items-center rounded-full', a.tone)}>
                    <BongIcon name={a.icon as any} size={14} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
                    <div className="flex flex-wrap items-center gap-x-1.5 text-300">
                      <BongAvatar name={e.actor.name} size={20} />
                      <span className="font-semibold">{e.actor.name}</span>
                      <span className="text-fg-2">{e.summary ?? (en ? a.en : a.vi)}</span>
                      <time dateTime={e.at.toISOString()} title={e.at.toLocaleString(locale)} className="text-200 text-fg-3">
                        · {e.at.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })} ({relativeTime(e.at, locale, now)})
                      </time>
                    </div>
                    {e.note && <blockquote className="m-0 border-s-2 border-stroke px-2 text-300 text-fg-2 italic">{e.note}</blockquote>}
                    {changes.length > 0 && (
                      <ul className="m-0 flex list-none flex-col gap-1.5 rounded-md border border-stroke-2 p-2.5">
                        {visible.map(renderChange)}
                        {changes.length > visible.length || (open.has(e.id) && changes.length > collapseAfter + 1) ? (
                          <li>
                            <BongButton size="small" appearance="transparent" aria-expanded={open.has(e.id)} onClick={() => setOpen((s) => { const n = new Set(s); n.has(e.id) ? n.delete(e.id) : n.add(e.id); return n })}>
                              {open.has(e.id) ? (en ? 'Show less' : 'Thu gọn') : en ? `Show ${changes.length - visible.length} more` : `Xem thêm ${changes.length - visible.length} trường`}
                            </BongButton>
                          </li>
                        ) : null}
                      </ul>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
