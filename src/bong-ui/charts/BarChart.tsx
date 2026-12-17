import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { useBong } from '../provider/BongProvider'
import { ChartFrame, useHidden, type ChartSeries, type ChartTooltip } from './ChartFrame'
import { band, barPath, compactAxis, linear, niceTicks, seriesColor } from './scale'

export interface ReferenceLine { value: number; label: string }
export interface BarChartProps {
  categories: string[]
  series: ChartSeries[]
  /** Xếp chồng thay vì đặt cạnh nhau */
  stacked?: boolean
  /** Cột nằm ngang (tên hạng mục dài) */
  horizontal?: boolean
  height?: number
  /** Định dạng giá trị (tooltip, bảng, nhãn) */
  format?: (v: number) => string
  /** Định dạng nhãn trục giá trị (mặc định: số rút gọn theo locale) */
  axisFormat?: (v: number) => string
  /** Đường tham chiếu: hạn mức, mục tiêu, ngưỡng */
  reference?: ReferenceLine
  /** Ghi giá trị ở đầu cột (chỉ nên bật khi 1 chuỗi, ít hạng mục) */
  valueLabels?: boolean
  title?: ReactNode
  description?: ReactNode
  summary?: string
  onBarClick?: (category: string, seriesKey: string) => void
  className?: string
}

const BAR_MAX = 24
const GAP = 2

