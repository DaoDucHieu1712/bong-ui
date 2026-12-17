import { useImperativeHandle, useLayoutEffect, useRef, type Ref, type TextareaHTMLAttributes } from 'react'
import { cx, useField } from '../hooks'
import { controlStyles } from './styles'

export interface TextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> {
  value?: string | null
  onChange?: (value: string) => void
  /** Tự giãn chiều cao theo nội dung, tối đa maxRows dòng */
  autosize?: boolean
  maxRows?: number
  showCount?: boolean
  resize?: 'none' | 'vertical' | 'both'
  size?: 'small' | 'medium' | 'large'
  appearance?: 'outline' | 'filled'
  invalid?: boolean
  ref?: Ref<{ focus(): void; el: HTMLTextAreaElement | null }>
}

export function BongTextarea({
  value, onChange, rows = 3, autosize, maxRows = 10, showCount, resize = 'vertical', size: sizeProp, appearance = 'outline',
  invalid, disabled, readOnly, maxLength, className, style, id, ref, ...rest
}: TextareaProps) {
  const field = useField()
  const el = useRef<HTMLTextAreaElement>(null)
  useImperativeHandle(ref, () => ({ focus: () => el.current?.focus(), el: el.current }), [])
  const size = sizeProp ?? field?.size ?? 'medium'
  const isInvalid = !!invalid || !!field?.invalid
  const s = controlStyles({ appearance, invalid: isInvalid, disabled: !!disabled, readonly: !!readOnly })
  useLayoutEffect(() => {
    const t = el.current
    if (!autosize || !t) return
    const lh = parseFloat(getComputedStyle(t).lineHeight) || 20
    t.style.height = 'auto'
    t.style.height = `${Math.min(t.scrollHeight, lh * maxRows + 12)}px`
  }, [value, autosize, maxRows])
  return (
    <span
      className={s.root({ className: cx('flex-col items-stretch p-0', size === 'small' ? 'text-200' : size === 'large' ? 'text-400' : 'text-300', className) })}
      style={style}
    >
      <textarea
        ref={el}
        id={id ?? field?.id}
        rows={rows}
        value={value ?? ''}
        maxLength={maxLength}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={isInvalid || undefined}
        aria-describedby={field?.describedBy}
        onChange={(e) => onChange?.(e.target.value)}
        style={{ resize: autosize ? 'none' : resize }}
        className={cx(
          'box-border w-full min-h-13 border-0 outline-0 rounded bg-transparent [font:inherit] text-inherit placeholder:text-fg-4 disabled:cursor-not-allowed disabled:text-fg-disabled',
          size === 'small' ? 'px-2 py-1 leading-4 min-h-10' : size === 'large' ? 'px-3.5 py-2 leading-[22px]' : 'px-3 py-1.5 leading-5',
        )}
        {...rest}
      />
      {(showCount || maxLength) && (
        <span className="self-end px-2 pb-1 text-200 text-fg-3 tabular-nums">
          {(value ?? '').length}
          {maxLength ? ` / ${maxLength}` : ''}
        </span>
      )}
    </span>
  )
}
