import { useId } from 'react'
import { cn } from '@/lib/utils'
import { useBong } from '../provider/BongProvider'

export interface SparklineProps {
  values: (number | null)[]
  /** line · area (đường + tô) · bar (cột nhỏ) */
  type?: 'line' | 'area' | 'bar'
  width?: number
  height?: number
  /** Màu: brand (mặc định), trend (xanh nếu tăng, đỏ nếu giảm) hoặc mã màu */
  color?: 'brand' | 'trend' | 'neutral' | (string & {})
  /** Chấm ở điểm cuối */
  showLast?: boolean
  /** Tô điểm thấp nhất / cao nhất */
  showMinMax?: boolean
  /** Mô tả cho trình đọc màn hình. Mặc định tự sinh: “thấp nhất …, cao nhất …, mới nhất …, tăng / giảm …” */
  label?: string
  format?: (v: number) => string
  className?: string
}

/** Biểu đồ mini trong thẻ KPI, ô bảng, dòng danh sách — chỉ để thấy xu hướng, không có trục */
export function BongSparkline({ values, type = 'line', width = 96, height = 28, color = 'brand', showLast = true, showMinMax, label, format, className }: SparklineProps) {
  const { locale } = useBong()
  const gid = 'spk' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const fmt = format ?? ((v: number) => v.toLocaleString(locale))
  const nums = values.filter((v): v is number => v !== null)
  if (!nums.length) return <span className={cn('inline-block', className)} style={{ width, height }} />
  const lo = Math.min(...nums)
  const hi = Math.max(...nums)
  const first = nums[0]
  const last = nums[nums.length - 1]
  const up = last >= first
  const stroke =
    color === 'trend' ? (up ? 'var(--bong-success)' : 'var(--bong-danger)') : color === 'brand' ? 'var(--bong-brand)' : color === 'neutral' ? 'var(--bong-fg-3)' : color
  const pad = 3
  const n = values.length
  const x = (i: number) => (n === 1 ? width / 2 : pad + (i / (n - 1)) * (width - pad * 2))
  const y = (v: number) => (hi === lo ? height / 2 : height - pad - ((v - lo) / (hi - lo)) * (height - pad * 2))
  const pct = first ? ((last - first) / Math.abs(first)) * 100 : 0
  const auto = `thấp nhất ${fmt(lo)}, cao nhất ${fmt(hi)}, mới nhất ${fmt(last)}, ${up ? 'tăng' : 'giảm'} ${Math.abs(pct).toFixed(1)}%`

  let d = ''
  let pen = false
  values.forEach((v, i) => {
    if (v === null) return (pen = false)
    d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`
    pen = true
  })
  const lastI = values.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0).pop()!
  const minI = values.indexOf(lo)
  const maxI = values.indexOf(hi)

  return (
    <svg role="img" aria-label={label ?? auto} width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={cn('inline-block overflow-visible align-middle', className)}>
      {type === 'bar' ? (
        values.map((v, i) => {
          if (v === null) return null
          const bw = Math.max(1, (width - pad * 2) / n - 1.5)
          const base = lo >= 0 ? height - pad : y(0)
          const top = y(Math.max(v, lo >= 0 ? 0 : v))
          return <rect key={i} x={x(i) - bw / 2} y={Math.min(top, base)} width={bw} height={Math.max(1, Math.abs(base - y(v)))} rx={1} fill={stroke} opacity={i === lastI ? 1 : 0.55} />
        })
      ) : (
        <>
          {type === 'area' && (
            <>
              <defs>
                <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor={stroke} stopOpacity={0.28} />
                  <stop offset="1" stopColor={stroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <path d={`${d}L${x(lastI)},${height}L${x(values.findIndex((v) => v !== null))},${height}Z`} fill={`url(#${gid})`} />
            </>
          )}
          <path d={d} fill="none" stroke={stroke} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
          {showMinMax && (
            <>
              <circle cx={x(minI)} cy={y(lo)} r={2.2} fill="var(--bong-danger)" />
              <circle cx={x(maxI)} cy={y(hi)} r={2.2} fill="var(--bong-success)" />
            </>
          )}
          {showLast && <circle cx={x(lastI)} cy={y(last)} r={2.6} fill={stroke} stroke="var(--bong-bg)" strokeWidth={1.2} />}
        </>
      )}
    </svg>
  )
}
