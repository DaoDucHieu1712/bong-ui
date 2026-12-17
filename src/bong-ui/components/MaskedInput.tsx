import { useEffect, useRef, useState } from 'react'
import { MASKS, applyMask, caretForRaw, maskSlots, unmask, type MaskPreset } from '../core/inputFormat'
import { BongInput, type InputHandle, type InputProps } from './Input'

export interface MaskedInputProps extends Omit<InputProps, 'value' | 'onChange' | 'type'> {
  /** Giá trị thô (không có ký tự định dạng): "0912345678" */
  value?: string | null
  onChange?: (raw: string, info: { formatted: string; complete: boolean }) => void
  /** Mặt nạ: 0 = số · a = chữ · * = chữ / số · ký tự khác giữ nguyên; hoặc tên mẫu có sẵn */
  mask: string | MaskPreset
}

/** Ô nhập theo mặt nạ: SĐT, CCCD, mã số thuế, biển số… — giá trị trả về là chuỗi thô */
export function BongMaskedInput({ value, onChange, mask: maskProp, placeholder, onBlur, ...rest }: MaskedInputProps) {
  const mask = (MASKS as Record<string, string>)[maskProp] ?? maskProp
  const ref = useRef<InputHandle>(null)
  const raw = unmask(value ?? '', mask)
  const [shown, setShown] = useState(applyMask(raw, mask))
  const caret = useRef<number | null>(null)
  useEffect(() => setShown(applyMask(unmask(value ?? '', mask), mask)), [value, mask])
  useEffect(() => {
    const el = ref.current?.el
    if (caret.current !== null && el && document.activeElement === el) {
      el.setSelectionRange(caret.current, caret.current)
      caret.current = null
    }
  })
  const digitsOnly = !/[a*]/.test(mask)
  const total = maskSlots(mask)
  return (
    <BongInput
      ref={ref}
      {...rest}
      inputMode={digitsOnly ? 'numeric' : 'text'}
      autoComplete="off"
      placeholder={placeholder ?? mask.replace(/0/g, 'x').replace(/a/g, 'A').replace(/\*/g, '•')}
      value={shown}
      onChange={(text) => {
        const el = ref.current?.el
        const pos = el?.selectionStart ?? text.length
        let next = unmask(text, mask)
        let before = unmask(text.slice(0, pos), mask).length
        // Backspace ngay sau ký tự cố định (khoảng trắng, gạch) → xoá luôn chữ số đứng trước nó
        if (next === raw && text.length < shown.length && before > 0) {
          next = raw.slice(0, before - 1) + raw.slice(before)
          before -= 1
        }
        const formatted = applyMask(next, mask)
        caret.current = caretForRaw(formatted, mask, before)
        setShown(formatted)
        if (next !== raw) onChange?.(next, { formatted, complete: next.length === total })
      }}
      onBlur={onBlur}
    />
  )
}
