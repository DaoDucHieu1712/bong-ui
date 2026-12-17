import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { useBong } from '../provider/BongProvider'
import { ChartFrame, useHidden, type ChartTooltip } from './ChartFrame'
import { arcPath, seriesColor } from './scale'

export interface DonutDatum { key: string; name: string; value: number }
export interface DonutChartProps {
  data: DonutDatum[]
  height?: number
  format?: (v: number) => string
  /** Nhãn giữa vòng (mặc định: “Tổng”) */
  centerLabel?: ReactNode
  title?: ReactNode
  description?: ReactNode
  summary?: string
  onSliceClick?: (key: string) => void
  className?: string
}

const MAX = 8

/** Tỷ trọng trong 1 tổng (≤ 8 phần, phần dư gộp “Khác”). Hover / ← → để xem từng phần */
export function BongDonutChart({ data, height = 240, format, centerLabel, title, description, summary, onSliceClick, className }: DonutChartProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const fmt = format ?? ((v: number) => v.toLocaleString(locale))
  const [hidden, toggle] = useHidden()
  const [active, setActive] = useState<number | null>(null)
  const [tip, setTip] = useState<ChartTooltip | null>(null)
  // quá 8 phần → gộp phần nhỏ thành “Khác” (không sinh màu thứ 9)
  const sorted = [...data].sort((a, b) => b.value - a.value)
  const items = sorted.length > MAX ? [...sorted.slice(0, MAX - 1), { key: '__other', name: en ? 'Other' : 'Khác', value: sorted.slice(MAX - 1).reduce((s, d) => s + d.value, 0) }] : sorted
  // Màu theo thực thể: các phần được giữ nhận ô màu theo thứ tự gốc trong data; “Khác” luôn ô cuối
  const kept = data.filter((d) => items.some((x) => x.key === d.key))
  const colored = items.map((d) => ({ ...d, color: seriesColor(d.key === '__other' ? MAX - 1 : kept.findIndex((x) => x.key === d.key)) }))
  // màu đi theo thực thể (thứ tự trong data), không theo thứ hạng
  const vis = colored.filter((d) => !hidden.has(d.key) && d.value > 0)
  const total = vis.reduce((s, d) => s + d.value, 0)
  const pct = (v: number) => (total ? `${((v / total) * 100).toLocaleString(locale, { maximumFractionDigits: 1 })}%` : '0%')
  const sumText = summary ?? `${title ?? ''}: ${vis.map((d) => `${d.name} ${pct(d.value)}`).join(', ')}`
  return (
    <ChartFrame
      title={title}
      description={description}
      summary={sumText}
      legend={colored.map((d) => ({ key: d.key, name: d.name, color: d.color, hidden: hidden.has(d.key), value: hidden.has(d.key) ? undefined : pct(d.value) }))}
      onToggle={toggle}
      table={{ columns: ['', en ? 'Value' : 'Giá trị', '%'], rows: colored.map((d) => [d.name, fmt(d.value), pct(d.value)]) }}
      tooltip={tip}
      height={height}
      className={className}
    >
      {(W) => {
        const H = height
        const r = Math.min(W, H) / 2 - 4
        const ri = r * 0.62
        const cx = W / 2
        const cy = H / 2
        let a = 0
        const arcs = vis.map((d) => {
          const a0 = a
          a += total ? (d.value / total) * Math.PI * 2 : 0
          return { ...d, a0, a1: a }
        })
        const show = (i: number) => {
          setActive(i)
          const d = arcs[i]
          const mid = (d.a0 + d.a1) / 2
          setTip({ x: cx + Math.sin(mid) * r * 0.8, y: cy - Math.cos(mid) * r * 0.8, title: d.name, rows: [{ color: d.color, name: fmt(d.value), value: pct(d.value) }] })
        }
        const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
          if (!arcs.length) return
          const cur = active ?? -1
          const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (cur + 1) % arcs.length : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (cur - 1 + arcs.length) % arcs.length : null
          if (e.key === 'Escape') return (setActive(null), setTip(null))
          if (next === null) return
          e.preventDefault()
          show(next)
        }
        const shown = active !== null ? arcs[active] : null
        return (
          <svg width={W} height={H} role="img" aria-label={sumText} tabIndex={0} onKeyDown={onKey} onBlur={() => (setActive(null), setTip(null))} onMouseLeave={() => (setActive(null), setTip(null))} className="block outline-none focus-visible:ring-fluent">
            {!arcs.length && <circle cx={cx} cy={cy} r={(r + ri) / 2} fill="none" stroke="var(--bong-stroke-2)" strokeWidth={r - ri} />}
            {arcs.map((d, i) => (
              <path
                key={d.key}
                d={arcPath(cx, cy, active === i ? r + 3 : r, ri, d.a0, d.a1)}
                fill={d.color}
                stroke="var(--bong-bg)"
                strokeWidth={2}
                strokeLinejoin="round"
                opacity={active === null || active === i ? 1 : 0.5}
                className={onSliceClick && d.key !== '__other' ? 'cursor-pointer' : undefined}
                onMouseMove={() => show(i)}
                onClick={() => d.key !== '__other' && onSliceClick?.(d.key)}
              />
            ))}
            <text x={cx} y={cy - 2} textAnchor="middle" className="fill-fg text-[22px] font-semibold tabular-nums" pointerEvents="none">{shown ? pct(shown.value) : fmt(total)}</text>
            <text x={cx} y={cy + 18} textAnchor="middle" className="fill-fg-3 text-[12px]" pointerEvents="none">{shown ? shown.name : centerLabel ?? (en ? 'Total' : 'Tổng')}</text>
          </svg>
        )
      }}
    </ChartFrame>
  )
}
