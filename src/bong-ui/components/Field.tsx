import { useId, type CSSProperties, type ReactNode } from 'react'
import { cx, FieldContext } from '../hooks'
import { BongIcon } from './Icon'

export interface FieldProps {
  label?: ReactNode
  required?: boolean
  hint?: ReactNode
  /** Có giá trị → control con chuyển sang invalid */
  error?: string
  success?: string
  warning?: string
  orientation?: 'vertical' | 'horizontal'
  /** Độ rộng cột label khi horizontal */
  labelWidth?: string
  size?: 'small' | 'medium' | 'large'
  className?: string
  /** Node, hoặc hàm nhận id để gắn cho control tự viết */
  children?: ReactNode | ((id: string) => ReactNode)
}

const MSG = {
  error: { icon: 'error', cls: 'text-danger' },
  warning: { icon: 'warning', cls: 'text-warning' },
  success: { icon: 'success', cls: 'text-success' },
} as const

export function BongField({ label, required, hint, error, success, warning, orientation = 'vertical', labelWidth = '33%', size, className, children }: FieldProps) {
  const id = `field-${useId().replace(/:/g, '')}`
  const msgId = `${id}-msg`
  const hintId = `${id}-hint`
  const msg = error ? { type: 'error' as const, text: error } : warning ? { type: 'warning' as const, text: warning } : success ? { type: 'success' as const, text: success } : null
  const describedBy = [msg ? msgId : '', hint ? hintId : ''].filter(Boolean).join(' ') || undefined
  const horizontal = orientation === 'horizontal'
  return (
    <FieldContext.Provider value={{ id, invalid: !!error, describedBy, size, labelId: label != null ? `${id}-label` : undefined }}>
      <div className={cx('flex font-sans', horizontal ? 'flex-row items-start gap-3' : 'flex-col gap-1', className)}>
        {label != null && (
          <label
            id={`${id}-label`}
            htmlFor={id}
            className={cx('font-semibold text-fg', size === 'small' ? 'text-200' : size === 'large' ? 'text-400' : 'text-300', horizontal && 'pt-1.5 shrink-0')}
            style={horizontal ? ({ flexBasis: labelWidth } as CSSProperties) : undefined}
          >
            {label}
            {required && <span className="ps-1 text-danger" aria-hidden="true">*</span>}
          </label>
        )}
        <div className={cx('flex flex-col gap-1', horizontal && 'min-w-0 flex-1')}>
          {typeof children === 'function' ? children(id) : children}
          {msg && (
            <div id={msgId} role="alert" className={cx('flex items-start gap-1 text-200', MSG[msg.type].cls)}>
              <BongIcon name={MSG[msg.type].icon} size={12} strokeWidth={2} className="mt-0.5" />
              <span>{msg.text}</span>
            </div>
          )}
          {hint && <div id={hintId} className="text-200 text-fg-3">{hint}</div>}
        </div>
      </div>
    </FieldContext.Provider>
  )
}
