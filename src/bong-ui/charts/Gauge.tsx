import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useBong } from '../provider/BongProvider'

export interface GaugeBand {
  /** Đến giá trị (kể cả) */
  to: number
  color: 'success' | 'warning' | 'severe' | 'danger' | 'brand' | (string & {})
  label?: string
}

export interface GaugeProps {
  value: number
  min?: number
  max?: number
  /** Nhãn dưới số, vd “Mức sử dụng CPU” — cũng là tên cho trình đọc màn hình */
  label: string
  /** Các khoảng màu theo ngưỡng. Không truyền = một màu brand */
  bands?: GaugeBand[]
  /** Mục tiêu: vạch trên vòng cung */
  target?: number
  format?: (v: number) => string
  /** Đường kính (px). Mặc định 200 */
  size?: number
  /** Nội dung phụ dưới nhãn (thay đổi so với kỳ trước…) */
  caption?: ReactNode
  className?: string
}

const COLOR: Record<string, string> = { success: 'var(--bong-success)', warning: 'var(--bong-warning)', severe: 'var(--bong-severe)', danger: 'var(--bong-danger)', brand: 'var(--bong-brand)' }
const col = (c: string) => COLOR[c] ?? c

/** Đồng hồ nửa vòng: một chỉ số so với ngưỡng / mục tiêu (mức sử dụng, tỷ lệ hoàn thành, điểm hài lòng) */
export function BongGauge({ value, min = 0, max = 100, label, bands, target, format, size = 200, caption, className }: GaugeProps) {
  const { locale } = useBong()
  const fmt = format ?? ((v: number) => v.toLocaleString(locale))
  const v = Math.max(min, Math.min(max, value))
  const frac = (x: number) => (Math.max(min, Math.min(max, x)) - min) / (max - min || 1)
  const R = 80
  const SW = 14
  const cx = 100
  const cy = 96
  const pt = (f: number, r = R) => {
    const a = Math.PI * (1 - f)
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)] as const
  }
  const arc = (f0: number, f1: number, r = R) => {
    const [x0, y0] = pt(f0, r)
    const [x1, y1] = pt(f1, r)
    return `M${x0},${y0}A${r},${r} 0 0 1 ${x1},${y1}`
  }
  const band = bands?.find((b) => v <= b.to) ?? bands?.[bands.length - 1]
  const valueColor = band ? col(band.color) : COLOR.brand
  const segs = bands?.map((b, i) => ({ f0: frac(i ? bands[i - 1].to : min), f1: frac(b.to), color: col(b.color) }))
  const [tx0, ty0] = target !== undefined ? pt(frac(target), R - SW / 2 - 3) : [0, 0]
  const [tx1, ty1] = target !== undefined ? pt(frac(target), R + SW / 2 + 3) : [0, 0]
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={`${fmt(value)}${band?.label ? ' — ' + band.label : ''}${target !== undefined ? ` (mục tiêu ${fmt(target)})` : ''}`}
      className={cn('inline-flex flex-col items-center', className)}
      style={{ width: size }}
    >
      <svg viewBox="0 0 200 112" width={size} height={size * 0.56} aria-hidden className="overflow-visible">
        <path d={arc(0, 1)} fill="none" stroke="var(--bong-bg-4)" strokeWidth={SW} strokeLinecap="round" />
        {segs?.map((sg, i) => <path key={i} d={arc(sg.f0 + (i ? 0.004 : 0), sg.f1 - 0.004, R + SW / 2 + 5)} fill="none" stroke={sg.color} strokeWidth={3} strokeLinecap="butt" />)}
        {frac(v) > 0.001 && <path d={arc(0, frac(v))} fill="none" stroke={valueColor} strokeWidth={SW} strokeLinecap="round" style={{ transition: 'all 400ms cubic-bezier(.33,0,.1,1)' }} />}
        {target !== undefined && <line x1={tx0} y1={ty0} x2={tx1} y2={ty1} stroke="var(--bong-fg)" strokeWidth={2.5} strokeLinecap="round" />}
        <text x={cx} y={cy - 6} textAnchor="middle" className="fill-fg text-[30px] font-semibold tabular-nums">{fmt(value)}</text>
        <text x={pt(0)[0]} y={cy + 16} textAnchor="middle" className="fill-fg-3 text-[11px] tabular-nums">{fmt(min)}</text>
        <text x={pt(1)[0]} y={cy + 16} textAnchor="middle" className="fill-fg-3 text-[11px] tabular-nums">{fmt(max)}</text>
      </svg>
      <div className="mt-1 text-center text-300 font-semibold text-fg">{label}</div>
      {band?.label && <div className="text-200 font-semibold" style={{ color: valueColor }}>{band.label}</div>}
      {caption && <div className="text-200 text-fg-3">{caption}</div>}
    </div>
  )
}
