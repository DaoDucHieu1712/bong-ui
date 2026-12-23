import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongButton } from './Button'
import { BongIcon } from './Icon'
import { BongSpinner } from './Spinner'

export interface InlineEditProps {
  value: string
  /** Lưu. Trả Promise để hiện “Đang lưu…”; throw / reject (hoặc trả chuỗi lỗi) để giữ chế độ sửa và báo lỗi */
  onSave: (value: string) => void | string | Promise<void | string>
  /** Nhãn cho trình đọc màn hình (tên trường) */
  label: string
  /** Ô nhập nhiều dòng (Ctrl + Enter để lưu) */
  multiline?: boolean
  placeholder?: string
  /** Kiểm tra trước khi lưu: trả chuỗi lỗi hoặc null */
  validate?: (value: string) => string | null | undefined
  /** Cách hiển thị khi không sửa (mặc định: chính giá trị) */
  renderValue?: (value: string) => ReactNode
  /** Hiện nút ✓ ✕ bên cạnh ô nhập. Mặc định true */
  showButtons?: boolean
  /** Rời ô nhập (blur) thì lưu. Mặc định true */
  saveOnBlur?: boolean
  disabled?: boolean
  /** Cỡ chữ: kế thừa từ chỗ đặt (tiêu đề h1… vẫn đúng cỡ) */
  className?: string
}

/**
 * Sửa tại chỗ: bấm (hoặc Enter / F2 khi focus) vào chữ để sửa, Enter lưu, Esc huỷ.
 * Giữ nguyên kiểu chữ của nơi đặt — dùng được cho tiêu đề, ô bảng, mô tả.
 */
export function BongInlineEdit({ value, onSave, label, multiline, placeholder, validate, renderValue, showButtons = true, saveOnBlur = true, disabled, className }: InlineEditProps) {
  const t = useT()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const view = useRef<HTMLButtonElement>(null)
  const errId = useId()
  const wrap = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!editing) setDraft(value)
  }, [value, editing])
  useEffect(() => {
    if (editing) {
      input.current?.focus()
      input.current?.select()
    }
  }, [editing])

  const cancel = () => {
    setEditing(false)
    setDraft(value)
    setError(null)
    requestAnimationFrame(() => view.current?.focus())
  }
  const save = async () => {
    if (saving) return
    if (draft === value) return cancel()
    const v = validate?.(draft)
    if (v) return setError(v)
    setSaving(true)
    try {
      const r = await onSave(draft)
      if (typeof r === 'string' && r) setError(r)
      else {
        setEditing(false)
        setError(null)
        requestAnimationFrame(() => view.current?.focus())
      }
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : t('saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  if (!editing)
    return (
      <button
        ref={view}
        type="button"
        disabled={disabled}
        aria-label={`${label}: ${value || placeholder || t('editEmpty')}. ${t('edit')}`}
        onClick={() => setEditing(true)}
        onKeyDown={(e) => e.key === 'F2' && (e.preventDefault(), setEditing(true))}
        className={cn(
          'group/ie -mx-1.5 inline-flex max-w-full cursor-text items-baseline gap-1.5 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-start font-[inherit] text-[length:inherit] leading-[inherit] font-[inherit] text-inherit outline-none',
          'hover:border-stroke-2 hover:bg-hover focus-visible:ring-fluent disabled:cursor-default disabled:hover:border-transparent disabled:hover:bg-transparent',
          multiline && 'whitespace-pre-wrap',
          className,
        )}
      >
        <span className={cn('min-w-0', !value && 'text-fg-4 italic')}>{value ? (renderValue ? renderValue(value) : value) : placeholder || t('editEmpty')}</span>
        {!disabled && <BongIcon name="edit" size={14} className="shrink-0 self-center text-fg-3 opacity-0 transition-opacity group-hover/ie:opacity-100 group-focus-visible/ie:opacity-100" />}
      </button>
    )

  const common = {
    ref: input,
    value: draft,
    disabled: saving,
    'aria-label': label,
    'aria-invalid': !!error || undefined,
    'aria-describedby': error ? errId : undefined,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => (setDraft(e.target.value), setError(null)),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), cancel())
      else if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey)) (e.preventDefault(), save())
    },
    onBlur: (e: React.FocusEvent) => {
      if (!saveOnBlur || wrap.current?.contains(e.relatedTarget as Node)) return
      save()
    },
    className: cn(
      'w-full min-w-24 rounded border bg-surface px-1.5 py-0.5 font-[inherit] text-[length:inherit] leading-[inherit] text-fg outline-none focus:ring-fluent',
      error ? 'border-danger' : 'border-brand',
      multiline && 'min-h-20 resize-y',
    ),
  }
  return (
    <span ref={wrap} className={cn('-mx-1.5 inline-flex max-w-full flex-col gap-1 align-top', multiline ? 'w-full' : 'min-w-48', className)}>
      <span className="flex items-start gap-1">
        {multiline ? <textarea {...common} /> : <input {...common} type="text" />}
        {showButtons && (
          <span className="flex shrink-0 gap-0.5 pt-px text-300">
            {saving ? (
              <span className="grid size-7 place-items-center" role="status" aria-label={t('saving')}><BongSpinner size="tiny" /></span>
            ) : (
              <>
                <BongButton size="small" appearance="primary" icon="checkmark" aria-label={t('save')} onClick={save} />
                <BongButton size="small" icon="dismiss" aria-label={t('cancel')} onClick={cancel} />
              </>
            )}
          </span>
        )}
      </span>
      {error ? (
        <span id={errId} role="alert" className="flex items-center gap-1 text-200 text-danger"><BongIcon name="error" size={14} />{error}</span>
      ) : (
        <span className="text-100 text-fg-3">{t('editHint')}</span>
      )}
    </span>
  )
}
