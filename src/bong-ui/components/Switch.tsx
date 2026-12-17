import type { ReactNode } from 'react'
import { Switch as UISwitch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export interface SwitchProps {
  checked?: boolean
  onChange?: (checked: boolean) => void
  label?: ReactNode
  children?: ReactNode
  labelPosition?: 'after' | 'before' | 'above'
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

/** BongSwitch = shadcn `Switch` (Base UI) + nhãn */
export function BongSwitch({ checked = false, onChange, label, children, labelPosition = 'after', disabled, className, 'aria-label': ariaLabel }: SwitchProps) {
  const content = children ?? label
  return (
    <label
      className={cn(
        'relative inline-flex items-center gap-2 py-1.5 font-sans text-300 select-none',
        labelPosition === 'before' && 'flex-row-reverse',
        labelPosition === 'above' && 'flex-col-reverse items-start gap-1',
        disabled ? 'cursor-not-allowed text-fg-disabled' : 'cursor-pointer text-fg',
        className,
      )}
    >
      <UISwitch
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onCheckedChange={(v) => !disabled && onChange?.(v)}
        className={cn('data-unchecked:hover:border-fg-2', disabled && 'opacity-100 border-stroke-disabled data-checked:bg-disabled [&>span]:bg-fg-disabled!')}
      />
      {content != null && content !== '' && <span>{content}</span>}
    </label>
  )
}
