import type { ReactNode } from 'react'
import { BongIcon } from '../components/Icon'
import { cx } from '../hooks'
import { useBong } from '../provider/BongProvider'

export interface KpiCardProps {
  label: ReactNode
  /** Giá trị đã định dạng (12,5 tỷ · 3,2%) */
  value: ReactNode
  /** Thay đổi so với kỳ trước (số, có dấu) */
  delta?: number
  /** Định dạng delta (mặc định: % với 1 chữ số) */
  formatDelta?: (d: number) => string
  /** Tăng là tốt (doanh thu) hay giảm là tốt (nợ xấu, tổn thất) */
  goodWhen?: 'up' | 'down'
  /** So với kỳ nào */
  compareLabel?: ReactNode
  /** Chuỗi nhỏ để vẽ sparkline */
  trend?: number[]
  /** Tiến độ so với mục tiêu (0–1+) */
  target?: { value: number; label?: ReactNode }
  /** Trạng thái theo ngưỡng — luôn kèm icon + chữ */
  status?: 'good' | 'warning' | 'danger'
  statusLabel?: ReactNode
  onClick?: () => void
  className?: string
}

const STATUS = {
  good: { icon: 'success', cls: 'text-success bg-success-bg', vi: 'Trong ngưỡng', en: 'On track' },
  warning: { icon: 'warning', cls: 'text-warning bg-warning-bg', vi: 'Cảnh báo', en: 'Warning' },
  danger: { icon: 'error', cls: 'text-danger bg-danger-bg', vi: 'Vượt ngưỡng', en: 'Breached' },
}

function Spark({ data }: { data: number[] }) {
  if (data.length < 2) return null
  const lo = Math.min(...data)
  const hi = Math.max(...data)
  const W = 96
  const H = 28
  const x = (i: number) => (i / (data.length - 1)) * (W - 4) + 2
  const y = (v: number) => (hi === lo ? H / 2 : H - 3 - ((v - lo) / (hi - lo)) * (H - 6))
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('')
  return (
    <svg width={W} height={H} aria-hidden className="shrink-0 overflow-visible">
      <path d={d} fill="none" stroke="var(--bong-series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(data.length - 1)} cy={y(data[data.length - 1])} r={3} fill="var(--bong-series-1)" stroke="var(--bong-bg)" strokeWidth={2} />
    </svg>
  )
}

/** Thẻ chỉ số: con số chính, thay đổi so với kỳ trước (biết chiều “tốt”), sparkline, tiến độ mục tiêu, trạng thái */
export function BongKpiCard({ label, value, delta, formatDelta, goodWhen = 'up', compareLabel, trend, target, status, statusLabel, onClick, className }: KpiCardProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const fd = formatDelta ?? ((d: number) => `${d > 0 ? '+' : ''}${d.toLocaleString(locale, { maximumFractionDigits: 1 })}%`)
  const good = delta === undefined || delta === 0 ? null : (delta > 0) === (goodWhen === 'up')
  const Tag = onClick ? 'button' : 'div'
  const st = status ? STATUS[status] : null
  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={cx(
        'flex min-w-0 flex-col gap-2 rounded-lg border border-stroke-2 bg-surface p-4 text-start font-sans text-fg shadow-2',
        onClick && 'cursor-pointer hover:shadow-8 focus-visible:ring-fluent',
        className,
      )}
    >
      <div className="flex items-start gap-2">
        <span className="min-w-0 flex-1 text-300 text-fg-2">{label}</span>
        {st && (
          <span className={cx('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-200 font-semibold', st.cls)}>
            <BongIcon name={st.icon} size={12} strokeWidth={2} />
            {statusLabel ?? (en ? st.en : st.vi)}
          </span>
        )}
      </div>
      <div className="flex items-end gap-3">
        <span className="min-w-0 flex-1 text-[28px] leading-9 font-semibold">{value}</span>
        {trend && <Spark data={trend} />}
      </div>
      {delta !== undefined && (
        <div className="flex items-center gap-1.5 text-200">
          <span className={cx('inline-flex items-center gap-0.5 font-semibold tabular-nums', good === null ? 'text-fg-3' : good ? 'text-success' : 'text-danger')}>
            <BongIcon name={delta > 0 ? 'arrow-up' : delta < 0 ? 'arrow-down' : 'subtract'} size={12} strokeWidth={2.2} />
            {fd(delta)}
            <span className="sr-only">{good === null ? '' : good ? (en ? ' (better)' : ' (tốt hơn)') : en ? ' (worse)' : ' (xấu hơn)'}</span>
          </span>
          <span className="text-fg-3">{compareLabel ?? (en ? 'vs previous period' : 'so với kỳ trước')}</span>
        </div>
      )}
      {target && (
        <div className="flex flex-col gap-1">
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-4" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(target.value * 100)} aria-label={typeof target.label === 'string' ? target.label : en ? 'Target progress' : 'Tiến độ mục tiêu'}>
            <div className={cx('h-full rounded-full', target.value >= 1 ? 'bg-success' : 'bg-brand')} style={{ width: `${Math.min(100, target.value * 100)}%` }} />
          </div>
          <span className="text-200 text-fg-3">{target.label ?? `${Math.round(target.value * 100)}% ${en ? 'of target' : 'mục tiêu'}`}</span>
        </div>
      )}
    </Tag>
  )
}
