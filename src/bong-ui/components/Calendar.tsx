import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useBong, useT } from '../provider/BongProvider'
import { BongButton } from './Button'
import { BongIcon } from './Icon'
import { BongSegmented } from './Segmented'

export type CalendarView = 'month' | 'week' | 'day' | 'agenda'
export type EventColor = 'brand' | 'success' | 'warning' | 'danger' | 'neutral' | 'purple' | 'teal'

export interface CalendarEvent {
  id: string | number
  title: string
  start: Date
  end: Date
  allDay?: boolean
  color?: EventColor
  location?: string
  /** Không cho kéo / giãn sự kiện này */
  readOnly?: boolean
}

export interface CalendarProps {
  events: CalendarEvent[]
  /** Điều khiển: view + onViewChange. Không truyền = tự quản lý từ defaultView */
  view?: CalendarView
  defaultView?: CalendarView
  onViewChange?: (view: CalendarView) => void
  /** Các chế độ được phép. Mặc định đủ 4 */
  views?: CalendarView[]
  /** Ngày đang xem */
  date?: Date
  defaultDate?: Date
  onDateChange?: (date: Date) => void
  onEventClick?: (event: CalendarEvent) => void
  /** Kéo chọn khoảng trống (tuần / ngày) hoặc bấm ô ngày (tháng) → tạo sự kiện mới */
  onRangeSelect?: (range: { start: Date; end: Date; allDay: boolean }) => void
  /** Kéo thả / kéo giãn sự kiện. Không truyền = không cho kéo */
  onEventChange?: (event: CalendarEvent, next: { start: Date; end: Date }) => void
  /** 0 = Chủ nhật, 1 = Thứ hai (mặc định) */
  weekStartsOn?: 0 | 1
  /** Bước lưới thời gian (phút). Mặc định 30 */
  slotMinutes?: 15 | 30 | 60
  /** Giờ cuộn tới khi mở tuần / ngày. Mặc định 8 */
  scrollToHour?: number
  /** Giờ làm việc được tô sáng, mặc định [8, 17] */
  workHours?: [number, number]
  /** Số ngày hiện trong chế độ lịch trình. Mặc định 14 */
  agendaDays?: number
  height?: number | string
  /** Nội dung tuỳ biến của ô sự kiện */
  renderEvent?: (event: CalendarEvent, view: CalendarView) => ReactNode
  /** Nút thêm ở thanh công cụ (vd “Sự kiện mới”) */
  toolbarEnd?: ReactNode
  className?: string
}

// ─────────── Ngày giờ
const DAY = 86400000
const sod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes())
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const startOfWeek = (d: Date, ws: number) => addDays(sod(d), -((d.getDay() - ws + 7) % 7))
const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes()
const atMinutes = (day: Date, m: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, m)
const overlapsDay = (e: CalendarEvent, day: Date) => e.start < addDays(sod(day), 1) && e.end > sod(day)
const isMultiDay = (e: CalendarEvent) => e.allDay || e.end.getTime() - e.start.getTime() >= DAY || !sameDay(e.start, new Date(e.end.getTime() - 1))
function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const n = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - n)
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / DAY + 1) / 7)
}

const EVENT_CLS: Record<EventColor, string> = {
  // chữ luôn dùng màu chữ chính (đủ tương phản); màu sự kiện nằm ở nền nhạt + viền trái
  brand: 'bg-brand-subtle text-fg border-brand',
  success: 'bg-success-bg text-fg border-success',
  warning: 'bg-warning-bg text-fg border-warning',
  danger: 'bg-danger-bg text-fg border-danger',
  neutral: 'bg-surface-3 text-fg border-fg-3',
  purple: 'bg-[color-mix(in_srgb,#8764b8_16%,var(--bong-bg))] text-fg border-[#8764b8]',
  teal: 'bg-[color-mix(in_srgb,#038387_16%,var(--bong-bg))] text-fg border-[#038387]',
}

