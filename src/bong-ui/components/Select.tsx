import { useT } from '../provider/BongProvider'
import { BongPortal } from '../provider/BongProvider'
import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react'
import { cx, useClickOutside, useField, useFloating } from '../hooks'
import { BongIcon } from './Icon'
import { controlStyles, optionStyles, surfaceClass } from './styles'
import { BongTreeSelect } from './TreeSelect'
import type { TreeNode } from './Tree'

export interface SelectOption {
  label: string
  value: any
  disabled?: boolean
  description?: string
  icon?: string
  /** Gom nhóm — các option cùng group nằm dưới 1 tiêu đề */
  group?: string
  /** Có children → Select tự chuyển sang dạng cây */
  children?: SelectOption[]
}
export interface SelectHandle { open(): void; close(): void; focus(): void }
export interface SelectProps {
  value?: any
  onChange?: (value: any) => void
  options: SelectOption[]
  multiple?: boolean
  /** Gõ để lọc (Combobox) */
  searchable?: boolean
  clearable?: boolean
  placeholder?: string
  emptyText?: string
  size?: 'small' | 'medium' | 'large'
  appearance?: 'outline' | 'underline' | 'filled'
  disabled?: boolean
  invalid?: boolean
  maxHeight?: number
  /** Số nhãn hiển thị trước khi gộp “+N” (multiple) */
  maxLabels?: number
  /** Dạng cây: giá trị trả về khi chọn nhiều */
  checkStrategy?: 'parent' | 'child' | 'all'
  /** Dạng cây: chỉ chọn node lá */
  leafOnly?: boolean
  /** Dạng cây: hiện đường dẫn Cha / Con */
  showPath?: boolean
  defaultExpandAll?: boolean
  filter?: (option: SelectOption, query: string) => boolean
  renderOption?: (option: SelectOption, selected: boolean) => ReactNode
  onOpenChange?: (open: boolean) => void
  /** Mở danh sách ngay khi mount (editor ô lưới) */
  defaultOpen?: boolean
  /**
   * Nhãn nằm trong ô, trước giá trị — kiểu bộ lọc trên thanh công cụ: “Cách thức: Tất cả ⌄”.
   * Được đọc cùng giá trị cho trình đọc màn hình.
   */
  inlineLabel?: ReactNode
  /** Ô co theo nội dung thay vì giãn hết chiều ngang (hợp với inlineLabel trên toolbar) */
  fit?: boolean
  className?: string
  id?: string
  'aria-label'?: string
  ref?: Ref<SelectHandle>
}

const strip = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd')
const defaultFilter = (o: SelectOption, q: string) => strip(o.label).includes(strip(q))
const toNodes = (list: SelectOption[]): TreeNode[] =>
  list.map((o) => ({ key: o.value, label: o.label, icon: o.icon, disabled: o.disabled, meta: o.description, children: o.children?.length ? toNodes(o.children) : undefined }))

export function BongSelect(props: SelectProps) {
  const isTree = props.options.some((o) => o.children?.length)
  const nodes = useMemo(() => (isTree ? toNodes(props.options) : []), [props.options, isTree])
  if (isTree) {
    const { value, onChange, multiple, checkStrategy, clearable, leafOnly, showPath, defaultExpandAll, placeholder, size, appearance, disabled, invalid, maxHeight, maxLabels, className, defaultOpen, onOpenChange, ref } = props
    return (
      <BongTreeSelect
        ref={ref as any}
        value={value}
        onChange={onChange}
        nodes={nodes}
        multiple={multiple}
        checkStrategy={checkStrategy}
        searchable
        clearable={clearable}
        leafOnly={leafOnly}
        showPath={showPath}
        defaultExpandAll={defaultExpandAll}
        placeholder={placeholder}
        size={size}
        appearance={appearance}
        disabled={disabled}
        invalid={invalid}
        maxHeight={maxHeight}
        maxLabels={maxLabels}
        className={className}
        defaultOpen={defaultOpen}
        onClose={() => onOpenChange?.(false)}
      />
    )
  }
  return <FlatSelect {...props} />
}

