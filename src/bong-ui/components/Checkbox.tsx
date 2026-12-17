import type { ReactNode } from 'react'
import { Checkbox as UICheckbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'

type Val = string | number | boolean
export interface CheckboxProps {
  /** boolean, hoặc mảng giá trị khi dùng nhóm checkbox (kèm `value`) */
  checked?: boolean | Val[] | null
  onChange?: (next: any, checked: boolean) => void
  value?: Val
  label?: ReactNode
  children?: ReactNode
  indeterminate?: boolean
  disabled?: boolean
  size?: 'medium' | 'large'
  shape?: 'square' | 'circular'
  labelPosition?: 'after' | 'before'
  className?: string
  'aria-label'?: string
}

/** BongCheckbox = shadcn `Checkbox` (Base UI) + nhãn, trạng thái “một phần”, chế độ mảng giá trị */
export function BongCheckbox({
  checked: model = false, onChange, value, label, children, indeterminate = false, disabled, size = 'medium',
  shape = 'square', labelPosition = 'after', className, 'aria-label': ariaLabel,
}: CheckboxProps) {
  const checked = Array.isArray(model) ? model.includes(value as Val) : !!model
  function toggle() {
    if (disabled) return
    const next = !checked
    if (Array.isArray(model)) {
      const arr = model.filter((v) => v !== value)
      onChange?.(next ? [...arr, value as Val] : arr, next)
    } else onChange?.(next, next)
  }
  const lg = size === 'large'
  const content = children ?? label
  return (
    <label
      className={cn(
        'relative inline-flex items-start gap-2 py-1.5 font-sans select-none',
        lg ? 'text-400' : 'text-300',
        labelPosition === 'before' && 'flex-row-reverse',
        disabled ? 'cursor-not-allowed text-fg-disabled' : 'cursor-pointer text-fg',
        className,
      )}
    >
      <UICheckbox
        checked={checked}
        indeterminate={indeterminate}
        disabled={disabled}
        aria-label={ariaLabel}
        onCheckedChange={toggle}
        className={cn(
          'bg-background hover:border-fg-2 data-checked:hover:bg-brand-hover',
          lg ? 'mt-px size-5 [&_svg]:size-4!' : 'mt-0.5',
          shape === 'circular' && 'rounded-full',
          // “một phần”: nền brand + gạch ngang
          'data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground data-indeterminate:[&_svg]:hidden',
          'data-indeterminate:before:h-[1.5px] data-indeterminate:before:w-2 data-indeterminate:before:rounded-full data-indeterminate:before:bg-current',
          disabled && 'opacity-100 border-stroke-disabled data-checked:border-stroke-disabled data-checked:bg-disabled data-checked:text-fg-disabled',
        )}
      />
      {content != null && content !== '' && <span>{content}</span>}
    </label>
  )
}
