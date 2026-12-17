import { useT } from '../provider/BongProvider'
import { useImperativeHandle, useRef, useState, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { useField } from '../hooks'
import { BongIcon } from './Icon'
import { controlStyles } from './styles'

export interface InputHandle { focus(): void; blur(): void; el: HTMLInputElement | null }
export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'value' | 'onChange' | 'type'> {
  value?: string | number | null
  onChange?: (value: string) => void
  type?: 'text' | 'password' | 'email' | 'search' | 'tel' | 'url' | 'number'
  size?: 'small' | 'medium' | 'large'
  appearance?: 'outline' | 'underline' | 'filled'
  /** Icon phía trước / sau (tên trong ICONS) */
  icon?: string
  iconAfter?: string
  /** Nội dung tuỳ biến trước / sau ô nhập */
  before?: ReactNode
  after?: ReactNode
  clearable?: boolean
  invalid?: boolean
  /** Nút ẩn/hiện khi type = password */
  revealable?: boolean
  onClear?: () => void
  onEnter?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  ref?: Ref<InputHandle>
}

export function BongInput({
  value, onChange, type = 'text', size: sizeProp, appearance = 'outline', icon, iconAfter, before, after,
  clearable, invalid, revealable = true, disabled, readOnly, onClear, onEnter, className, style, id, ref, onKeyDown, ...rest
}: InputProps) {
  const tr = useT()
  const field = useField()
  const inputEl = useRef<HTMLInputElement>(null)
  const [reveal, setReveal] = useState(false)
  useImperativeHandle(ref, () => ({ focus: () => inputEl.current?.focus(), blur: () => inputEl.current?.blur(), el: inputEl.current }), [])
  const size = sizeProp ?? field?.size ?? 'medium'
  const isInvalid = !!invalid || !!field?.invalid
  const s = controlStyles({ size, appearance, invalid: isInvalid, disabled: !!disabled, readonly: !!readOnly })
  const hasValue = value !== null && value !== undefined && value !== ''
  const iconSize = size === 'small' ? 16 : 20
  return (
    <span
      className={s.root({ className: ['cursor-text', disabled && 'cursor-not-allowed', className] })}
      style={style}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault()
          inputEl.current?.focus()
        }
      }}
    >
      {(before || icon) && <span className={s.slot()}>{before ?? <BongIcon name={icon!} size={iconSize} />}</span>}
      <input
        ref={inputEl}
        id={id ?? field?.id}
        className={s.input({ className: '[&::-ms-reveal]:hidden [&::-webkit-search-cancel-button]:hidden' })}
        type={type === 'password' && reveal ? 'text' : type}
        value={value ?? ''}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={isInvalid || undefined}
        aria-describedby={field?.describedBy}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onEnter?.(e)
          onKeyDown?.(e)
        }}
        {...rest}
      />
      {clearable && hasValue && !disabled && !readOnly && (
        <button
          type="button"
          className={s.btn()}
          aria-label={tr('clear')}
          tabIndex={-1}
          onClick={() => {
            onChange?.('')
            onClear?.()
            inputEl.current?.focus()
          }}
        >
          <BongIcon name="dismiss" size={14} strokeWidth={2} />
        </button>
      )}
      {type === 'password' && revealable && !disabled && (
        <button type="button" className={s.btn()} aria-label={reveal ? tr('hidePassword') : tr('showPassword')} tabIndex={-1} onClick={() => setReveal((v) => !v)}>
          <BongIcon name="eye" size={16} />
        </button>
      )}
      {(after || iconAfter) && <span className={s.slot()}>{after ?? <BongIcon name={iconAfter!} size={iconSize} />}</span>}
    </span>
  )
}