function FlatSelect({
  value, onChange, options, multiple, searchable, clearable, placeholder: placeholderProp, emptyText: emptyProp, size: sizeProp,
  appearance = 'outline', disabled, invalid, maxHeight = 300, maxLabels = 2, filter, renderOption, onOpenChange, defaultOpen, inlineLabel, fit, className, id, 'aria-label': ariaLabel, ref,
}: SelectProps) {
  const tr = useT()
  const placeholder = placeholderProp ?? tr('selectPlaceholder')
  const emptyText = emptyProp ?? tr('noResults')
  const field = useField()
  const listId = useId()
  const inlineId = useId()
  const valueId = useId()
  const size = sizeProp ?? field?.size ?? 'medium'
  const isInvalid = !!invalid || !!field?.invalid
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const trigger = useRef<HTMLSpanElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const { style } = useFloating(trigger, list, open, { placement: 'bottom-start', matchWidth: true })

  const selected: any[] = multiple ? (Array.isArray(value) ? value : []) : value == null ? [] : [value]
  const isSel = (o: SelectOption) => selected.some((v) => v === o.value)
  const selOpts = selected.map((v) => options.find((o) => o.value === v)).filter(Boolean) as SelectOption[]
  const display = !selOpts.length ? '' : !multiple ? selOpts[0].label : selOpts.length > maxLabels ? `${selOpts.slice(0, maxLabels).map((o) => o.label).join(', ')} +${selOpts.length - maxLabels}` : selOpts.map((o) => o.label).join(', ')
  const filtered = useMemo(() => {
    const q = query.trim()
    return !searchable || !q ? options : options.filter((o) => (filter ?? defaultFilter)(o, q))
  }, [options, query, searchable, filter])
  const nextEnabled = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < filtered.length; i += dir) if (!filtered[i].disabled) return i
    return from
  }
  const doOpen = () => {
    if (disabled || open) return
    setOpen(true)
    setQuery('')
    const first = options.findIndex(isSel)
    setActive(first >= 0 ? first : nextEnabled(-1, 1))
    onOpenChange?.(true)
  }
  const close = () => {
    if (!open) return
    setOpen(false)
    setQuery('')
    onOpenChange?.(false)
  }
  useClickOutside([trigger, list], close, open)
  useImperativeHandle(ref, () => ({ open: doOpen, close, focus: () => (searchable ? input.current : trigger.current)?.focus() }))
  useEffect(() => {
    if (defaultOpen) doOpen()
  }, [])
  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const pick = (o: SelectOption) => {
    if (o.disabled) return
    const next = multiple ? (isSel(o) ? selected.filter((v) => v !== o.value) : [...selected, o.value]) : o.value
    onChange?.(next)
    if (!multiple) {
      close()
      ;(searchable ? input.current : trigger.current)?.focus()
    }
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (disabled) return
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        e.preventDefault()
        if (!open) return doOpen()
        setActive((a) => nextEnabled(a, e.key === 'ArrowDown' ? 1 : -1))
        break
      case 'Home':
        if (open) (e.preventDefault(), setActive(nextEnabled(-1, 1)))
        break
      case 'End':
        if (open) (e.preventDefault(), setActive(nextEnabled(filtered.length, -1)))
        break
      case 'Enter':
      case ' ':
        if (e.key === ' ' && searchable) return
        e.preventDefault()
        if (!open) return doOpen()
        if (filtered[active]) pick(filtered[active])
        break
      case 'Escape':
        if (open) (e.preventDefault(), e.stopPropagation(), close())
        break
      case 'Tab':
        close()
    }
  }
  const s = controlStyles({ size, appearance, invalid: isInvalid, disabled: !!disabled, open })
  const optSize = size === 'small' ? 'min-h-6 px-1.5 py-0.5 text-200' : size === 'large' ? 'min-h-10 text-400' : ''
  let lastGroup: string | undefined
  return (
    <span
      ref={trigger}
      tabIndex={searchable || disabled ? undefined : 0}
      role={searchable ? undefined : 'combobox'}
      aria-expanded={searchable ? undefined : open}
      aria-controls={searchable || !open ? undefined : listId}
      aria-haspopup={searchable ? undefined : 'listbox'}
      aria-invalid={isInvalid || undefined}
      aria-label={searchable ? undefined : ariaLabel}
      aria-labelledby={searchable || ariaLabel ? undefined : [field?.labelId, inlineLabel != null ? inlineId : undefined, id ?? field?.id ?? (inlineLabel != null ? valueId : undefined)].filter(Boolean).join(' ') || undefined}
      aria-describedby={searchable ? undefined : field?.describedBy}
      className={s.root({ className: cx('cursor-pointer select-none focus-visible:outline-none focus-visible:after:scale-x-100', disabled && 'cursor-not-allowed', fit && 'inline-flex w-auto max-w-full', className) })}
      onClick={() => !searchable && (open ? close() : doOpen())}
      onKeyDown={(e) => !searchable && onKey(e)}
    >
      {inlineLabel != null && (
        <span id={inlineId} className={cx('shrink-0 ps-0.5 whitespace-nowrap', disabled ? 'text-fg-disabled' : 'text-fg-3')}>
          {inlineLabel}
          {typeof inlineLabel === 'string' && !/[:：]\s*$/.test(inlineLabel) ? ':' : ''}
        </span>
      )}
      {searchable ? (
        <input
          ref={input}
          id={id ?? field?.id}
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-describedby={field?.describedBy}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabel || inlineLabel == null ? undefined : [field?.labelId, inlineId].filter(Boolean).join(' ')}
          value={query}
          placeholder={display || placeholder}
          disabled={disabled}
          className={s.input({ className: display && !open ? 'placeholder:text-fg' : '' })}
          onChange={(e) => {
            setQuery(e.target.value)
            if (!open) doOpen()
            setActive(0)
          }}
          onClick={doOpen}
          onKeyDown={onKey}
        />
      ) : (
        <span id={id ?? field?.id ?? (inlineLabel != null ? valueId : undefined)} className={cx('min-w-0 truncate px-0.5', fit ? 'flex-initial' : 'flex-1', !display && 'text-fg-4', disabled && 'text-fg-disabled')}>{display || placeholder}</span>
      )}
      {clearable && selected.length > 0 && !disabled && (
        <button type="button" className={s.btn()} aria-label={tr('clearSelection')} tabIndex={-1} onClick={(e) => (e.stopPropagation(), onChange?.(multiple ? [] : null))}>
          <BongIcon name="dismiss" size={14} strokeWidth={2} />
        </button>
      )}
      <span className={s.slot({ className: 'cursor-pointer' })} onClick={(e) => {
        e.stopPropagation()
        open ? close() : doOpen()
        if (searchable) input.current?.focus()
      }}>
        <BongIcon name="chevron-down" size={size === 'small' ? 16 : 20} />
      </span>
      {open &&
        <BongPortal>{
          <div
            id={listId}
            ref={list}
            data-bong-popup=""
            role="listbox"
            aria-multiselectable={multiple || undefined}
            style={{ ...style, maxHeight }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => e.stopPropagation()}
            className={cx(surfaceClass, 'bong-scroll flex flex-col gap-px overflow-y-auto p-1')}
          >
            {filtered.map((o, i) => {
              const head = o.group && o.group !== lastGroup
              lastGroup = o.group
              const on = isSel(o)
              return (
                <div key={`${String(o.value)}-${i}`} className="contents">
                  {head && <div className={cx('px-2 pt-2 pb-1 text-200 font-semibold text-fg-3', i > 0 && 'mt-1 border-t border-stroke-2')}>{o.group}</div>}
                  <div
                    role="option"
                    data-index={i}
                    aria-selected={on}
                    aria-disabled={o.disabled || undefined}
                    className={optionStyles({ active: i === active, disabled: !!o.disabled, className: optSize })}
                    onClick={() => pick(o)}
                    onMouseEnter={() => !o.disabled && setActive(i)}
                  >
                    {multiple ? (
                      <span className={cx('grid size-4 shrink-0 place-items-center box-border rounded-sm border text-fg-on-brand [&>svg]:size-3', on ? 'border-brand bg-brand' : 'border-stroke-accessible')}>
                        {on && <svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                      </span>
                    ) : (
                      <span className="grid size-4 shrink-0 place-items-center text-fg">{on && <BongIcon name="checkmark" size={16} strokeWidth={2} />}</span>
                    )}
                    {o.icon && <BongIcon name={o.icon} size={16} className="text-fg-3" />}
                    <span className="flex min-w-0 flex-col">
                      {renderOption ? renderOption(o, on) : (
                        <>
                          <span>{o.label}</span>
                          {o.description && <span className="text-200 text-fg-3">{o.description}</span>}
                        </>
                      )}
                    </span>
                  </div>
                </div>
              )
            })}
            {!filtered.length && <div className="p-2 text-fg-3 italic">{emptyText}</div>}
          </div>}</BongPortal>}
    </span>
  )
}
