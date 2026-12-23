import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { useBong, useT } from '../provider/BongProvider'
import { useField } from '../hooks'
import { BongButton } from './Button'
import { BongDatePicker } from './DateRangePicker'
import { BongIcon } from './Icon'
import { BongPopover } from './Popover'
import { controlStyles } from './styles'

export interface DateTimePickerProps {
  value?: Date | null
  onChange?: (value: Date | null) => void
  /** Bước giữa các mốc giờ (phút). Mặc định 30 */
  step?: 5 | 10 | 15 | 30 | 60
  minDate?: Date | null
  maxDate?: Date | null
  placeholder?: string
  size?: 'small' | 'medium' | 'large'
  disabled?: boolean
  invalid?: boolean
  clearable?: boolean
  className?: string
  id?: string
  'aria-label'?: string
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Chọn ngày và giờ trong một ô: lịch bên trái, cột giờ theo bước phút bên phải, nút “Bây giờ”.
 * Chọn ngày không đóng popup; chọn giờ là áp dụng.
 */
export function BongDateTimePicker({ value = null, onChange, step = 30, minDate, maxDate, placeholder, size = 'medium', disabled, invalid, clearable = true, className, id, 'aria-label': ariaLabel }: DateTimePickerProps) {
  const t = useT()
  const { locale } = useBong() as { locale?: string }
  const field = useField()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Date | null>(value)
  useEffect(() => setDraft(value), [value?.getTime(), open])
  const list = useRef<HTMLDivElement>(null)

  const times = useMemo(() => Array.from({ length: (24 * 60) / step }, (_, i) => i * step), [step])
  const cur = draft ? draft.getHours() * 60 + draft.getMinutes() : null
  useEffect(() => {
    if (!open) return
    requestAnimationFrame(() => {
      const el = list.current?.querySelector<HTMLElement>('[aria-selected=true]') ?? list.current?.querySelector<HTMLElement>(`[data-m="${8 * 60}"]`)
      el?.scrollIntoView({ block: 'center' })
    })
  }, [open])

  const text = value
    ? new Intl.DateTimeFormat(locale ?? 'vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(value)
    : ''
  const commit = (d: Date | null) => {
    onChange?.(d)
    setOpen(false)
  }
  const isInvalid = invalid ?? field?.invalid
  const s = controlStyles({ size, invalid: !!isInvalid, disabled: !!disabled })

  return (
    <span className={cn('relative inline-flex w-full', className)}>
    <BongPopover
      open={open}
      onOpenChange={setOpen}
      width="auto"
      trapFocus
      className="p-0"
      trigger={
        <button
          type="button"
          id={id ?? field?.id}
          disabled={disabled}
          aria-label={ariaLabel ? `${ariaLabel}${text ? ': ' + text : ''}` : undefined}
          aria-labelledby={!ariaLabel && field?.labelId ? `${field.labelId} ${id ?? field?.id}` : undefined}
          aria-describedby={field?.describedBy}
          aria-invalid={isInvalid || undefined}
          className={s.root({ className: 'cursor-pointer text-start' })}
        >
          <BongIcon name="calendar" size={16} className="shrink-0 text-fg-3" />
          <span className={cn('flex-1 truncate px-1 tabular-nums', !text && 'text-fg-4')}>{text || placeholder || t('dateTimePlaceholder')}</span>
          {clearable && value && !disabled && <span aria-hidden className="w-5 shrink-0" />}
          <BongIcon name="chevron-down" size={12} className="shrink-0 text-fg-3" />
        </button>
      }
    >
      <div className="flex">
        <div className="p-2">
          <BongDatePicker
            inline
            value={draft}
            minDate={minDate}
            maxDate={maxDate}
            onChange={(d) => {
              if (!d) return
              const m = cur ?? 9 * 60
              setDraft(new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60))
            }}
          />
        </div>
        <div className="flex w-24 flex-col border-s border-stroke-2">
          <div className="border-b border-stroke-2 px-3 py-2 text-200 font-semibold text-fg-3">{t('time')}</div>
          <div ref={list} role="listbox" aria-label={t('time')} className="bong-scroll h-64 flex-1 overflow-y-auto p-1">
            {times.map((m) => (
              <button
                key={m}
                type="button"
                role="option"
                data-m={m}
                aria-selected={cur === m}
                onClick={() => {
                  const base = draft ?? new Date()
                  commit(new Date(base.getFullYear(), base.getMonth(), base.getDate(), Math.floor(m / 60), m % 60))
                }}
                className={cn('block w-full cursor-pointer rounded border-0 px-2 py-1 text-center font-sans text-300 tabular-nums outline-none focus-visible:ring-fluent', cur === m ? 'bg-brand font-semibold text-fg-on-brand' : 'bg-transparent text-fg hover:bg-hover')}
              >
                {pad(Math.floor(m / 60))}:{pad(m % 60)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-stroke-2 px-3 py-2">
        <BongButton size="small" appearance="subtle" onClick={() => commit(new Date(Math.round(Date.now() / 60000) * 60000))}>{t('now')}</BongButton>
        <span className="flex-1 text-200 text-fg-3 tabular-nums">
          {draft ? new Intl.DateTimeFormat(locale ?? 'vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(draft) : ''}
        </span>
        <BongButton size="small" onClick={() => setOpen(false)}>{t('cancel')}</BongButton>
        <BongButton size="small" appearance="primary" disabled={!draft} onClick={() => commit(draft)}>{t('apply')}</BongButton>
      </div>
    </BongPopover>
    {clearable && value && !disabled && (
      <button
        type="button"
        aria-label={`${t('clear')} ${ariaLabel ?? ''}`.trim()}
        onClick={() => onChange?.(null)}
        className="absolute top-1/2 right-7 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded border-0 bg-transparent text-fg-3 outline-none hover:bg-hover hover:text-fg focus-visible:ring-fluent"
      >
        <BongIcon name="dismiss" size={12} />
      </button>
    )}
    </span>
  )
}
