import { useT } from '../provider/BongProvider'
import type { ReactNode } from 'react'
import { cx, useField } from '../hooks'
import { BongCheckbox } from './Checkbox'

type Val = string | number
export interface CheckboxOption { label: ReactNode; value: Val; description?: ReactNode; disabled?: boolean }
export interface CheckboxGroupProps {
  value?: Val[]
  onChange?: (value: Val[]) => void
  options: CheckboxOption[]
  /** vertical · horizontal · số cột lưới */
  layout?: 'vertical' | 'horizontal' | number
  /** Ô “Chọn tất cả” (có trạng thái nửa chọn) */
  selectAll?: boolean | string
  /** Chọn tối đa n mục — các mục còn lại tạm khoá */
  max?: number
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

/** Nhóm checkbox: nhiều lựa chọn độc lập, có chọn tất cả và giới hạn số mục */
export function BongCheckboxGroup({ value = [], onChange, options, layout = 'vertical', selectAll, max, disabled, className, 'aria-label': ariaLabel }: CheckboxGroupProps) {
  const tr = useT()
  const field = useField()
  const enabled = options.filter((o) => !o.disabled)
  const all = enabled.length > 0 && enabled.every((o) => value.includes(o.value))
  const some = !all && enabled.some((o) => value.includes(o.value))
  const full = max !== undefined && value.length >= max
  const set = (v: Val, on: boolean) => onChange?.(on ? options.filter((o) => o.value === v || value.includes(o.value)).map((o) => o.value) : value.filter((x) => x !== v))
  const grid = typeof layout === 'number'
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      aria-describedby={field?.describedBy}
      aria-invalid={field?.invalid || undefined}
      className={cx('flex flex-col', className)}
    >
      {selectAll && (
        <BongCheckbox
          checked={all}
          indeterminate={some}
          disabled={disabled || max !== undefined}
          label={typeof selectAll === 'string' ? selectAll : tr('selectAll')}
          onChange={() => onChange?.(all ? value.filter((v) => !enabled.some((o) => o.value === v)) : options.filter((o) => value.includes(o.value) || !o.disabled).map((o) => o.value))}
          className="font-semibold"
        />
      )}
      <div
        className={cx(grid ? 'grid gap-x-4' : layout === 'horizontal' ? 'flex flex-wrap gap-x-5' : 'flex flex-col', selectAll && 'ps-6')}
        style={grid ? { gridTemplateColumns: `repeat(${layout}, minmax(0, 1fr))` } : undefined}
      >
        {options.map((o) => {
          const on = value.includes(o.value)
          return (
            <BongCheckbox
              key={String(o.value)}
              checked={on}
              disabled={disabled || o.disabled || (full && !on)}
              onChange={(_n: unknown, c: boolean) => set(o.value, c)}
              label={
                o.description ? (
                  <span className="flex flex-col">
                    <span>{o.label}</span>
                    <span className="text-200 text-fg-3">{o.description}</span>
                  </span>
                ) : (
                  o.label
                )
              }
            />
          )
        })}
      </div>
      {max !== undefined && <span className="text-200 text-fg-3" aria-live="polite">{tr('selectedOfMax', value.length, max)}</span>}
    </div>
  )
}
