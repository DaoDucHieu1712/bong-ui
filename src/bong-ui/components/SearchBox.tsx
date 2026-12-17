import { useT } from '../provider/BongProvider'
import { useEffect, useRef, useState } from 'react'
import { BongInput, type InputHandle, type InputProps } from './Input'
import { BongSpinner } from './Spinner'

export interface SearchBoxProps extends Omit<InputProps, 'type' | 'icon' | 'onChange' | 'value'> {
  value?: string
  onChange?: (value: string) => void
  /** Gọi sau khi ngừng gõ `debounce` ms, hoặc ngay khi Enter / xoá */
  onSearch?: (query: string) => void
  debounce?: number
  loading?: boolean
}

/** Ô tìm kiếm: icon kính lúp, Esc xoá, tìm khi ngừng gõ */
export function BongSearchBox({ value: valueProp, onChange, onSearch, debounce = 300, loading, placeholder: placeholderProp, ...rest }: SearchBoxProps) {
  const tr = useT()
  const placeholder = placeholderProp ?? tr('search')
  const [inner, setInner] = useState(valueProp ?? '')
  const value = valueProp ?? inner
  const ref = useRef<InputHandle>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const last = useRef(value)
  useEffect(() => () => clearTimeout(timer.current), [])
  const fire = (q: string) => {
    clearTimeout(timer.current)
    if (q === last.current) return
    last.current = q
    onSearch?.(q)
  }
  const set = (q: string, now = false) => {
    if (valueProp === undefined) setInner(q)
    onChange?.(q)
    clearTimeout(timer.current)
    if (now) fire(q)
    else timer.current = setTimeout(() => fire(q), debounce)
  }
  return (
    <BongInput
      ref={ref}
      type="search"
      role="searchbox"
      icon="search"
      clearable
      placeholder={placeholder}
      value={value}
      onChange={(q) => set(q)}
      onClear={() => set('', true)}
      onEnter={() => fire(value)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && value) {
          e.preventDefault()
          e.stopPropagation()
          set('', true)
        }
      }}
      after={loading ? <BongSpinner size="tiny" /> : undefined}
      aria-label={rest['aria-label'] ?? placeholder}
      {...rest}
    />
  )
}
