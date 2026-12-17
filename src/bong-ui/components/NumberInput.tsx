import { useBong } from '../provider/BongProvider'
import { useEffect, useRef, useState } from 'react'
import { caretAfterFormat, formatNumber, formatTyping, parseNumber, readableVND, scaleSuffix, separators } from '../core/inputFormat'
import { useField } from '../hooks'
import { controlStyles } from './styles'

export interface NumberInputProps {
  /** Giá trị số; với format="percent" lưu dạng tỷ lệ (0,125 = 12,5%) */
  value?: number | null
  onChange?: (value: number | null) => void
  format?: 'number' | 'currency' | 'percent'
  locale?: string
  /** Chữ số thập phân tối đa (mặc định: tiền 0, phần trăm 2, số 2) */
  decimals?: number
  min?: number
  max?: number
  /** ↑ ↓ tăng giảm theo bước (không đặt = tắt) */
  step?: number
  allowNegative?: boolean
  /** Hậu tố hiển thị (mặc định ₫ / %) */
  suffix?: string
  /** Dòng đọc số dễ hiểu bên phải (“12,5 tỷ”) — mặc định bật với tiền */
  readable?: boolean
  placeholder?: string
  size?: 'small' | 'medium' | 'large'
  appearance?: 'outline' | 'underline' | 'filled'
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  className?: string
  id?: string
  'aria-label'?: string
}

/**
 * Ô số có định dạng khi gõ: tự chèn dấu nghìn (giữ đúng vị trí con trỏ), tiền VND, phần trăm,
 * gõ tắt 500k · 5tr · 1,5tỷ.
 */
export function BongNumberInput({
  value = null, onChange, format = 'number', locale: localeProp, decimals, min, max, step, allowNegative = true, suffix, readable,
  placeholder, size: sizeProp, appearance = 'outline', disabled, readOnly, invalid, className, id, 'aria-label': ariaLabel,
}: NumberInputProps) {
  const ctxLocale = useBong().locale
  const locale = localeProp ?? ctxLocale
  const field = useField()
  const input = useRef<HTMLInputElement>(null)
  const pct = format === 'percent'
  const dec = decimals ?? (format === 'currency' ? 0 : 2)
  const opts = { locale, decimals: dec, allowNegative }
  const toShown = (v: number | null) => (v === null || v === undefined ? null : pct ? +(v * 100).toFixed(10) : v)
  const fromShown = (v: number | null) => (v === null ? null : pct ? +(v / 100).toFixed(12) : v)
  const [text, setText] = useState(() => formatNumber(toShown(value), opts))
  const focused = useRef(false)
  const caret = useRef<number | null>(null)
  useEffect(() => {
    if (!focused.current) setText(formatNumber(toShown(value), opts))
  }, [value, locale, dec, format])
  useEffect(() => {
    if (caret.current !== null && input.current && document.activeElement === input.current) {
      input.current.setSelectionRange(caret.current, caret.current)
      caret.current = null
    }
  })
  const { decimal } = separators(locale)
  // Khi đang gõ cho phép thêm chữ số thập phân (để gõ 1,5tỷ với ô tiền) — làm tròn theo `dec` khi rời ô
  const typingOpts = { ...opts, decimals: Math.max(dec, format === 'percent' ? dec : 3) }
  const round = (n: number) => +n.toFixed(dec)
  const emit = (n: number | null) => {
    const v = fromShown(n === null || Number.isNaN(n) ? null : round(n))
    if (v !== value) onChange?.(v)
  }
  const onText = (raw: string, pos: number) => {
    // gõ tắt: 500k, 5tr, 1,5tỷ → tính ngay khi đủ hậu tố; "5t" đang gõ dở thì chờ
    const sc = format !== 'percent' ? scaleSuffix(raw) : null
    if (sc) {
      if (!sc.complete) {
        caret.current = raw.length
        return setText(raw)
      }
      const n = parseNumber(sc.base + sc.suffix, typingOpts)
      if (n !== null && !Number.isNaN(n)) {
        const t = formatNumber(round(n), opts)
        caret.current = t.length
        setText(t)
        return emit(n)
      }
    }
    // gõ '.' ở cuối khi locale dùng ',' thập phân → coi là dấu thập phân
    if (typingOpts.decimals > 0 && decimal === ',' && raw.endsWith('.') && pos === raw.length && !raw.includes(',')) raw = raw.slice(0, -1) + ','
    const next = formatTyping(raw, typingOpts)
    caret.current = caretAfterFormat(raw, pos, next, decimal)
    setText(next)
    emit(parseNumber(next, typingOpts))
  }
  const clampCommit = () => {
    const n = parseNumber(text, typingOpts)
    if (n === null || Number.isNaN(n)) {
      setText(n === null ? '' : text)
      return
    }
    let v = round(n)
    const lo = min === undefined ? undefined : (toShown(min) as number)
    const hi = max === undefined ? undefined : (toShown(max) as number)
    if (lo !== undefined) v = Math.max(lo, v)
    if (hi !== undefined) v = Math.min(hi, v)
    setText(formatNumber(v, opts))
    emit(v)
  }
  const shown = parseNumber(text, typingOpts)
  const out = shown !== null && !Number.isNaN(shown) && ((min !== undefined && shown < (toShown(min) as number)) || (max !== undefined && shown > (toShown(max) as number)))
  const isInvalid = !!invalid || !!field?.invalid || out
  const s = controlStyles({ size: sizeProp ?? field?.size ?? 'medium', appearance, invalid: isInvalid, disabled: !!disabled, readonly: !!readOnly })
  const unit = suffix ?? (format === 'currency' ? '₫' : pct ? '%' : '')
  const words = (readable ?? format === 'currency') && value !== null && Math.abs(value) >= 1e6 ? readableVND(value, locale) : ''
  return (
    <span className={s.root({ className: ['cursor-text', className] })} onMouseDown={(e) => e.target === e.currentTarget && (e.preventDefault(), input.current?.focus())}>
      <input
        ref={input}
        id={id ?? field?.id}
        aria-label={ariaLabel}
        aria-invalid={isInvalid || undefined}
        aria-describedby={field?.describedBy}
        inputMode={dec > 0 ? 'decimal' : 'numeric'}
        autoComplete="off"
        className={s.input({ className: 'text-end tabular-nums' })}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false
          clampCommit()
        }}
        onChange={(e) => onText(e.target.value, e.target.selectionStart ?? e.target.value.length)}
        onKeyDown={(e) => {
          if (step && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
            e.preventDefault()
            const cur = parseNumber(text, typingOpts) ?? 0
            const n = (Number.isNaN(cur) ? 0 : cur) + (e.key === 'ArrowUp' ? 1 : -1) * (pct ? step * 100 : step)
            const t = formatNumber(n, opts)
            caret.current = t.length
            setText(t)
            emit(n)
          } else if (e.key === 'Enter') clampCommit()
        }}
      />
      {unit && <span className={s.slot({ className: 'ps-1' })}>{unit}</span>}
      {words && <span className={s.slot({ className: 'ms-1 border-s border-stroke-2 ps-2 text-200 whitespace-nowrap' })} aria-hidden>{words}</span>}
    </span>
  )
}
