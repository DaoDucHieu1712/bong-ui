import { RadioGroup as UIRadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from '@/lib/utils'
import { useField } from '../hooks'

type Val = string | number | boolean
export interface RadioOption { label: string; value: Val; disabled?: boolean; description?: string }
export interface RadioGroupProps<V extends Val = Val> {
  value?: V | null
  onChange?: (value: V) => void
  options: RadioOption[]
  layout?: 'vertical' | 'horizontal' | 'horizontal-stacked'
  disabled?: boolean
  name?: string
  className?: string
  'aria-label'?: string
}

/** BongRadioGroup = shadcn `RadioGroup` (Base UI: ↑ ↓ ← → chọn, 1 điểm dừng Tab) + danh sách options */
export function BongRadioGroup<V extends Val = Val>({ value = null, onChange, options, layout = 'vertical', disabled, name, className, 'aria-label': ariaLabel }: RadioGroupProps<V>) {
  const field = useField()
  const key = (v: Val) => String(v)
  return (
    <UIRadioGroup
      id={field?.id}
      name={name}
      value={value === null ? null : key(value)}
      onValueChange={(v) => {
        const o = options.find((x) => key(x.value) === v)
        if (o && !o.disabled && !disabled) onChange?.(o.value as V)
      }}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : field?.labelId}
      aria-describedby={field?.describedBy}
      className={cn('flex w-auto gap-0 font-sans', layout === 'vertical' ? 'flex-col' : 'flex-row flex-wrap gap-x-4', className)}
    >
      {options.map((o) => {
        const off = disabled || o.disabled
        return (
          <label
            key={key(o.value)}
            className={cn(
              'relative inline-flex items-start gap-2 py-1.5 text-300 select-none',
              layout === 'horizontal-stacked' && 'flex-col items-center text-center',
              off ? 'cursor-not-allowed text-fg-disabled' : 'cursor-pointer text-fg',
            )}
          >
            <RadioGroupItem value={key(o.value)} disabled={off} className={cn('mt-0.5 bg-background hover:border-fg-2', off && 'opacity-100 border-stroke-disabled')} />
            <span className="flex flex-col">
              <span>{o.label}</span>
              {o.description && <span className={cn('text-200', off ? 'text-fg-disabled' : 'text-fg-3')}>{o.description}</span>}
            </span>
          </label>
        )
      })}
    </UIRadioGroup>
  )
}
