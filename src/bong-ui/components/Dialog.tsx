import { useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { Dialog as UIDialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongButton } from './Button'

export interface DialogProps {
  open: boolean
  onOpenChange?: (open: boolean) => void
  onClose?: () => void
  title?: ReactNode
  size?: 'small' | 'medium' | 'large' | 'fullscreen'
  width?: string
  /** modal: đóng khi bấm nền; alert: chỉ đóng bằng nút; non-modal: không nền mờ */
  type?: 'modal' | 'alert' | 'non-modal'
  closable?: boolean
  /** Phần thân tự cuộn khi dài */
  scrollable?: boolean
  headerActions?: ReactNode
  /** Node, hoặc hàm nhận close() */
  footer?: ReactNode | ((close: () => void) => ReactNode)
  className?: string
  children?: ReactNode | ((close: () => void) => ReactNode)
}
const WIDTH = { small: '400px', medium: '600px', large: '880px', fullscreen: '100vw' }

/**
 * BongDialog = shadcn `Dialog` (Base UI: focus trap, trả focus, khoá cuộn, Esc) + API BongUI
 * (kích thước, alert không đóng bằng Esc / bấm nền, thân cuộn, footer).
 * Phần tử có data-autofocus nhận focus đầu tiên.
 */
export function BongDialog({ open, onOpenChange, onClose, title, size = 'medium', width, type = 'modal', closable = true, scrollable = true, headerActions, footer, className, children }: DialogProps) {
  const tr = useT()
  const fallbackTitle = useId()
  const surface = useRef<HTMLDivElement>(null)
  const close = () => {
    onOpenChange?.(false)
    onClose?.()
  }
  const full = size === 'fullscreen'
  return (
    <UIDialog
      open={open}
      modal={type !== 'non-modal'}
      disablePointerDismissal={type !== 'modal'}
      onOpenChange={(next, details) => {
        if (next) return onOpenChange?.(true)
        if (type === 'alert' && details?.reason === 'escape-key') return details.cancel?.()
        close()
      }}
    >
      <DialogContent
        ref={surface}
        showCloseButton={false}
        role={type === 'alert' ? 'alertdialog' : 'dialog'}
        aria-labelledby={title ? undefined : fallbackTitle}
        initialFocus={() => surface.current?.querySelector<HTMLElement>('[data-autofocus]') ?? true}
        style={{ width: width ?? WIDTH[size] } as CSSProperties}
        className={cn(
          'z-[var(--bong-z-dialog)] flex max-w-[calc(100vw-48px)] flex-col gap-2 font-sans text-fg sm:max-w-[calc(100vw-48px)]',
          full ? 'top-0 left-0 h-screen max-h-none w-screen max-w-none translate-x-0 translate-y-0 rounded-none sm:max-w-none' : 'max-h-[calc(100vh-48px)]',
          className,
        )}
      >
        {(title || closable) && (
          <header className="flex items-start gap-2">
            {title ? <DialogTitle className="m-0 flex-1 text-500 font-semibold">{title}</DialogTitle> : <span id={fallbackTitle} className="flex-1" />}
            {headerActions}
            {closable && type !== 'alert' && <BongButton appearance="subtle" icon="dismiss" aria-label={tr('close')} className="-me-2 -mt-1" onClick={close} />}
          </header>
        )}
        <div className={cn('min-h-0 text-300', scrollable && 'bong-scroll -me-3 overflow-y-auto pe-3')}>{typeof children === 'function' ? children(close) : children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 pt-4">{typeof footer === 'function' ? footer(close) : footer}</footer>}
      </DialogContent>
    </UIDialog>
  )
}
