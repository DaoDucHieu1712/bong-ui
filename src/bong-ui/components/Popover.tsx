import { useRef, type ReactElement, type ReactNode } from 'react'
import { Popover as UIPopover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { useControllable, type Placement } from '../hooks'
import { useT } from '../provider/BongProvider'
import { BongButton } from './Button'

export interface PopoverProps {
  /** Phần tử kích hoạt (1 element, vd. BongButton) */
  trigger: ReactElement<any>
  children: ReactNode | ((close: () => void) => ReactNode)
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  placement?: Placement
  title?: ReactNode
  /** Mũi tên trỏ về trigger */
  arrow?: boolean
  /** Giữ focus trong popover (form nhỏ) */
  trapFocus?: boolean
  width?: number | string
  className?: string
}

const SIDE: Record<Placement, ['top' | 'bottom' | 'left' | 'right', 'start' | 'center' | 'end']> = {
  top: ['top', 'center'], 'top-start': ['top', 'start'], 'top-end': ['top', 'end'],
  bottom: ['bottom', 'center'], 'bottom-start': ['bottom', 'start'], 'bottom-end': ['bottom', 'end'],
  left: ['left', 'center'], right: ['right', 'center'],
}

/** BongPopover = shadcn `Popover` (Base UI: aria-expanded, Esc / bấm ngoài để đóng, trả focus) + tiêu đề, nút đóng, mũi tên */
export function BongPopover({ trigger, children, open: openProp, defaultOpen = false, onOpenChange, placement = 'bottom-start', title, arrow, trapFocus = true, width = 320, className }: PopoverProps) {
  const tr = useT()
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange)
  const close = () => setOpen(false)
  const pop = useRef<HTMLDivElement>(null)
  const [side, align] = SIDE[placement] ?? SIDE['bottom-start']
  return (
    <UIPopover open={open} onOpenChange={(v) => setOpen(v)} modal={trapFocus ? 'trap-focus' : false}>
      <PopoverTrigger render={trigger} />
      <PopoverContent
        side={side}
        align={align}
        ref={pop}
        sideOffset={arrow ? 10 : 4}
        // focus ô nhập đầu tiên (form sửa nhanh) thay vì nút đóng
        initialFocus={() => pop.current?.querySelector<HTMLElement>('[data-autofocus], input:not([type=hidden]), textarea, select') ?? true}
        aria-label={typeof title === 'string' ? title : undefined}
        style={{ width }}
        className={cn('relative gap-0 p-4 font-sans text-300 text-fg ring-0 shadow-16 border border-stroke-2', className)}
      >
        {arrow && (
          <span
            aria-hidden
            className={cn('absolute start-5 size-3 rotate-45 border-stroke-2 bg-popover', side === 'top' ? '-bottom-1.5 border-e border-b' : '-top-1.5 border-s border-t')}
          />
        )}
        {title && (
          <div className="mb-2 flex items-center gap-2">
            <PopoverTitle className="m-0 flex-1 text-400 font-semibold">{title}</PopoverTitle>
            <BongButton size="small" appearance="subtle" icon="dismiss" aria-label={tr('close')} onClick={close} />
          </div>
        )}
        {typeof children === 'function' ? children(close) : children}
      </PopoverContent>
    </UIPopover>
  )
}
