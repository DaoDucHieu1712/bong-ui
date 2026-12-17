import { useT } from '../provider/BongProvider'
import type { ReactNode } from 'react'
import { tv } from './tv'
import { BongButton } from './Button'
import { BongIcon } from './Icon'

export const messageBarStyles = tv({
  slots: {
    root: 'grid items-center gap-x-2 min-h-9 ps-3 pe-2 box-border border font-sans text-300 text-fg',
    icon: 'text-fg-3',
    body: 'min-w-0',
    actions: 'flex items-center gap-2',
    dismiss: '',
  },
  variants: {
    intent: {
      info: { root: 'bg-(--bong-info-bg) border-(--bong-info-stroke)' },
      success: { root: 'bg-success-bg border-success-stroke', icon: 'text-success' },
      warning: { root: 'bg-warning-bg border-warning-stroke', icon: 'text-orange' },
      error: { root: 'bg-danger-bg border-danger-stroke', icon: 'text-danger' },
    },
    layout: {
      singleline: { root: 'grid-cols-[auto_1fr_auto_auto]', body: 'py-2' },
      multiline: { root: 'grid-cols-[auto_1fr_auto] items-start py-3', body: 'flex flex-col', actions: 'col-start-2 row-start-2 pt-2', dismiss: 'col-start-3 row-start-1 -mt-0.5' },
    },
    shape: { rounded: { root: 'rounded' }, square: {} },
  },
})

export interface MessageBarProps {
  intent?: 'info' | 'success' | 'warning' | 'error'
  title?: ReactNode
  /** multiline: tiêu đề + nội dung xếp dọc, actions xuống dòng */
  layout?: 'singleline' | 'multiline'
  dismissible?: boolean
  shape?: 'rounded' | 'square'
  actions?: ReactNode
  onDismiss?: () => void
  className?: string
  children?: ReactNode
}

export function BongMessageBar({ intent = 'info', title, layout = 'singleline', dismissible, shape = 'rounded', actions, onDismiss, className, children }: MessageBarProps) {
  const tr = useT()
  const s = messageBarStyles({ intent, layout, shape })
  return (
    <div className={s.root({ className })} role={intent === 'error' || intent === 'warning' ? 'alert' : 'status'}>
      <BongIcon name={intent} size={20} className={s.icon()} />
      <div className={s.body()}>
        {title && <span className="pe-1.5 font-semibold">{title}</span>}
        <span>{children}</span>
      </div>
      {actions && <div className={s.actions()}>{actions}</div>}
      {dismissible && <BongButton appearance="transparent" size="small" icon="dismiss" aria-label={tr('dismissMessage')} className={s.dismiss()} onClick={onDismiss} />}
    </div>
  )
}
