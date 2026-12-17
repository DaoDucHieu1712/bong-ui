import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BongSegmented } from '../components/Segmented'
import { BongTooltip } from '../components/Tooltip'
import { cx } from '../hooks'
import { useBong } from '../provider/BongProvider'
import { dayStart as startOfDay, daysBetween, ganttRange, isLate } from './logic'

export interface GanttTask {
  id: string
  name: string
  start: Date
  end: Date
  /** 0–1 */
  progress?: number
  owner?: string
  group?: string
  /** id các việc phải xong trước */
  dependsOn?: string[]
  /** start = end → mốc (hình thoi) */
  milestone?: boolean
}
export interface GanttProps {
  tasks: GanttTask[]
  unit?: 'day' | 'week' | 'month'
  onUnitChange?: (u: 'day' | 'week' | 'month') => void
  onTaskClick?: (t: GanttTask) => void
  /** Hôm nay (để test / xem lại quá khứ) */
  today?: Date
  /** Cột thông tin bên trái */
  renderInfo?: (t: GanttTask) => ReactNode
  className?: string
}

const DAY_W = { day: 32, week: 12, month: 4 }
const ROW = 36

/** Kế hoạch theo thời gian (Gantt): tiến độ, mốc, phụ thuộc, vạch hôm nay, việc trễ tô đỏ */
export function BongGantt({ tasks, unit: unitProp, onUnitChange, onTaskClick, today = new Date(), renderInfo, className }: GanttProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const [inner, setInner] = useState<'day' | 'week' | 'month'>(unitProp ?? 'week')
  const unit = unitProp ?? inner
  const setUnit = (u: 'day' | 'week' | 'month') => (unitProp === undefined && setInner(u), onUnitChange?.(u))
  const [from, to] = useMemo(() => ganttRange(tasks, unit), [tasks, unit])
  const dw = DAY_W[unit]
  const total = daysBetween(from, to) + 1
  const W = total * dw
  const xOf = (d: Date) => daysBetween(from, d) * dw
  const rows = useMemo(() => {
    const out: ({ kind: 'group'; name: string } | { kind: 'task'; t: GanttTask })[] = []
    const groups = [...new Set(tasks.map((t) => t.group ?? ''))]
    for (const g of groups) {
      if (g) out.push({ kind: 'group', name: g })
      tasks.filter((t) => (t.group ?? '') === g).forEach((t) => out.push({ kind: 'task', t }))
    }
    return out
  }, [tasks])
  const rowOf = (id: string) => rows.findIndex((r) => r.kind === 'task' && r.t.id === id)
  // vạch thang thời gian
  const ticks: { x: number; label: string; major: boolean }[] = []
  for (let i = 0; i < total; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)
    if (unit === 'day') ticks.push({ x: i * dw, label: String(d.getDate()), major: d.getDay() === 1 })
    else if (unit === 'week' && d.getDay() === 1) ticks.push({ x: i * dw, label: `${d.getDate()}/${d.getMonth() + 1}`, major: d.getDate() <= 7 })
    else if (unit === 'month' && d.getDate() === 1) ticks.push({ x: i * dw, label: d.toLocaleDateString(locale, { month: 'short', year: '2-digit' }), major: d.getMonth() % 3 === 0 })
  }
  const tx = xOf(startOfDay(today))
  const scroller = useRef<HTMLDivElement>(null)
  // đưa vạch hôm nay vào tầm nhìn (khoảng 1/3 từ trái) khi mở / đổi thang
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && tx > 0 && tx < W) el.scrollLeft = Math.max(0, tx - el.clientWidth / 3)
  }, [unit]) // eslint-disable-line react-hooks/exhaustive-deps
  const fmtD = (d: Date) => d.toLocaleDateString(locale)
  return (
    <div className={cx('flex flex-col gap-2 font-sans text-fg', className)}>
      <div className="flex items-center gap-3 text-200 text-fg-3">
        <BongSegmented size="small" aria-label={en ? 'Time scale' : 'Thang thời gian'} value={unit} onChange={setUnit} options={[{ label: en ? 'Day' : 'Ngày', value: 'day' }, { label: en ? 'Week' : 'Tuần', value: 'week' }, { label: en ? 'Month' : 'Tháng', value: 'month' }]} />
        <span className="inline-flex items-center gap-1"><span className="h-3 w-0.5 bg-danger" aria-hidden />{en ? 'Today' : 'Hôm nay'}</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-4 rounded-sm bg-danger" aria-hidden />{en ? 'Late' : 'Trễ hạn'}</span>
      </div>
      <div className="flex overflow-hidden rounded-lg border border-stroke-2 bg-surface">
        {/* cột tên việc */}
        <div className="w-64 shrink-0 border-e border-stroke-2" role="list" aria-label={en ? 'Tasks' : 'Danh sách việc'}>
          <div className="flex h-9 items-center border-b border-stroke-2 bg-surface-2 px-3 text-200 font-semibold">{en ? 'Task' : 'Công việc'}</div>
          {rows.map((r, i) =>
            r.kind === 'group' ? (
              <div key={'g' + i} className="flex items-center bg-surface-2 px-3 text-200 font-semibold text-fg-2" style={{ height: ROW }}>{r.name}</div>
            ) : (
              <div key={r.t.id} role="listitem" className="flex flex-col justify-center px-3 leading-4" style={{ height: ROW }}>
                <span className="truncate text-300">{r.t.name}</span>
                {renderInfo ? renderInfo(r.t) : r.t.owner && <span className="truncate text-200 text-fg-3">{r.t.owner}</span>}
              </div>
            ),
          )}
        </div>
        {/* vùng thời gian */}
        <div ref={scroller} className="bong-scroll relative min-w-0 flex-1 overflow-x-auto">
          <div style={{ width: W }} className="relative">
            <div className="relative h-9 border-b border-stroke-2 bg-surface-2">
              {ticks.map((t) => (
                <span key={t.x} className={cx('absolute top-0 bottom-0 flex items-center border-s ps-1 text-200 whitespace-nowrap', t.major ? 'border-stroke text-fg-2' : 'border-stroke-3 text-fg-3')} style={{ left: t.x }}>{t.label}</span>
              ))}
            </div>
            <div className="relative" style={{ height: rows.length * ROW }}>
              {ticks.map((t) => <span key={t.x} aria-hidden className={cx('absolute inset-y-0 border-s', t.major ? 'border-stroke-2' : 'border-stroke-3')} style={{ left: t.x }} />)}
              {rows.map((r, i) => r.kind === 'group' && <div key={'gb' + i} aria-hidden className="absolute inset-x-0 bg-surface-2" style={{ top: i * ROW, height: ROW }} />)}
              {/* phụ thuộc: đường gấp khúc từ cuối việc trước → đầu việc sau */}
              <svg className="pointer-events-none absolute inset-0 overflow-visible" width={W} height={rows.length * ROW} aria-hidden>
                <defs>
                  <marker id="bong-gantt-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M0,0L8,4L0,8Z" fill="var(--bong-fg-3)" />
                  </marker>
                </defs>
                {tasks.flatMap((t) =>
                  (t.dependsOn ?? []).map((dep) => {
                    const a = tasks.find((x) => x.id === dep)
                    if (!a) return null
                    const x1 = xOf(a.end) + dw
                    const y1 = rowOf(a.id) * ROW + ROW / 2
                    const x2 = xOf(t.start)
                    const y2 = rowOf(t.id) * ROW + ROW / 2
                    const mx = Math.max(x1 + 8, Math.min(x2 - 8, x1 + 12))
                    return <path key={dep + t.id} d={`M${x1},${y1}H${mx}V${y2}H${x2 - 2}`} fill="none" stroke="var(--bong-fg-3)" strokeWidth={1.2} markerEnd="url(#bong-gantt-arrow)" />
                  }),
                )}
              </svg>
              {rows.map((r, i) => {
                if (r.kind !== 'task') return null
                const t = r.t
                const late = isLate(t, today)
                const x = xOf(t.start)
                const w = Math.max(dw, (daysBetween(t.start, t.end) + 1) * dw)
                const p = Math.max(0, Math.min(1, t.progress ?? 0))
                const label = `${t.name}: ${fmtD(t.start)} – ${fmtD(t.end)}${t.milestone ? '' : `, ${Math.round(p * 100)}%`}${late ? (en ? ', late' : ', trễ hạn') : ''}${t.owner ? `, ${t.owner}` : ''}`
                return (
                  <BongTooltip key={t.id} content={label}>
                    {t.milestone ? (
                      <button
                        type="button"
                        aria-label={label}
                        onClick={() => onTaskClick?.(t)}
                        className="absolute size-3.5 rotate-45 cursor-pointer border-2 border-surface bg-fg p-0 focus-visible:ring-fluent"
                        style={{ left: x + dw / 2 - 7, top: i * ROW + ROW / 2 - 7 }}
                      />
                    ) : (
                      <button
                        type="button"
                        aria-label={label}
                        onClick={() => onTaskClick?.(t)}
                        className={cx('absolute h-5 cursor-pointer overflow-hidden rounded border-0 p-0 text-start focus-visible:ring-fluent', late ? 'bg-danger-bg' : 'bg-brand-subtle-2')}
                        style={{ left: x, width: w, top: i * ROW + 8 }}
                      >
                        <span aria-hidden className={cx('absolute inset-y-0 start-0', late ? 'bg-danger' : 'bg-brand')} style={{ width: `${p * 100}%` }} />
                        {w > 44 && (
                          <span
                            className={cx('absolute inset-y-0 flex items-center px-1.5 text-200 font-semibold tabular-nums', p > 0.35 ? (late ? 'text-fg-on-status' : 'text-fg-on-brand') : late ? 'text-danger' : 'text-fg')}
                            style={{ insetInlineStart: p > 0.35 ? 0 : `${p * 100}%` }}
                          >
                            {Math.round(p * 100)}%
                          </span>
                        )}
                      </button>
                    )}
                  </BongTooltip>
                )
              })}
              {tx >= 0 && tx <= W && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-danger" style={{ left: tx }} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
