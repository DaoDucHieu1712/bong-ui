import { useBong, useT } from '../provider/BongProvider'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useField } from '../hooks'
import { BongIcon } from './Icon'
import { controlStyles } from './styles'

export interface SpinButtonProps {
  value?: number | null
  onChange?: (value: number | null) => void
  min?: number
  max?: number
  step?: number
  /** Số chữ số thập phân */
  precision?: number
  /** Phân tách hàng nghìn theo locale */
  thousands?: boolean
  locale?: string
  placeholder?: string
  suffix?: string
  size?: 'small' | 'medium' | 'large'
  appearance?: 'outline' | 'underline' | 'filled'
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  className?: string
  id?: string
  autoFocus?: boolean
  'aria-label'?: string
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onBlur?: () => void
}

export function BongSpinButton({
  value = null, onChange, min, max, step = 1, precision = 0, thousands = true, locale: localeProp, placeholder, suffix,
  size: sizeProp, appearance = 'outline', disabled, readOnly, invalid, className, id, autoFocus, onKeyDown, onBlur, ...aria
}: SpinButtonProps) {
  const ctxLocale = useBong().locale
  const locale = localeProp ?? ctxLocale
  const tr = useT()
  const field = useField()
  const size = sizeProp ?? field?.size ?? 'medium'
  const isInvalid = !!invalid || !!field?.invalid
  const nf = useMemo(() => new Intl.NumberFormat(locale, { useGrouping: thousands, minimumFractionDigits: precision, maximumFractionDigits: precision }), [locale, thousands, precision])
  const sep = useMemo(() => {
    const parts = new Intl.NumberFormat(locale).formatToParts(12345.6)
    return { group: parts.find((p) => p.type === 'group')?.value ?? ',', decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.' }
  }, [locale])
  const format = (v: number | null) => (v === null || Number.isNaN(v) ? '' : nf.format(v))
  const parse = (t: string): number | null => {
    const c = t.split(sep.group).join('').replace(sep.decimal, '.').replace(/[^\d.-]/g, '')
    if (c === '' || c === '-') return null
    const n = Number(c)
    return Number.isNaN(n) ? null : n
  }
  const clamp = (n: number) => {
    if (min !== undefined) n = Math.max(min, n)
    if (max !== undefined) n = Math.min(max, n)
    const f = 10 ** precision
    return Math.round(n * f) / f
  }
  const [text, setText] = useState(() => format(value))
  const focused = useRef(false)
  useEffect(() => {
    if (!focused.current) setText(format(value))
  }, [value, nf])
  const emit = (v: number | null) => {
    onChange?.(v)
    setText(format(v))
  }
  const commit = () => {
    const n = parse(text)
    emit(n === null ? null : clamp(n))
  }
  const stepBy = (dir: 1 | -1, mult = 1) => {
    if (disabled || readOnly) return
    emit(clamp((parse(text) ?? value ?? min ?? 0) + dir * step * mult))
  }
  const s = controlStyles({ size, appearance, invalid: isInvalid, disabled: !!disabled, readonly: !!readOnly })
  const btn = 'flex-1 grid place-items-center w-6 p-0 border-0 bg-transparent text-fg-3 cursor-pointer enabled:hover:bg-hover enabled:hover:text-fg enabled:active:bg-pressed disabled:text-fg-disabled disabled:cursor-not-allowed'
  return (
    <span className={s.root({ className: ['pe-0', className] })}>
      <input
        id={id ?? field?.id}
        className={s.input({ className: 'tabular-nums' })}
        type="text"
        inputMode="decimal"
        role="spinbutton"
        value={text}
        aria-valuenow={value ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-invalid={isInvalid || undefined}
        aria-describedby={field?.describedBy}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        autoFocus={autoFocus}
        {...aria}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false
          commit()
          onBlur?.()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') { e.preventDefault(); stepBy(1, e.shiftKey ? 10 : 1) }
          else if (e.key === 'ArrowDown') { e.preventDefault(); stepBy(-1, e.shiftKey ? 10 : 1) }
          else if (e.key === 'Enter') commit()
          onKeyDown?.(e)
        }}
      />
      {suffix && <span className={s.slot({ className: 'pe-1' })}>{suffix}</span>}
      {!readOnly && (
        <span className="flex flex-col self-stretch">
          <button type="button" tabIndex={-1} aria-label={tr('increase')} className={`${btn} rounded-se`} disabled={disabled || (max !== undefined && (value ?? -Infinity) >= max)} onClick={() => stepBy(1)}>
            <BongIcon name="chevron-up" size={12} strokeWidth={2} />
          </button>
          <button type="button" tabIndex={-1} aria-label={tr('decrease')} className={`${btn} rounded-ee`} disabled={disabled || (min !== undefined && (value ?? Infinity) <= min)} onClick={() => stepBy(-1)}>
            <BongIcon name="chevron-down" size={12} strokeWidth={2} />
          </button>
        </span>
      )}
    </span>
  )
}