/** Xếp cột cho các sự kiện chồng giờ trong một ngày */
function layoutDay(events: CalendarEvent[], day: Date) {
  const items = events
    .map((e) => {
      const s = Math.max(0, e.start < sod(day) ? 0 : minutesOf(e.start))
      const en = e.end >= addDays(sod(day), 1) ? 1440 : Math.max(s + 15, minutesOf(e.end))
      return { e, s, en, col: 0, cols: 1 }
    })
    .sort((a, b) => a.s - b.s || b.en - a.en)
  let cluster: typeof items = []
  let clusterEnd = -1
  const flush = () => {
    const ends: number[] = []
    for (const it of cluster) {
      let c = ends.findIndex((x) => x <= it.s)
      if (c === -1) c = ends.length
      ends[c] = it.en
      it.col = c
    }
    cluster.forEach((it) => (it.cols = ends.length))
    cluster = []
  }
  for (const it of items) {
    if (it.s >= clusterEnd && cluster.length) flush()
    cluster.push(it)
    clusterEnd = Math.max(clusterEnd, it.en)
  }
  if (cluster.length) flush()
  return items
}

/**
 * Lịch sự kiện kiểu Outlook: tháng / tuần / ngày / lịch trình. Kéo trên lưới giờ để tạo sự kiện, kéo thả để dời,
 * kéo cạnh dưới để đổi giờ kết thúc. Bàn phím ở chế độ tháng: mũi tên chuyển ngày, Enter tạo sự kiện, PageUp / PageDown đổi tháng.
 */
