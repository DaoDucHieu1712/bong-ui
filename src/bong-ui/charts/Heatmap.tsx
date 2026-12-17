import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { useBong } from '../provider/BongProvider'
import { ChartFrame, type ChartTooltip } from './ChartFrame'
import { seqColor } from './scale'

export interface HeatmapProps {
  rows: string[]
  columns: string[]
  /** values[hàng][cột]; null = không có dữ liệu */
  values: (number | null)[][]
  height?: number
  format?: (v: number) => string
  /** Ghi số trong ô */
  showValues?: boolean
  title?: ReactNode
  description?: ReactNode
  summary?: string
  onCellClick?: (row: string, column: string) => void
  className?: string
}

/** Bản đồ nhiệt: độ lớn theo 2 chiều (đơn vị × tháng). 1 sắc màu nhạt → đậm; ← → ↑ ↓ để duyệt ô */
export function BongHeatmap({ rows, columns, values, height, format, showValues = true, title, description, summary, onCellClick, className }: HeatmapProps) {
  const { locale } = useBong()
  const fmt = format ?? ((v: number) => v.toLocaleString(locale))
  const [active, setActive] = useState<[number, number] | null>(null)
  const [tip, setTip] = useState<ChartTooltip | null>(null)
  const nums = values.flat().filter((v): v is number => v !== null)
  const lo = Math.min(...nums)
  const hi = Math.max(...nums)
  const t = (v: number) => (hi === lo ? 0.5 : (v - lo) / (hi - lo))
  const H = height ?? 28 + rows.length * 34 + 36
  const sumText = summary ?? `${title ?? ''} — ${rows.length} × ${columns.length}, ${fmt(lo)}–${fmt(hi)}`
  return (
    <ChartFrame
      title={title}
      description={description}
      summary={sumText}
      table={{ columns: ['', ...columns], rows: rows.map((r, i) => [r, ...values[i].map((v) => (v === null ? '—' : fmt(v)))]) }}
      tooltip={tip}
      height={H}
      className={className}
    >
      {(W) => {
        const left = Math.min(180, 12 + Math.max(...rows.map((r) => r.length)) * 7)
        const top = 24
        const cw = (W - left) / columns.length
        const ch = (H - top - 36) / rows.length
        const show = (ri: number, ci: number) => {
          setActive([ri, ci])
          const v = values[ri][ci]
          setTip({ x: left + ci * cw + cw / 2, y: top + ri * ch + ch, title: `${rows[ri]} · ${columns[ci]}`, rows: [{ name: '', value: v === null ? '—' : fmt(v) }] })
        }
        const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
          const [r, c] = active ?? [0, -1]
          const mv: Record<string, [number, number]> = { ArrowRight: [r, c + 1], ArrowLeft: [r, c - 1], ArrowDown: [r + 1, c], ArrowUp: [r - 1, c] }
          if (e.key === 'Escape') return (setActive(null), setTip(null))
          const n = mv[e.key]
          if (!n) return
          e.preventDefault()
          show(Math.max(0, Math.min(rows.length - 1, n[0])), Math.max(0, Math.min(columns.length - 1, n[1])))
        }
        return (
          <svg width={W} height={H} role="img" aria-label={sumText} tabIndex={0} onKeyDown={onKey} onBlur={() => (setActive(null), setTip(null))} onMouseLeave={() => (setActive(null), setTip(null))} className="block outline-none focus-visible:ring-fluent">
            {columns.map((c, ci) => (
              <text key={c} x={left + ci * cw + cw / 2} y={14} textAnchor="middle" className="fill-fg-2 text-[12px]">{c}</text>
            ))}
            {rows.map((r, ri) => (
              <g key={r}>
                <text x={left - 8} y={top + ri * ch + ch / 2 + 4} textAnchor="end" className="fill-fg-2 text-[12px]">{r}</text>
                {columns.map((c, ci) => {
                  const v = values[ri][ci]
                  const on = active && active[0] === ri && active[1] === ci
                  const tv = v === null ? 0 : t(v)
                  return (
                    <g key={c} onMouseMove={() => show(ri, ci)} onClick={() => onCellClick?.(r, c)} className={onCellClick ? 'cursor-pointer' : undefined}>
                      <rect x={left + ci * cw + 1} y={top + ri * ch + 1} width={Math.max(0, cw - 2)} height={Math.max(0, ch - 2)} rx={4} fill={v === null ? 'var(--bong-bg-3)' : seqColor(tv)} stroke={on ? 'var(--bong-fg)' : 'none'} strokeWidth={2} />
                      {showValues && v !== null && cw > 34 && (
                        <text x={left + ci * cw + cw / 2} y={top + ri * ch + ch / 2 + 4} textAnchor="middle" pointerEvents="none" className="text-[11px] font-semibold tabular-nums" fill={tv > 0.5 ? 'var(--bong-seq-text-hi)' : 'var(--bong-seq-text-lo)'}>
                          {fmt(v)}
                        </text>
                      )}
                    </g>
                  )
                })}
              </g>
            ))}
            {/* chú giải thang màu */}
            <g transform={`translate(${left}, ${H - 22})`}>
              <text x={0} y={12} className="fill-fg-3 text-[11px]">{fmt(lo)}</text>
              {[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={k} x={40 + k * 22} y={2} width={20} height={12} rx={2} fill={`var(--bong-seq-${k + 1})`} />)}
              <text x={40 + 7 * 22 + 6} y={12} className="fill-fg-3 text-[11px]">{fmt(hi)}</text>
            </g>
          </svg>
        )
      }}
    </ChartFrame>
  )
}
