import { useBong, useT } from '../provider/BongProvider'
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { cx, useField } from '../hooks'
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
  /**
   * Kiểu nút tăng/giảm:
   * - `stacked` (mặc định): mũi tên ▲▼ xếp dọc, không viền
   * - `boxed`: ▲▼ xếp dọc trong khối có đường kẻ ngăn (kiểu Windows / Office)
   * - `split`: nút − bên trái, + bên phải, số ở giữa
   * - `none`: ẩn nút, chỉ dùng phím ↑ ↓
   */
  controls?: 'stacked' | 'boxed' | 'split' | 'none'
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
  value = null, onChange, min, max, step = 1, precision = 0, thousands = true, locale: localeProp, placeholder, suffix, controls = 'stacked',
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
  const textRef = useRef(text)
  textRef.current = text
  const focused = useRef(false)
  useEffect(() => {
    if (!focused.current) setText(format(value))
  }, [value, nf])
  const emit = (v: number | null) => {
    onChange?.(v)
    const t = format(v)
    textRef.current = t
    setText(t)
  }
  const commit = () => {
    const n = parse(text)
    emit(n === null ? null : clamp(n))
  }
  const stepBy = (dir: 1 | -1, mult = 1) => {
    if (disabled || readOnly) return
    emit(clamp((parse(textRef.current) ?? min ?? 0) + dir * step * mult))
  }
  // Giữ chuột trên nút → tăng/giảm liên tục (chờ 400 ms rồi lặp mỗi 60 ms)
  const hold = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({})
  const stopHold = () => {
    clearTimeout(hold.current.t)
    clearInterval(hold.current.i)
  }
  useEffect(() => stopHold, [])
  const current = parse(text) ?? value
  const atMax = max !== undefined && current !== null && current >= max
  const atMin = min !== undefined && current !== null && current <= min
  useEffect(() => {
    if (atMax || atMin) stopHold()
  }, [atMax, atMin])
  const press = (dir: 1 | -1) => ({
    onPointerDown: (e: RPointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return
      e.preventDefault() // giữ focus ở ô nhập
      stepBy(dir)
      stopHold()
      hold.current.t = setTimeout(() => (hold.current.i = setInterval(() => stepBy(dir), 60)), 400)
    },
    onPointerUp: stopHold,
    onPointerLeave: stopHold,
    onPointerCancel: stopHold,
    // bàn phím / công cụ hỗ trợ (detail = 0) không tạo pointerdown
    onClick: (e: React.MouseEvent) => e.detail === 0 && stepBy(dir),
  })
  const s = controlStyles({ size, appearance, invalid: isInvalid, disabled: !!disabled, readonly: !!readOnly })
  const showBtns = !readOnly && controls !== 'none'
  const boxed = controls === 'boxed'
  const split = controls === 'split'
  const btn = cx(
    'grid place-items-center p-0 border-0 bg-transparent text-fg-3 cursor-pointer select-none touch-none',
    'enabled:hover:bg-hover enabled:hover:text-fg enabled:active:bg-pressed disabled:text-fg-disabled disabled:cursor-not-allowed',
  )
  const upBtn = (cls: string, icon: 'chevron-up' | 'add', iconSize: number) => (
    <button type="button" tabIndex={-1} aria-label={tr('increase')} className={cx(btn, cls)} disabled={disabled || atMax} {...press(1)}>
      <BongIcon name={icon} size={iconSize} strokeWidth={2} />
    </button>
  )
  const downBtn = (cls: string, icon: 'chevron-down' | 'subtract', iconSize: number) => (
    <button type="button" tabIndex={-1} aria-label={tr('decrease')} className={cx(btn, cls)} disabled={disabled || atMin} {...press(-1)}>
      <BongIcon name={icon} size={iconSize} strokeWidth={2} />
    </button>
  )
  const splitW = size === 'small' ? 'w-6' : size === 'large' ? 'w-9' : 'w-8'
  return (
    <span className={s.root({ className: [showBtns && (boxed || split || controls === 'stacked') && 'pe-0', split && showBtns && 'ps-0', className] })}>
      {showBtns && split && downBtn(cx('self-stretch shrink-0 border-e border-stroke-2 rounded-s-[inherit]', splitW), 'subtract', 14)}
      <input
        id={id ?? field?.id}
        className={s.input({ className: cx('tabular-nums', split && 'text-center') })}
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
          else if (e.key === 'PageUp') { e.preventDefault(); stepBy(1, 10) }
          else if (e.key === 'PageDown') { e.preventDefault(); stepBy(-1, 10) }
          else if (e.key === 'Home' && min !== undefined) { e.preventDefault(); emit(clamp(min)) }
          else if (e.key === 'End' && max !== undefined) { e.preventDefault(); emit(clamp(max)) }
          else if (e.key === 'Enter') commit()
          onKeyDown?.(e)
        }}
      />
      {suffix && <span className={s.slot({ className: 'pe-1' })}>{suffix}</span>}
      {showBtns && split && upBtn(cx('self-stretch shrink-0 border-s border-stroke-2 rounded-e-[inherit]', splitW), 'add', 14)}
      {showBtns && controls === 'stacked' && (
        <span className="flex flex-col self-stretch">
          {upBtn('flex-1 w-6 rounded-se', 'chevron-up', 12)}
          {downBtn('flex-1 w-6 rounded-ee', 'chevron-down', 12)}
        </span>
      )}
      {showBtns && boxed && (
        <span className="ms-1 flex shrink-0 flex-col self-stretch rounded-e-[inherit] border-s border-stroke-2">
          {upBtn('flex-1 w-6 rounded-se-[inherit] border-b border-stroke-2', 'chevron-up', 12)}
          {downBtn('flex-1 w-6 rounded-ee-[inherit]', 'chevron-down', 12)}
        </span>
      )}
    </span>
  )
}
