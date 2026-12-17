import type { ReactNode } from 'react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { useBong, useT } from '../provider/BongProvider'
import { BongButton } from './Button'

export interface DrawerProps {
  open: boolean
  onOpenChange?: (open: boolean) => void
  onClose?: () => void
  title?: ReactNode
  position?: 'end' | 'start' | 'bottom'
  size?: 'small' | 'medium' | 'large' | 'full'
  /** overlay: có nền mờ; inline: không chặn trang */
  type?: 'overlay' | 'inline'
  closable?: boolean
  closeOnBackdrop?: boolean
  headerActions?: ReactNode
  footer?: ReactNode | ((close: () => void) => ReactNode)
  className?: string
  children?: ReactNode | ((close: () => void) => ReactNode)
}
const DIM = { small: '320px', medium: '592px', large: '940px', full: '100vw' }

/** BongDrawer = shadcn `Sheet` (Base UI Dialog) + vị trí logic (end/start theo LTR/RTL), kích thước, footer */
export function BongDrawer({ open, onOpenChange, onClose, title, position = 'end', size = 'medium', type = 'overlay', closable = true, closeOnBackdrop = true, headerActions, footer, className, children }: DrawerProps) {
  const tr = useT()
  const { dir } = useBong()
  const close = () => {
    onOpenChange?.(false)
    onClose?.()
  }
  const rtl = dir === 'rtl'
  const side = position === 'bottom' ? 'bottom' : (position === 'end') !== rtl ? 'right' : 'left'
  const dim = DIM[size]
  const inline = type === 'inline'
  return (
    <Sheet
      open={open}
      modal={!inline}
      disablePointerDismissal={inline || !closeOnBackdrop}
      onOpenChange={(next) => (next ? onOpenChange?.(true) : close())}
    >
      <SheetContent
        side={side}
        showCloseButton={false}
        data-inline={inline || undefined}
        style={side === 'bottom' ? { height: dim === '100vw' ? '100vh' : dim } : { width: dim }}
        className={cn(
          'max-w-screen gap-0 border-0 bg-surface font-sans text-fg shadow-64 sm:max-w-screen data-[side=left]:w-auto data-[side=right]:w-auto',
          side === 'bottom' && 'max-h-screen rounded-t-lg',
          className,
        )}
      >
        <header className="flex items-center gap-2 px-6 pt-6 pb-2">
          <SheetTitle className="m-0 flex-1 text-500 font-semibold text-fg">{title}</SheetTitle>
          {headerActions}
          {closable && <BongButton appearance="subtle" icon="dismiss" aria-label={tr('close')} onClick={close} />}
        </header>
        <div className="bong-scroll min-h-0 flex-1 overflow-y-auto px-6 py-2">{typeof children === 'function' ? children(close) : children}</div>
        {footer && <footer className="flex justify-start gap-2 px-6 pt-4 pb-6">{typeof footer === 'function' ? footer(close) : footer}</footer>}
      </SheetContent>
    </Sheet>
  )
}
