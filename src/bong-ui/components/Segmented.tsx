import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../hooks'
import { BongIcon } from './Icon'

type Val = string | number
export interface SegmentedOption<V extends Val = Val> { label?: ReactNode; value: V; icon?: string; disabled?: boolean; 'aria-label'?: string }
export interface SegmentedProps<V extends Val = Val> {
  value?: V | null
  onChange?: (value: V) => void
  options: SegmentedOption<V>[]
  size?: 'small' | 'medium' | 'large'
  /** Giãn hết chiều ngang, các ô bằng nhau */
  block?: boolean
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

const SIZE = { small: 'h-ctl-sm px-2 text-200', medium: 'h-ctl-md px-3 text-300', large: 'h-ctl-lg px-4 text-400' }

/** Chọn 1 trong vài lựa chọn ngắn (chế độ xem, kỳ: Ngày / Tuần / Tháng) — radiogroup, ← → đổi lựa chọn */
export function BongSegmented<V extends Val = Val>({ value = null, onChange, options, size = 'medium', block, disabled, className, 'aria-label': ariaLabel }: SegmentedProps<V>) {
  const root = useRef<HTMLDivElement>(null)
  const enabled = options.filter((o) => !o.disabled && !disabled)
  const current = options.findIndex((o) => o.value === value)
  const focusIdx = current >= 0 && !options[current].disabled ? current : options.indexOf(enabled[0])
  const move = (e: KeyboardEvent, from: number) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    const rtl = root.current && getComputedStyle(root.current).direction === 'rtl'
    let target: SegmentedOption<V> | undefined
    if (dir) {
      const d = e.key.startsWith('Arrow') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && rtl ? -dir : dir
      const i = enabled.indexOf(options[from])
      target = enabled[(i + d + enabled.length) % enabled.length]
    } else if (e.key === 'Home') target = enabled[0]
    else if (e.key === 'End') target = enabled[enabled.length - 1]
    if (!target) return
    e.preventDefault()
    onChange?.(target.value)
    ;(root.current?.querySelectorAll<HTMLElement>('[role=radio]')[options.indexOf(target)])?.focus()
  }
  return (
    <div
      ref={root}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={cx('inline-flex gap-0.5 rounded-md bg-surface-3 p-0.5 font-sans', block && 'flex w-full', className)}
    >
      {options.map((o, i) => {
        const on = o.value === value
        const off = disabled || o.disabled
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o['aria-label']}
            disabled={off}
            tabIndex={i === focusIdx ? 0 : -1}
            onClick={() => onChange?.(o.value)}
            onKeyDown={(e) => move(e, i)}
            className={cx(
              'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded border-0 font-sans whitespace-nowrap transition-[background-color,box-shadow] duration-150 focus-visible:ring-fluent',
              SIZE[size],
              block && 'flex-1',
              on ? 'bg-surface font-semibold text-fg shadow-2' : 'bg-transparent text-fg-2 enabled:hover:bg-hover enabled:hover:text-fg',
              off && 'cursor-not-allowed text-fg-disabled',
            )}
          >
            {o.icon && <BongIcon name={o.icon} size={size === 'small' ? 14 : 16} className={on ? 'text-brand-fg' : undefined} />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
