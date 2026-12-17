import { useBong, useT } from '../provider/BongProvider'
import { useId, useState } from 'react'
import { cx, useField } from '../hooks'

export interface RatingProps {
  value?: number | null
  onChange?: (value: number | null) => void
  max?: number
  /** Cho phép nửa sao */
  allowHalf?: boolean
  /** Chỉ hiển thị (role=img) */
  readOnly?: boolean
  /** Bấm lại giá trị đang chọn để bỏ chọn */
  allowClear?: boolean
  size?: 'small' | 'medium' | 'large'
  color?: 'brand' | 'marigold'
  /** Nhãn cho từng mức (vd. Rất thấp … Rất cao) */
  labels?: string[]
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

const SIZE = { small: 16, medium: 20, large: 28 }
const STAR = 'M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1L3.2 9.3l6.1-.9z'

/** Chấm điểm bằng sao — nhóm radio gốc nên ← → hoạt động sẵn */
export function BongRating({ value = null, onChange, max = 5, allowHalf, readOnly, allowClear = true, size = 'medium', color = 'marigold', labels, disabled, className, 'aria-label': ariaLabelProp }: RatingProps) {
  const tr = useT()
  const { locale } = useBong()
  const ariaLabel = ariaLabelProp ?? tr('ratingLabel')
  const field = useField()
  const name = useId()
  const [hover, setHover] = useState<number | null>(null)
  const px = SIZE[size]
  const shown = hover ?? value ?? 0
  const fill = color === 'brand' ? 'text-brand-fg' : 'text-marigold'
  const label = (v: number) => labels?.[Math.ceil(v) - 1] ?? tr('ratingValue', v.toLocaleString(locale), max)
  const star = (i: number) => {
    const part = Math.max(0, Math.min(1, shown - i))
    return (
      <span className="relative inline-block" style={{ width: px, height: px }} aria-hidden>
        <svg viewBox="0 0 24 24" width={px} height={px} className="absolute inset-0 text-stroke-accessible"><path d={STAR} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>
        <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${part * 100}%` }}>
          <svg viewBox="0 0 24 24" width={px} height={px} className={disabled ? 'text-fg-disabled' : fill}><path d={STAR} fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" /></svg>
        </span>
      </span>
    )
  }
  if (readOnly)
    return (
      <span role="img" aria-label={`${ariaLabel}: ${label(value ?? 0)}`} className={cx('inline-flex items-center gap-0.5', className)}>
        {Array.from({ length: max }, (_, i) => <span key={i}>{star(i)}</span>)}
      </span>
    )
  const steps = Array.from({ length: max * (allowHalf ? 2 : 1) }, (_, k) => (allowHalf ? (k + 1) / 2 : k + 1))
  return (
    <div className={cx('inline-flex items-center gap-2 font-sans', className)}>
      <div role="radiogroup" aria-label={ariaLabel} aria-describedby={field?.describedBy} className="inline-flex items-center gap-0.5" onMouseLeave={() => setHover(null)}>
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className="relative inline-flex">
            {star(i)}
            {steps
              .filter((v) => v > i && v <= i + 1)
              .map((v) => (
                <label
                  key={v}
                  className={cx('absolute inset-y-0', disabled ? 'cursor-not-allowed' : 'cursor-pointer', allowHalf && v === i + 0.5 ? 'start-0 w-1/2' : allowHalf ? 'end-0 w-1/2' : 'inset-x-0')}
                  onMouseEnter={() => !disabled && setHover(v)}
                >
                  <input
                    type="radio"
                    name={name}
                    value={v}
                    checked={value === v}
                    disabled={disabled}
                    aria-label={label(v)}
                    className="peer absolute size-0 opacity-0"
                    onChange={() => onChange?.(v)}
                    onClick={() => allowClear && value === v && onChange?.(null)}
                  />
                  <span className="pointer-events-none absolute -inset-0.5 rounded peer-focus-visible:ring-fluent" />
                </label>
              ))}
          </span>
        ))}
      </div>
      {labels && shown > 0 && <span className="text-200 text-fg-2" aria-hidden>{label(shown)}</span>}
    </div>
  )
}
