import type { ReactNode } from 'react'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'
import { cn } from './tv'

export interface StepItem {
  key?: string
  title: ReactNode
  description?: ReactNode
  /** Mặc định suy ra từ current; 'error' = bước có lỗi */
  status?: 'done' | 'current' | 'upcoming' | 'error'
  optional?: boolean
}
export interface StepperProps {
  steps: StepItem[]
  current: number
  /** Bấm vào bước (chỉ cho các bước đã qua, trừ khi linear = false) */
  onStepClick?: (index: number) => void
  linear?: boolean
  orientation?: 'horizontal' | 'vertical'
  size?: 'small' | 'medium'
  className?: string
  'aria-label'?: string
}

/** Thanh tiến trình nhiều bước (wizard): đã xong / đang làm / sắp tới / có lỗi — luôn có icon + chữ, không chỉ màu */
export function BongStepper({ steps, current, onStepClick, linear = true, orientation = 'horizontal', size = 'medium', className, ...aria }: StepperProps) {
  const tr = useT()
  const vertical = orientation === 'vertical'
  return (
    <nav aria-label={aria['aria-label'] ?? tr('stepOf', current + 1, steps.length)} className={cn('font-sans', className)}>
      <ol className={cn('m-0 flex list-none p-0', vertical ? 'flex-col' : 'items-start')}>
        {steps.map((s, i) => {
          const status = s.status ?? (i < current ? 'done' : i === current ? 'current' : 'upcoming')
          const clickable = !!onStepClick && i !== current && (!linear || i < current || status === 'done' || status === 'error')
          const dot = size === 'small' ? 'size-6 text-200' : 'size-8 text-300'
          const stateText = status === 'done' ? (tr('stepDone') as string) : status === 'error' ? (tr('stepError') as string) : status === 'current' ? (tr('stepCurrent') as string) : ''
          const body = (
            <>
              <span
                aria-hidden
                className={cn(
                  'grid shrink-0 place-items-center rounded-full border-2 font-semibold tabular-nums transition-colors',
                  dot,
                  status === 'done' && 'border-brand bg-brand text-fg-on-brand',
                  status === 'current' && 'border-brand bg-surface text-brand-fg',
                  status === 'upcoming' && 'border-stroke bg-surface text-fg-3',
                  status === 'error' && 'border-danger bg-danger text-fg-on-brand',
                )}
              >
                {status === 'done' ? <BongIcon name="checkmark" size={size === 'small' ? 12 : 16} /> : status === 'error' ? <BongIcon name="dismiss" size={size === 'small' ? 12 : 14} /> : i + 1}
              </span>
              <span className={cn('flex min-w-0 flex-col text-start', vertical ? 'pt-1' : 'items-center text-center')}>
                <span className={cn('text-300 leading-5', status === 'current' ? 'font-semibold text-fg' : status === 'error' ? 'font-semibold text-danger' : status === 'upcoming' ? 'text-fg-3' : 'text-fg')}>{s.title}</span>
                {s.description && <span className="text-200 text-fg-3">{s.description}</span>}
                {s.optional && <span className="text-200 text-fg-3 italic">{tr('optional')}</span>}
                {stateText && <span className="sr-only">, {stateText}</span>}
              </span>
            </>
          )
          const line = i < steps.length - 1 && (
            <span
              aria-hidden
              className={cn(
                'shrink-0 rounded-full',
                vertical ? 'ms-[15px] my-1 h-6 w-0.5' : 'mt-[15px] h-0.5 min-w-6 flex-1',
                size === 'small' && (vertical ? 'ms-[11px]' : 'mt-[11px]'),
                i < current ? 'bg-brand' : 'bg-stroke-2',
              )}
            />
          )
          const cls = cn('flex gap-2 rounded-md border-0 bg-transparent p-1 font-sans text-inherit', vertical ? 'flex-row items-start' : 'flex-col items-center px-2', clickable && 'cursor-pointer hover:bg-hover focus-visible:ring-fluent')
          return (
            <li key={s.key ?? i} className={cn('flex', vertical ? 'flex-col' : 'min-w-0 flex-1 items-start last:flex-none')} aria-current={status === 'current' ? 'step' : undefined}>
              {clickable ? (
                <button type="button" className={cls} onClick={() => onStepClick!(i)}>{body}</button>
              ) : (
                <div className={cls}>{body}</div>
              )}
              {line}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
