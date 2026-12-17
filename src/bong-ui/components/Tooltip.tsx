import type { ReactNode } from 'react'
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { Placement } from '../hooks'

export interface TooltipProps {
  content?: ReactNode
  placement?: Placement
  appearance?: 'normal' | 'inverted'
  /** ms trước khi hiện / ẩn */
  showDelay?: number
  hideDelay?: number
  disabled?: boolean
  className?: string
  children: ReactNode
}

const SIDE: Record<Placement, ['top' | 'bottom' | 'left' | 'right', 'start' | 'center' | 'end']> = {
  top: ['top', 'center'], 'top-start': ['top', 'start'], 'top-end': ['top', 'end'],
  bottom: ['bottom', 'center'], 'bottom-start': ['bottom', 'start'], 'bottom-end': ['bottom', 'end'],
  left: ['left', 'center'], right: ['right', 'center'],
}

/**
 * BongTooltip = shadcn `Tooltip` (Base UI: hover / focus, Esc đóng, tự lật khi thiếu chỗ).
 * Bọc nội dung bất kỳ bằng một span làm trigger. Tooltip chỉ để giải thích thêm — nút chỉ có icon vẫn cần aria-label.
 */
export function BongTooltip({ content, placement = 'top', appearance = 'normal', showDelay = 250, hideDelay = 150, disabled, className, children }: TooltipProps) {
  if (disabled || content == null || content === '') return <span className={cn('inline-flex', className)}>{children}</span>
  const [side, align] = SIDE[placement] ?? SIDE.top
  return (
    <TooltipProvider delay={showDelay} closeDelay={hideDelay}>
      <UITooltip>
        <TooltipTrigger render={<span className={cn('inline-flex', className)} />}>{children}</TooltipTrigger>
        <TooltipContent
          side={side}
          align={align}
          sideOffset={6}
          className={cn(
            'max-w-60 px-[11px] pt-1 pb-1.5 font-sans text-200 break-words',
            appearance === 'normal' && 'bg-popover text-popover-foreground shadow-8 [&>*:last-child]:hidden',
          )}
        >
          {content}
        </TooltipContent>
      </UITooltip>
    </TooltipProvider>
  )
}