/** Biểu đồ cột: so sánh độ lớn giữa các hạng mục (nhóm / xếp chồng / ngang) */
export function BongBarChart({ categories, series, stacked, horizontal, height = 280, format, axisFormat, reference, valueLabels, title, description, summary, onBarClick, className }: BarChartProps) {
  const { locale } = useBong()
  const fmt = format ?? ((v: number) => v.toLocaleString(locale))
  const [hidden, toggle] = useHidden()
  const [active, setActive] = useState<number | null>(null)
  const [tip, setTip] = useState<ChartTooltip | null>(null)
  const vis = series.map((s, i) => ({ ...s, color: s.color ?? seriesColor(i) })).filter((s) => !hidden.has(s.key))
  // miền giá trị
  let lo = 0
  let hi = 0
  categories.forEach((_, ci) => {
    if (stacked) {
      let pos = 0
      let neg = 0
      vis.forEach((s) => {
        const v = s.values[ci] ?? 0
        v >= 0 ? (pos += v) : (neg += v)
      })
      hi = Math.max(hi, pos)
      lo = Math.min(lo, neg)
    } else vis.forEach((s) => ((hi = Math.max(hi, s.values[ci] ?? 0)), (lo = Math.min(lo, s.values[ci] ?? 0))))
  })
  if (reference) hi = Math.max(hi, reference.value)
  const ticks = niceTicks(lo, hi, 5)
  const tickLabel = (v: number) => (axisFormat ? axisFormat(v) : compactAxis(v, locale))
  const longest = Math.max(...(horizontal ? categories.map((c) => c.length) : ticks.map((t) => tickLabel(t).length)))
  const m = { top: 12, right: reference ? 16 : 12, bottom: horizontal ? 24 : 28, left: Math.min(horizontal ? 160 : 64, 12 + longest * (horizontal ? 7 : 7.5)) }

  const table = {
    columns: ['', ...series.map((s) => s.name)],
    rows: categories.map((c, ci) => [c, ...series.map((s) => (s.values[ci] === null ? '—' : fmt(s.values[ci]!)))]),
  }
  const sumText = summary ?? `${title ?? ''} — ${categories.length} hạng mục, ${series.length} chuỗi`

  const showTip = (ci: number, x: number, y: number) => {
    setActive(ci)
    setTip({ x, y, title: categories[ci], rows: vis.map((s) => ({ color: s.color, name: s.name, value: s.values[ci] === null ? '—' : fmt(s.values[ci]!) })) })
  }
  return (
    <ChartFrame
      title={title}
      description={description}
      summary={sumText}
      legend={series.map((s, i) => ({ key: s.key, name: s.name, color: s.color ?? seriesColor(i), hidden: hidden.has(s.key) }))}
      onToggle={toggle}
      table={table}
      tooltip={tip}
      height={height}
      className={className}
    >
      {(W) => {
        const H = height
        const plotW = W - m.left - m.right
        const plotH = H - m.top - m.bottom
        const val = horizontal ? linear(ticks[0], ticks[ticks.length - 1], m.left, m.left + plotW) : linear(ticks[0], ticks[ticks.length - 1], m.top + plotH, m.top)
        const b = horizontal ? band(categories.length, m.top, m.top + plotH, 0.3) : band(categories.length, m.left, m.left + plotW, 0.3)
        const zero = val(0)
        const n = Math.max(1, vis.length)
        const thick = stacked ? Math.min(BAR_MAX, b.inner) : Math.max(2, Math.min(BAR_MAX, (b.inner - GAP * (n - 1)) / n))
        const groupW = stacked ? thick : thick * n + GAP * (n - 1)
        const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
          const cur = active ?? -1
          const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? Math.min(categories.length - 1, cur + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? Math.max(0, cur - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? categories.length - 1 : null
          if (e.key === 'Escape') return (setActive(null), setTip(null))
          if (next === null) return
          e.preventDefault()
          const c = b.at(next) + b.step / 2
          horizontal ? showTip(next, m.left + plotW / 2, c) : showTip(next, c, m.top + 8)
        }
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
            className="block overflow-visible outline-none focus-visible:ring-fluent"
          >
            {/* lưới + trục giá trị */}
            {ticks.map((t) => {
              const p = val(t)
              return horizontal ? (
                <g key={t}>
                  <line x1={p} x2={p} y1={m.top} y2={m.top + plotH} stroke="var(--bong-chart-grid)" />
                  <text x={p} y={H - 6} textAnchor="middle" className="fill-fg-3 text-[11px]">{tickLabel(t)}</text>
                </g>
              ) : (
                <g key={t}>
                  <line x1={m.left} x2={m.left + plotW} y1={p} y2={p} stroke="var(--bong-chart-grid)" />
                  <text x={m.left - 8} y={p + 4} textAnchor="end" className="fill-fg-3 text-[11px]">{tickLabel(t)}</text>
                </g>
              )
            })}
            {categories.map((c, ci) => {
              const start = b.at(ci) + (b.step - groupW) / 2
              let pos = zero
              let neg = zero
              const segs = vis.map((s, si) => {
                const v = s.values[ci]
                if (v === null || v === undefined) return null
                let a: number
                let z: number
                if (stacked) {
                  const base = v >= 0 ? pos : neg
                  const end = horizontal ? base + (val(Math.abs(v)) - zero) * Math.sign(v) : base - (zero - val(Math.abs(v))) * Math.sign(v)
                  if (v >= 0) pos = end
                  else neg = end
                  a = base
                  z = end
                } else {
                  a = zero
                  z = val(v)
                }
                const off = stacked ? start : start + si * (thick + GAP)
                const len = Math.abs(z - a)
                const isTop = stacked ? vis.slice(si + 1).every((o) => !o.values[ci] || Math.sign(o.values[ci]!) !== Math.sign(v)) : true
                const dir = horizontal ? (v >= 0 ? 'right' : 'left') : v >= 0 ? 'up' : 'down'
                const r = isTop ? 4 : 0
                const d = horizontal
                  ? barPath(Math.min(a, z), off, len, thick, r, dir)
                  : barPath(off, Math.min(a, z), thick, len, r, dir)
                return (
                  <path
                    key={s.key}
                    d={d}
                    fill={s.color}
                    stroke={stacked ? 'var(--bong-bg)' : undefined}
                    strokeWidth={stacked ? GAP : undefined}
                    opacity={active === null || active === ci ? 1 : 0.45}
                    className={onBarClick ? 'cursor-pointer' : undefined}
                    onClick={() => onBarClick?.(c, s.key)}
                  />
                )
              })
              const label = valueLabels && vis.length === 1 && vis[0].values[ci] !== null ? fmt(vis[0].values[ci]!) : null
              const lv = label ? val(vis[0].values[ci]!) : 0
              return (
                <g key={c}>
                  {/* vùng bắt chuột rộng hơn cột */}
                  <rect
                    x={horizontal ? m.left : b.at(ci)}
                    y={horizontal ? b.at(ci) : m.top}
                    width={horizontal ? plotW : b.step}
                    height={horizontal ? b.step : plotH}
                    fill={active === ci ? 'var(--bong-bg-hover)' : 'transparent'}
                    opacity={0.6}
                    onMouseMove={(e) => {
                      const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect()
                      showTip(ci, e.clientX - r.left, e.clientY - r.top)
                    }}
                  />
                  <g pointerEvents="none">{segs}</g>
                  {label &&
                    (horizontal ? (
                      <text x={lv + 6} y={start + thick / 2 + 4} className="fill-fg text-[11px] font-semibold">{label}</text>
                    ) : (
                      <text x={start + thick / 2} y={lv - 6} textAnchor="middle" className="fill-fg text-[11px] font-semibold">{label}</text>
                    ))}
                  {horizontal ? (
                    <text x={m.left - 8} y={b.at(ci) + b.step / 2 + 4} textAnchor="end" className="fill-fg-2 text-[12px]">{c.length > 22 ? c.slice(0, 21) + '…' : c}</text>
                  ) : (
                    <text x={b.at(ci) + b.step / 2} y={H - 8} textAnchor="middle" className="fill-fg-2 text-[12px]">{c}</text>
                  )}
                </g>
              )
            })}
            {/* trục gốc 0 */}
            {horizontal ? <line x1={zero} x2={zero} y1={m.top} y2={m.top + plotH} stroke="var(--bong-stroke-accessible)" /> : <line x1={m.left} x2={m.left + plotW} y1={zero} y2={zero} stroke="var(--bong-stroke-accessible)" />}
            {reference &&
              (() => {
                const p = val(reference.value)
                const txt = `${reference.label} ${fmt(reference.value)}`
                return horizontal ? (
                  <g pointerEvents="none">
                    <line x1={p} x2={p} y1={m.top} y2={m.top + plotH} stroke="var(--bong-fg-3)" strokeWidth={1.5} strokeDasharray="6 4" />
                    <text x={p + 4} y={m.top + 10} className="fill-fg-2 text-[11px] font-semibold">{txt}</text>
                  </g>
                ) : (
                  <g pointerEvents="none">
                    <line x1={m.left} x2={m.left + plotW} y1={p} y2={p} stroke="var(--bong-fg-3)" strokeWidth={1.5} strokeDasharray="6 4" />
                    <text x={m.left + plotW} y={p - 5} textAnchor="end" className="fill-fg-2 text-[11px] font-semibold">{txt}</text>
                  </g>
                )
              })()}
          </svg>
        )
      }}
    </ChartFrame>
  )
}