export function BongCalendar({
  events, view: viewProp, defaultView = 'week', onViewChange, views = ['month', 'week', 'day', 'agenda'], date: dateProp, defaultDate, onDateChange,
  onEventClick, onRangeSelect, onEventChange, weekStartsOn = 1, slotMinutes = 30, scrollToHour = 8, workHours = [8, 17], agendaDays = 14,
  height = 640, renderEvent, toolbarEnd, className,
}: CalendarProps) {
  const t = useT()
  const { locale } = useBong() as { locale?: string }
  const loc = locale ?? 'vi-VN'
  const [innerView, setInnerView] = useState<CalendarView>(defaultView)
  const view = viewProp ?? innerView
  const [innerDate, setInnerDate] = useState(() => defaultDate ?? new Date())
  const date = dateProp ?? innerDate
  const setView = (v: CalendarView) => (setInnerView(v), onViewChange?.(v))
  const setDate = (d: Date) => (setInnerDate(d), onDateChange?.(d))
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  const fmt = (o: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat(loc, o).format(d)
  const hm = (d: Date) => fmt({ hour: '2-digit', minute: '2-digit', hour12: false }, d)

  const step = (dir: number) => {
    if (view === 'month') setDate(new Date(date.getFullYear(), date.getMonth() + dir, 1))
    else setDate(addDays(date, dir * (view === 'week' ? 7 : view === 'agenda' ? agendaDays : 1)))
  }
  const days = useMemo(() => {
    if (view === 'day') return [sod(date)]
    const s = startOfWeek(date, weekStartsOn)
    return Array.from({ length: 7 }, (_, i) => addDays(s, i))
  }, [view, date.getTime(), weekStartsOn])

  const title =
    view === 'month' ? fmt({ month: 'long', year: 'numeric' }, date)
    : view === 'day' ? fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, date)
    : view === 'week' ? `${fmt({ day: 'numeric', month: 'short' }, days[0])} – ${fmt({ day: 'numeric', month: 'short', year: 'numeric' }, days[6])}`
    : `${fmt({ day: 'numeric', month: 'short' }, date)} – ${fmt({ day: 'numeric', month: 'short', year: 'numeric' }, addDays(date, agendaDays - 1))}`

  const label = (v: CalendarView) => ({ month: t('calMonth'), week: t('calWeek'), day: t('calDay'), agenda: t('calAgenda') })[v]
  const evTime = (e: CalendarEvent) => (e.allDay ? t('allDay') : `${hm(e.start)} – ${hm(e.end)}`)
  const evLabel = (e: CalendarEvent) => `${e.title}, ${e.allDay ? t('allDay') : `${fmt({ weekday: 'long', day: 'numeric', month: 'numeric' }, e.start)} ${hm(e.start)} – ${hm(e.end)}`}${e.location ? ', ' + e.location : ''}`

  return (
    <section aria-label={t('calendar')} className={cn('flex flex-col overflow-hidden rounded-md border border-stroke-2 bg-surface', className)} style={{ height }}>
      {/* Thanh công cụ */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stroke-2 px-3 py-2">
        <BongButton size="small" onClick={() => setDate(new Date())}>{t('today')}</BongButton>
        <div className="flex">
          <BongButton size="small" appearance="subtle" icon="chevron-left" aria-label={t('navPrev')} onClick={() => step(-1)} />
          <BongButton size="small" appearance="subtle" icon="chevron-right" aria-label={t('navNext')} onClick={() => step(1)} />
        </div>
        <h2 aria-live="polite" className="m-0 text-400 font-semibold first-letter:uppercase">{title}</h2>
        {view === 'week' && <span className="text-200 text-fg-3">{t('weekNum', isoWeek(days[0]))}</span>}
        <span className="flex-1" />
        {toolbarEnd}
        {views.length > 1 && <BongSegmented size="small" aria-label={t('calView')} value={view} onChange={(v) => setView(v as CalendarView)} options={views.map((v) => ({ label: label(v), value: v }))} />}
      </div>

      {view === 'month' && (
        <MonthView
          date={date} events={events} weekStartsOn={weekStartsOn} fmt={fmt} now={now} t={t} renderEvent={renderEvent} evTime={evTime} evLabel={evLabel}
          onEventClick={onEventClick} onRangeSelect={onRangeSelect} onDateChange={setDate} onShowDay={(d) => { setDate(d); setView(views.includes('day') ? 'day' : view) }}
        />
      )}
      {(view === 'week' || view === 'day') && (
        <TimeGrid
          days={days} events={events} now={now} fmt={fmt} hm={hm} t={t} slotMinutes={slotMinutes} scrollToHour={scrollToHour} workHours={workHours}
          renderEvent={renderEvent} view={view} evLabel={evLabel} onEventClick={onEventClick} onRangeSelect={onRangeSelect} onEventChange={onEventChange}
          onDayClick={views.includes('day') && view === 'week' ? (d) => { setDate(d); setView('day') } : undefined}
        />
      )}
      {view === 'agenda' && <Agenda start={sod(date)} days={agendaDays} events={events} fmt={fmt} evTime={evTime} now={now} t={t} onEventClick={onEventClick} renderEvent={renderEvent} />}
    </section>
  )
}

type Fmt = (o: Intl.DateTimeFormatOptions, d: Date) => string
type T = ReturnType<typeof useT>

function EventChip({ e, onClick, children, className, style, label, ...rest }: { e: CalendarEvent; onClick?: () => void; children: ReactNode; className?: string; style?: React.CSSProperties; label: string } & Record<string, unknown>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('flex min-w-0 cursor-pointer items-start gap-1 overflow-hidden rounded-sm border-0 border-s-[3px] px-1.5 text-start font-sans text-200 outline-none hover:brightness-95 focus-visible:z-20 focus-visible:ring-fluent', EVENT_CLS[e.color ?? 'brand'], className)}
      style={style}
      {...rest}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden className="contents">{children}</span>
    </button>
  )
}

