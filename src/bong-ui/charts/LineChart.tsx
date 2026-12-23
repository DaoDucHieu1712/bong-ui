import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { useBong } from '../provider/BongProvider'
import type { ReferenceLine } from './BarChart'
import { ChartFrame, useHidden, type ChartSeries, type ChartTooltip } from './ChartFrame'
import { compactAxis, linear, niceTicks, seriesColor } from './scale'

export interface LineChartProps {
  categories: string[]
  series: ChartSeries[]
  /** Tô vùng dưới đường (1 chuỗi, hoặc xếp chồng nhẹ) */
  area?: boolean
  /** Xếp chồng các chuỗi (vùng chồng lên nhau, đỉnh = tổng). Tự bật area */
  stacked?: boolean
  /** Trục giá trị bắt đầu từ 0 (mặc định: có khi area) */
  includeZero?: boolean
  height?: number
  format?: (v: number) => string
  /** Định dạng nhãn trục giá trị (mặc định: số rút gọn theo locale) */
  axisFormat?: (v: number) => string
  reference?: ReferenceLine
  title?: ReactNode
  description?: ReactNode
  summary?: string
  className?: string
}

/** Biểu đồ đường / vùng: xu hướng theo thời gian. Hover / ← → để xem giá trị từng mốc */
export function BongLineChart({ categories, series, area: areaProp, stacked, includeZero, height = 280, format, axisFormat, reference, title, description, summary, className }: LineChartProps) {
  const { locale } = useBong()
  const fmt = format ?? ((v: number) => v.toLocaleString(locale))
  const [hidden, toggle] = useHidden()
  const [active, setActive] = useState<number | null>(null)
  const [tip, setTip] = useState<ChartTooltip | null>(null)
  const all = series.map((s, i) => ({ ...s, color: s.color ?? seriesColor(i) }))
  const area = areaProp || stacked
  const visRaw = all.filter((s) => !hidden.has(s.key))
  // xếp chồng: values = tổng dồn, base = đáy của lớp
  const vis = stacked
    ? visRaw.map((s, k) => {
        const values = categories.map((_, i) => visRaw.slice(0, k + 1).reduce((a, x) => a + (x.values[i] ?? 0), 0))
        const base = categories.map((_, i) => visRaw.slice(0, k).reduce((a, x) => a + (x.values[i] ?? 0), 0))
        return { ...s, raw: s.values, values: values as (number | null)[], base }
      })
    : visRaw.map((s) => ({ ...s, raw: s.values, base: null as number[] | null }))
  const nums = vis.flatMap((s) => s.values.filter((v): v is number => v !== null))
  let lo = Math.min(...nums, reference?.value ?? Infinity)
  let hi = Math.max(...nums, reference?.value ?? -Infinity)
  if (!nums.length) [lo, hi] = [0, 1]
  if (includeZero ?? area) lo = Math.min(0, lo)
  const ticks = niceTicks(lo, hi, 5)
  const tl = (v: number) => (axisFormat ? axisFormat(v) : compactAxis(v, locale))
  const m = { top: 12, right: 12, bottom: 28, left: Math.min(64, 12 + Math.max(...ticks.map((t) => tl(t).length)) * 7.5) }
  const table = { columns: ['', ...series.map((s) => s.name)], rows: categories.map((c, i) => [c, ...series.map((s) => (s.values[i] === null ? '—' : fmt(s.values[i]!)))]) }
  const sumText = summary ?? `${title ?? ''} — ${categories[0]} → ${categories[categories.length - 1]}`
  // nhãn ở cuối đường cho ≤ 4 chuỗi, nếu không chồng nhau
  return (
    <ChartFrame
      title={title}
      description={description}
      summary={sumText}
      legend={all.map((s) => ({ key: s.key, name: s.name, color: s.color, hidden: hidden.has(s.key) }))}
      onToggle={toggle}
      table={table}
      tooltip={tip}
      height={height}
      className={className}
    >
      {(W) => {
        const H = height
        const n = categories.length
        const ends = vis.length <= 4 ? vis.map((s) => ({ s, i: s.values.map((v, k) => (v === null ? -1 : k)).filter((k) => k >= 0).pop() ?? -1 })) : []
        const endLabelW = ends.length ? Math.min(140, 16 + Math.max(...ends.map((e) => e.s.name.length)) * 6.6) : 0
        const right = m.right + endLabelW
        const x = linear(0, Math.max(1, n - 1), m.left, W - right)
        const y = linear(ticks[0], ticks[ticks.length - 1], H - m.bottom, m.top)
        const step = n > 1 ? (W - right - m.left) / (n - 1) : 0
        const every = Math.max(1, Math.ceil((n * 48) / Math.max(1, W - right - m.left)))
        const show = (i: number) => {
          setActive(i)
          const rows = vis
            .map((s) => ({ color: s.color, name: s.name, value: s.raw[i], v: stacked ? -vis.indexOf(s) : s.raw[i] ?? -Infinity }))
            .sort((a, b) => b.v - a.v)
            .map((r) => ({ color: r.color, name: r.name, value: r.value === null || r.value === undefined ? '—' : fmt(r.value) }))
          if (stacked && vis.length > 1) rows.push({ color: undefined as unknown as string, name: 'Σ', value: fmt(vis[vis.length - 1].values[i] ?? 0) })
          setTip({ x: x(i), y: m.top, title: categories[i], rows })
        }
        const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
          const cur = active ?? -1
          const next = e.key === 'ArrowRight' ? Math.min(n - 1, cur + 1) : e.key === 'ArrowLeft' ? Math.max(0, cur - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null
          if (e.key === 'Escape') return (setActive(null), setTip(null))
          if (next === null) return
          e.preventDefault()
          show(next)
        }
        const path = (vals: (number | null)[]) => {
          let d = ''
          let pen = false
          vals.forEach((v, i) => {
            if (v === null) return (pen = false)
            d += `${pen ? 'L' : 'M'}${x(i)},${y(v)}`
            pen = true
          })
          return d
        }
        // đặt nhãn cuối, đẩy nhau ra nếu gần (≥ 14px)
        const placed = ends
          .filter((e) => e.i >= 0)
          .map((e) => ({ ...e, py: y(e.s.values[e.i]!) }))
          .sort((a, b) => a.py - b.py)
        for (let k = 1; k < placed.length; k++) if (placed[k].py - placed[k - 1].py < 14) placed[k].py = placed[k - 1].py + 14
        return (
          <svg
            width={W}
            height={H}
            role="img"
            aria-label={sumText}
            tabIndex={0}
            onKeyDown={onKey}
            onBlur={() => (setActive(null), setTip(null))}
            onMouseLeave={() => (setActive(null), setTip(null))}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect()
              const i = Math.round((e.clientX - r.left - m.left) / Math.max(1, step))
              if (i >= 0 && i < n) show(i)
            }}
            className="block overflow-visible outline-none focus-visible:ring-fluent"
          >
            {ticks.map((t) => (
              <g key={t}>
                <line x1={m.left} x2={W - right} y1={y(t)} y2={y(t)} stroke="var(--bong-chart-grid)" />
                <text x={m.left - 8} y={y(t) + 4} textAnchor="end" className="fill-fg-3 text-[11px]">{tl(t)}</text>
              </g>
            ))}
            {categories.map((c, i) => (i % every === 0 || i === n - 1 ? <text key={c + i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-fg-2 text-[12px]">{c}</text> : null))}
            {reference && (
              <g pointerEvents="none">
                <line x1={m.left} x2={W - right} y1={y(reference.value)} y2={y(reference.value)} stroke="var(--bong-fg-3)" strokeWidth={1.5} strokeDasharray="6 4" />
                <text x={W - right} y={y(reference.value) - 5} textAnchor="end" className="fill-fg-2 text-[11px] font-semibold">{reference.label} {fmt(reference.value)}</text>
              </g>
            )}
            {area &&
              vis.map((s) => {
                const pts = s.values.map((v, i) => (v === null ? null : [x(i), y(v)]))
                const first = pts.findIndex(Boolean)
                const last = pts.length - 1 - [...pts].reverse().findIndex(Boolean)
                if (first < 0) return null
                if (s.base) {
                  const top = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v ?? 0)}`).join('')
                  const bottom = s.base.map((v, i) => [i, v] as const).reverse().map(([i, v]) => `L${x(i)},${y(v)}`).join('')
                  return <path key={s.key + 'a'} d={top + bottom + 'Z'} fill={s.color} opacity={0.32} pointerEvents="none" />
                }
                const d = `${path(s.values)}L${x(last)},${y(Math.max(ticks[0], 0))}L${x(first)},${y(Math.max(ticks[0], 0))}Z`
                return <path key={s.key + 'a'} d={d} fill={s.color} opacity={vis.length > 1 ? 0.08 : 0.14} pointerEvents="none" />
              })}
            {active !== null && <line x1={x(active)} x2={x(active)} y1={m.top} y2={H - m.bottom} stroke="var(--bong-stroke-accessible)" strokeWidth={1} pointerEvents="none" />}
            {vis.map((s) => (
              <path key={s.key} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" pointerEvents="none" />
            ))}
            {vis.map((s) => {
              const i = active ?? (s.values.map((v, k) => (v === null ? -1 : k)).filter((k) => k >= 0).pop() ?? -1)
              const v = s.values[i]
              if (i < 0 || v === null || v === undefined) return null
              return <circle key={s.key + 'd'} cx={x(i)} cy={y(v)} r={4} fill={s.color} stroke="var(--bong-bg)" strokeWidth={2} pointerEvents="none" />
            })}
            {placed.map((p) => (
              <text key={p.s.key + 'l'} x={W - right + 8} y={p.py + 4} className="fill-fg-2 text-[12px]" pointerEvents="none">{p.s.name}</text>
            ))}
          </svg>
        )
      }}
    </ChartFrame>
  )
}
