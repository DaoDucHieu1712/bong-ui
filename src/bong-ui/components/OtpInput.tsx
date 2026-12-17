import { useT } from '../provider/BongProvider'
import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { cx, useField } from '../hooks'

export interface OtpInputProps {
  value?: string
  onChange?: (value: string) => void
  /** Gọi khi đủ ký tự */
  onComplete?: (value: string) => void
  length?: number
  type?: 'numeric' | 'alphanumeric'
  /** Ẩn ký tự (như mật khẩu) */
  mask?: boolean
  /** Chèn gạch nối sau mỗi n ô (vd 3 → 123-456) */
  groupSize?: number
  size?: 'medium' | 'large'
  disabled?: boolean
  invalid?: boolean
  autoFocus?: boolean
  className?: string
  'aria-label'?: string
}

/** Nhập mã OTP / PIN: tự chuyển ô, dán cả mã, ← → Backspace */
export function BongOtpInput({ value = '', onChange, onComplete, length = 6, type = 'numeric', mask, groupSize, size = 'medium', disabled, invalid, autoFocus, className, 'aria-label': ariaLabelProp }: OtpInputProps) {
  const tr = useT()
  const ariaLabel = ariaLabelProp ?? tr('otpLabel')
  const field = useField()
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const ok = (c: string) => (type === 'numeric' ? /\d/.test(c) : /[\p{L}\d]/u.test(c))
  const chars = Array.from({ length }, (_, i) => value[i] ?? '')
  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus()
  const set = (next: string[]) => {
    const v = next.join('').slice(0, length)
    onChange?.(v)
    if (v.length === length && next.every(Boolean)) onComplete?.(v)
  }
  const fill = (from: number, text: string) => {
    const clean = [...text].filter(ok).map((c) => c.toUpperCase())
    if (!clean.length) return
    const next = [...chars]
    clean.forEach((c, k) => from + k < length && (next[from + k] = c))
    // giữ liền mạch: bỏ ô trống ở giữa
    set(next)
    focus(Math.min(length - 1, from + clean.length))
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (e.key === 'Backspace') {
      e.preventDefault()
      const next = [...chars]
      if (next[i]) next[i] = ''
      else if (i > 0) {
        next[i - 1] = ''
        focus(i - 1)
      }
      set(next)
    } else if (e.key === 'ArrowLeft') (e.preventDefault(), focus(i - 1))
    else if (e.key === 'ArrowRight') (e.preventDefault(), focus(i + 1))
    else if (e.key === 'Home') (e.preventDefault(), focus(0))
    else if (e.key === 'End') (e.preventDefault(), focus(length - 1))
  }
  const isInvalid = !!invalid || !!field?.invalid
  const box = size === 'large' ? 'h-12 w-10 text-500' : 'h-10 w-8.5 text-400'
  return (
    <div role="group" aria-label={ariaLabel} aria-describedby={field?.describedBy} className={cx('inline-flex items-center gap-1.5 font-sans', className)}>
      {chars.map((c, i) => (
        <span key={i} className="contents">
          {groupSize && i > 0 && i % groupSize === 0 && <span aria-hidden className="px-0.5 text-fg-3">–</span>}
          <input
            ref={(el) => {
              refs.current[i] = el
            }}
            id={i === 0 ? field?.id : undefined}
            aria-label={tr('otpChar', ariaLabel, i + 1, length)}
            aria-invalid={isInvalid || undefined}
            type={mask ? 'password' : 'text'}
            inputMode={type === 'numeric' ? 'numeric' : 'text'}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            autoFocus={autoFocus && i === 0}
            maxLength={length}
            disabled={disabled}
            value={c}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const typed = e.target.value.replace(c, '') || e.target.value
              fill(i, typed)
            }}
            onPaste={(e: ClipboardEvent<HTMLInputElement>) => {
              e.preventDefault()
              fill(i, e.clipboardData.getData('text'))
            }}
            onKeyDown={(e) => onKey(e, i)}
            className={cx(
              'box-border rounded border bg-surface p-0 text-center font-semibold text-fg tabular-nums uppercase outline-none transition-colors',
              box,
              isInvalid ? 'border-danger' : c ? 'border-stroke-accessible' : 'border-stroke',
              'focus:border-brand focus:ring-2 focus:ring-brand/25',
              disabled && 'cursor-not-allowed border-stroke-disabled bg-transparent text-fg-disabled',
            )}
          />
        </span>
      ))}
    </div>
  )
}