// ═══════════════ Tháng
function MonthView({ date, events, weekStartsOn, fmt, now, t, renderEvent, evTime, evLabel, onEventClick, onRangeSelect, onDateChange, onShowDay }: {
  date: Date; events: CalendarEvent[]; weekStartsOn: number; fmt: Fmt; now: Date; t: T; renderEvent?: CalendarProps['renderEvent']
  evTime: (e: CalendarEvent) => string; evLabel: (e: CalendarEvent) => string
  onEventClick?: (e: CalendarEvent) => void; onRangeSelect?: CalendarProps['onRangeSelect']; onDateChange: (d: Date) => void; onShowDay: (d: Date) => void
}) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1)
  const start = startOfWeek(first, weekStartsOn)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7))
  const grid = useRef<HTMLDivElement>(null)
  const [maxPerCell, setMax] = useState(3)
  useLayoutEffect(() => {
    const el = grid.current
    if (!el) return
    const ro = new ResizeObserver(() => setMax(Math.max(1, Math.floor((el.clientHeight / 6 - 28) / 22))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const byDay = (d: Date) =>
    events.filter((e) => overlapsDay(e, d)).sort((a, b) => Number(!!b.allDay || isMultiDay(b)) - Number(!!a.allDay || isMultiDay(a)) || a.start.getTime() - b.start.getTime())

  const focusCell = (d: Date) => {
    if (d.getMonth() !== date.getMonth()) onDateChange(d)
    else onDateChange(d)
    requestAnimationFrame(() => (grid.current?.querySelector(`[data-date="${d.toDateString()}"]`) as HTMLElement | null)?.focus())
  }
  const weekdayNames = cells.slice(0, 7).map((d) => fmt({ weekday: 'short' }, d))

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid grid-cols-7 border-b border-stroke-2" aria-hidden>
        {weekdayNames.map((n, i) => <div key={i} className="px-2 py-1 text-200 font-semibold text-fg-3 first-letter:uppercase">{n}</div>)}
      </div>
      <div ref={grid} role="grid" aria-label={fmt({ month: 'long', year: 'numeric' }, date)} className="grid min-h-0 flex-1 grid-rows-6">
        {weeks.map((wk, wi) => (
          <div key={wi} role="row" className="grid min-h-0 grid-cols-7 border-b border-stroke-3 last:border-b-0">
            {wk.map((d) => {
              const list = byDay(d)
              const out = d.getMonth() !== date.getMonth()
              const isToday = sameDay(d, now)
              const focused = sameDay(d, date)
              const shown = list.length > maxPerCell ? list.slice(0, maxPerCell - 1) : list
              const more = list.length - shown.length
              return (
                <div
                  key={d.toDateString()}
                  role="gridcell"
                  data-date={d.toDateString()}
                  tabIndex={focused ? 0 : -1}
                  aria-selected={focused}
                  onDoubleClick={() => onRangeSelect?.({ start: sod(d), end: addDays(sod(d), 1), allDay: true })}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return
                    const m: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
                    if (e.key in m) (e.preventDefault(), focusCell(addDays(d, m[e.key])))
                    else if (e.key === 'PageUp' || e.key === 'PageDown') (e.preventDefault(), focusCell(new Date(d.getFullYear(), d.getMonth() + (e.key === 'PageUp' ? -1 : 1), Math.min(d.getDate(), 28))))
                    else if (e.key === 'Home') (e.preventDefault(), focusCell(addDays(d, -((d.getDay() - 1 + 7) % 7))))
                    else if (e.key === 'Enter' && onRangeSelect) (e.preventDefault(), onRangeSelect({ start: sod(d), end: addDays(sod(d), 1), allDay: true }))
                  }}
                  className={cn('relative flex min-h-0 min-w-0 flex-col gap-0.5 overflow-hidden border-e border-stroke-3 p-1 outline-none last:border-e-0 focus-visible:ring-fluent focus-visible:ring-inset', out && 'bg-surface-2')}
                >
                  <span className="sr-only">{fmt({ weekday: 'long', day: 'numeric', month: 'long' }, d)}{list.length ? ', ' + t('eventsOn', '', list.length).replace(/^:\s*/, '') : ''}</span>
                  <span aria-hidden className={cn('grid size-6 place-items-center self-start rounded-full text-200', isToday ? 'bg-brand font-semibold text-fg-on-brand' : out ? 'text-fg-4' : 'text-fg-2', d.getDate() === 1 && !isToday && 'w-auto px-1 font-semibold')}>
                    {d.getDate() === 1 ? fmt({ day: 'numeric', month: 'short' }, d) : d.getDate()}
                  </span>
                  {shown.map((e) => (
                    <EventChip key={String(e.id)} e={e} label={evLabel(e)} onClick={() => onEventClick?.(e)} className={cn('h-5 shrink-0 items-center', !(e.allDay || isMultiDay(e)) && 'border-s-0 bg-transparent text-fg hover:bg-hover')}>
                      {renderEvent ? renderEvent(e, 'month') : (
                        <>
                          {!(e.allDay || isMultiDay(e)) && <span className={cn('size-2 shrink-0 self-center rounded-full border-2', EVENT_CLS[e.color ?? 'brand'])} />}
                          {!(e.allDay || isMultiDay(e)) && <span className="shrink-0 text-fg-3 tabular-nums">{evTime(e).split(' –')[0]}</span>}
                          <span className="truncate font-semibold">{e.title}</span>
                        </>
                      )}
                    </EventChip>
                  ))}
                  {more > 0 && (
                    <button type="button" onClick={() => onShowDay(d)} className="cursor-pointer self-start rounded-sm border-0 bg-transparent px-1.5 font-sans text-200 font-semibold text-fg-2 outline-none hover:bg-hover focus-visible:ring-fluent">
                      <span aria-hidden>{t('moreEvents', more)}</span>
                      <span className="sr-only">{t('moreEventsLabel', more, fmt({ day: 'numeric', month: 'long' }, d))}</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

// ═══════════════ Tuần / ngày
function TimeGrid({ days, events, now, fmt, hm, t, slotMinutes, scrollToHour, workHours, renderEvent, view, evLabel, onEventClick, onRangeSelect, onEventChange, onDayClick }: {
  days: Date[]; events: CalendarEvent[]; now: Date; fmt: Fmt; hm: (d: Date) => string; t: T; slotMinutes: number; scrollToHour: number; workHours: [number, number]
  renderEvent?: CalendarProps['renderEvent']; view: CalendarView; evLabel: (e: CalendarEvent) => string
  onEventClick?: (e: CalendarEvent) => void; onRangeSelect?: CalendarProps['onRangeSelect']; onEventChange?: CalendarProps['onEventChange']; onDayClick?: (d: Date) => void
}) {
  const HOUR = 48
  const PX_MIN = HOUR / 60
  const scroller = useRef<HTMLDivElement>(null)
  const cols = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scrollToHour * HOUR - 8
  }, [view])

  const allDay = events.filter((e) => days.some((d) => overlapsDay(e, d)) && isMultiDay(e))
  const timed = (d: Date) => events.filter((e) => !isMultiDay(e) && overlapsDay(e, d))

  // Kéo chọn khoảng trống / kéo thả / kéo giãn
  type Drag =
    | { kind: 'select'; day: number; a: number; b: number }
    | { kind: 'move'; e: CalendarEvent; dur: number; offset: number; day: number; m: number; moved: boolean; x: number; y: number }
    | { kind: 'resize'; e: CalendarEvent; day: number; m: number }
  const [drag, setDrag] = useState<Drag | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const snap = (m: number) => Math.max(0, Math.min(1440, Math.round(m / slotMinutes) * slotMinutes))
  const pointAt = (clientX: number, clientY: number) => {
    const r = cols.current!.getBoundingClientRect()
    const day = Math.max(0, Math.min(days.length - 1, Math.floor(((clientX - r.left) / r.width) * days.length)))
    return { day, m: (clientY - r.top) / PX_MIN }
  }
  const begin = (d: Drag) => {
    dragRef.current = d
    setDrag(d)
    const move = (e: PointerEvent) => {
      const cur = dragRef.current
      if (!cur) return
      const p = pointAt(e.clientX, e.clientY)
      let next: Drag
      if (cur.kind === 'select') next = { ...cur, b: snap(p.m) }
      else if (cur.kind === 'move') {
        const moved = cur.moved || Math.abs(e.clientX - cur.x) + Math.abs(e.clientY - cur.y) > 5
        next = { ...cur, moved, day: p.day, m: snap(p.m - cur.offset) }
      } else next = { ...cur, m: Math.max(snap(p.m), minutesOf(cur.e.start) + slotMinutes) }
      dragRef.current = next
      setDrag(next)
    }
    const stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('keydown', esc)
    }
    const up = () => {
      stop()
      const cur = dragRef.current
      dragRef.current = null
      setDrag(null)
      if (!cur) return
      if (cur.kind === 'select') {
        const lo = Math.min(cur.a, cur.b)
        const hi = Math.max(cur.a, cur.b)
        onRangeSelect?.({ start: atMinutes(days[cur.day], lo), end: atMinutes(days[cur.day], hi === lo ? lo + slotMinutes : hi), allDay: false })
      } else if (cur.kind === 'move') {
        if (!cur.moved) return onEventClick?.(cur.e)
        const st = atMinutes(days[cur.day], Math.min(cur.m, 1440 - cur.dur))
        onEventChange?.(cur.e, { start: st, end: new Date(st.getTime() + cur.dur * 60000) })
      } else onEventChange?.(cur.e, { start: cur.e.start, end: atMinutes(sod(cur.e.start), cur.m) })
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      stop()
      dragRef.current = null
      setDrag(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', esc)
  }

  const nowM = minutesOf(now)
  const gutter = 'w-14 shrink-0'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Tiêu đề ngày */}
      <div className="flex border-b border-stroke-2 pe-[var(--bong-scrollbar,0px)]">
        <div className={gutter} />
        <div className="grid flex-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0,1fr))` }}>
          {days.map((d) => {
            const today = sameDay(d, now)
            const head = (
              <>
                <span className="text-200 text-fg-3 first-letter:uppercase">{fmt({ weekday: 'short' }, d)}</span>
                <span className={cn('grid size-8 place-items-center rounded-full text-500', today ? 'bg-brand font-semibold text-fg-on-brand' : 'text-fg')}>{d.getDate()}</span>
              </>
            )
            return onDayClick ? (
              <button key={d.toDateString()} type="button" onClick={() => onDayClick(d)} title={fmt({ weekday: 'long', day: 'numeric', month: 'long' }, d)} aria-current={today ? 'date' : undefined} className="flex cursor-pointer items-center gap-1.5 border-0 border-s border-stroke-3 bg-transparent px-2 py-1 font-sans outline-none hover:bg-hover focus-visible:ring-fluent focus-visible:ring-inset">{head}</button>
            ) : (
              <div key={d.toDateString()} aria-current={today ? 'date' : undefined} className="flex items-center gap-1.5 border-s border-stroke-3 px-2 py-1">{head}</div>
            )
          })}
        </div>
      </div>
      {/* Hàng cả ngày */}
      {allDay.length > 0 && (
        <div className="flex border-b border-stroke-2">
          <div className={cn(gutter, 'px-1 py-1 text-end text-100 text-fg-3')}>{t('allDay')}</div>
          <div className="relative grid flex-1 gap-0.5 py-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0,1fr))` }}>
            {allDay.map((e) => {
              const s = Math.max(0, days.findIndex((d) => overlapsDay(e, d)))
              let n = 0
              days.forEach((d) => overlapsDay(e, d) && n++)
              return (
                <EventChip key={String(e.id)} e={e} label={evLabel(e)} onClick={() => onEventClick?.(e)} className="mx-0.5 h-5 items-center" style={{ gridColumn: `${s + 1} / span ${n}` }}>
                  {renderEvent ? renderEvent(e, view) : <span className="truncate font-semibold">{e.title}</span>}
                </EventChip>
              )
            })}
          </div>
        </div>
      )}
      {/* Lưới giờ */}
      <div ref={scroller} className="bong-scroll relative min-h-0 flex-1 overflow-y-auto">
        <div className="relative flex" style={{ height: 24 * HOUR }}>
          <div className={cn(gutter, 'relative')} aria-hidden>
            {Array.from({ length: 23 }, (_, h) => (
              <span key={h} className="absolute right-2 -translate-y-1/2 text-100 text-fg-3 tabular-nums" style={{ top: (h + 1) * HOUR }}>{String(h + 1).padStart(2, '0')}:00</span>
            ))}
          </div>
          <div ref={cols} className="relative grid flex-1" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0,1fr))` }}>
            {days.map((d, di) => {
              const items = layoutDay(timed(d), d)
              const today = sameDay(d, now)
              return (
                <div
                  key={d.toDateString()}
                  className={cn('relative border-s border-stroke-3', onRangeSelect && 'cursor-cell')}
                  style={{
                    background: `linear-gradient(to bottom, transparent ${workHours[0] * HOUR}px, color-mix(in srgb, var(--bong-brand) 3%, transparent) ${workHours[0] * HOUR}px ${workHours[1] * HOUR}px, transparent ${workHours[1] * HOUR}px), repeating-linear-gradient(to bottom, var(--bong-stroke-3) 0 1px, transparent 1px ${HOUR / 2}px, var(--bong-stroke-3) ${HOUR / 2}px ${HOUR / 2 + 1}px, transparent ${HOUR / 2 + 1}px ${HOUR}px)`,
                  }}
                  onPointerDown={(e) => {
                    if (!onRangeSelect || e.button !== 0 || (e.target as HTMLElement).closest('button')) return
                    e.preventDefault()
                    const p = pointAt(e.clientX, e.clientY)
                    const a = Math.floor(p.m / slotMinutes) * slotMinutes
                    begin({ kind: 'select', day: di, a, b: a + slotMinutes })
                  }}
                >
                  {items.map(({ e, s, en, col, cols: nCols }) => {
                    const dragging = drag && drag.kind !== 'select' && drag.e.id === e.id && (drag.kind === 'resize' || drag.moved)
                    const canDrag = !!onEventChange && !e.readOnly
                    return (
                      <EventChip
                        key={String(e.id)}
                        e={e}
                        label={evLabel(e)}
                        data-event-id={e.id}
                        onClick={onEventChange ? undefined : () => onEventClick?.(e)}
                        onKeyDown={onEventChange ? (ev: React.KeyboardEvent) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), onEventClick?.(e)) : undefined}
                        onPointerDown={canDrag ? (ev: React.PointerEvent) => {
                          if (ev.button !== 0) return
                          ev.preventDefault()
                          ev.stopPropagation()
                          ;(ev.currentTarget as HTMLElement).focus()
                          const p = pointAt(ev.clientX, ev.clientY)
                          begin({ kind: 'move', e, dur: (e.end.getTime() - e.start.getTime()) / 60000, offset: p.m - s, day: di, m: s, moved: false, x: ev.clientX, y: ev.clientY })
                        } : onEventChange ? undefined : undefined}
                        className={cn('absolute flex-col gap-0 py-0.5 shadow-2', dragging && 'opacity-40', canDrag && 'cursor-grab touch-none')}
                        style={{ top: s * PX_MIN + 1, height: Math.max(18, (en - s) * PX_MIN - 2), left: `calc(${(col / nCols) * 100}% + 2px)`, width: `calc(${100 / nCols}% - 4px)` }}
                      >
                        {renderEvent ? renderEvent(e, view) : (
                          <>
                            <span className="w-full truncate font-semibold">{e.title}</span>
                            {(en - s) * PX_MIN > 34 && <span className="w-full truncate text-fg-2 tabular-nums">{hm(e.start)} – {hm(e.end)}{e.location ? ` · ${e.location}` : ''}</span>}
                          </>
                        )}
                        {canDrag && (
                          <span
                            aria-hidden
                            className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize"
                            onPointerDown={(ev) => {
                              ev.preventDefault()
                              ev.stopPropagation()
                              begin({ kind: 'resize', e, day: di, m: en })
                            }}
                          />
                        )}
                      </EventChip>
                    )
                  })}
                  {/* Bản xem trước khi kéo */}
                  {drag?.kind === 'select' && drag.day === di && (
                    <div className="pointer-events-none absolute inset-x-1 rounded-sm border-2 border-brand bg-brand-subtle/70 px-1 text-200 font-semibold text-brand-fg" style={{ top: Math.min(drag.a, drag.b) * PX_MIN, height: Math.max(slotMinutes, Math.abs(drag.b - drag.a)) * PX_MIN }}>
                      {hm(atMinutes(d, Math.min(drag.a, drag.b)))} – {hm(atMinutes(d, Math.max(drag.a, drag.b, Math.min(drag.a, drag.b) + slotMinutes)))}
                    </div>
                  )}
                  {drag?.kind === 'move' && drag.moved && drag.day === di && (
                    <div className={cn('pointer-events-none absolute inset-x-1 z-30 rounded-sm border-s-[3px] px-1.5 py-0.5 text-200 shadow-16', EVENT_CLS[drag.e.color ?? 'brand'])} style={{ top: drag.m * PX_MIN, height: drag.dur * PX_MIN }}>
                      <div className="truncate font-semibold">{drag.e.title}</div>
                      <div className="tabular-nums">{hm(atMinutes(d, drag.m))} – {hm(atMinutes(d, drag.m + drag.dur))}</div>
                    </div>
                  )}
                  {drag?.kind === 'resize' && drag.day === di && (
                    <div className="pointer-events-none absolute inset-x-1 z-30 rounded-sm border-2 border-dashed border-brand" style={{ top: minutesOf(drag.e.start) * PX_MIN, height: (drag.m - minutesOf(drag.e.start)) * PX_MIN }}>
                      <span className="absolute right-1 bottom-0.5 rounded bg-brand px-1 text-100 text-fg-on-brand tabular-nums">{hm(atMinutes(d, drag.m))}</span>
                    </div>
                  )}
                  {today && (
                    <div aria-hidden className="pointer-events-none absolute inset-x-0 z-20 h-0.5 bg-danger" style={{ top: nowM * PX_MIN }}>
                      <span className="absolute -top-1 -left-1 size-2.5 rounded-full bg-danger" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

// ═══════════════ Lịch trình
function Agenda({ start, days, events, fmt, evTime, now, t, onEventClick, renderEvent }: {
  start: Date; days: number; events: CalendarEvent[]; fmt: Fmt; evTime: (e: CalendarEvent) => string; now: Date; t: T
  onEventClick?: (e: CalendarEvent) => void; renderEvent?: CalendarProps['renderEvent']
}) {
  const list = Array.from({ length: days }, (_, i) => addDays(start, i))
    .map((d) => ({ d, items: events.filter((e) => overlapsDay(e, d)).sort((a, b) => Number(!!b.allDay) - Number(!!a.allDay) || a.start.getTime() - b.start.getTime()) }))
    .filter((g) => g.items.length)
  if (!list.length) return <div className="grid flex-1 place-items-center text-300 text-fg-3">{t('noEvents')}</div>
  return (
    <div className="bong-scroll min-h-0 flex-1 overflow-y-auto">
      {list.map(({ d, items }) => (
        <div key={d.toDateString()} className="flex gap-4 border-b border-stroke-3 px-4 py-3 last:border-b-0">
          <div className={cn('w-28 shrink-0', sameDay(d, now) && 'text-brand-fg')}>
            <div className="text-600 leading-none font-semibold">{d.getDate()}</div>
            <div className="text-200 text-fg-3 first-letter:uppercase">{fmt({ weekday: 'long', month: 'short' }, d)}</div>
          </div>
          <ul className="m-0 flex flex-1 list-none flex-col gap-1 p-0">
            {items.map((e) => (
              <li key={String(e.id)}>
                <button type="button" onClick={() => onEventClick?.(e)} className="flex w-full cursor-pointer items-center gap-3 rounded-md border-0 bg-transparent px-2 py-1.5 text-start font-sans text-300 text-fg outline-none hover:bg-hover focus-visible:ring-fluent">
                  <span className={cn('h-8 w-1 shrink-0 rounded-full border-s-4', EVENT_CLS[e.color ?? 'brand'])} />
                  <span className="w-28 shrink-0 text-200 text-fg-3 tabular-nums">{evTime(e)}</span>
                  {renderEvent ? renderEvent(e, 'agenda') : (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{e.title}</span>
                      {e.location && <span className="flex items-center gap-1 text-200 text-fg-3"><BongIcon name="location" size={12} />{e.location}</span>}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
