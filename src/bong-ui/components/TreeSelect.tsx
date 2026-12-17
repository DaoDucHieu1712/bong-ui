import { useT } from '../provider/BongProvider'
import { BongPortal } from '../provider/BongProvider'
import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import { cx, useClickOutside, useField, useFloating } from '../hooks'
import { BongIcon } from './Icon'
import { controlStyles, surfaceClass } from './styles'
import { BongTree, leavesOf, type TreeHandle, type TreeKey, type TreeNode } from './Tree'

export interface TreeSelectProps {
  value?: TreeKey | TreeKey[] | null
  onChange?: (value: any) => void
  nodes: TreeNode[]
  multiple?: boolean
  /**
   * Giá trị trả về khi chọn nhiều:
   * - parent: gộp lên cha nếu chọn đủ con (gọn nhất — cơ cấu tổ chức)
   * - child: chỉ node lá
   * - all: mọi node được chọn đủ
   */
  checkStrategy?: 'parent' | 'child' | 'all'
  searchable?: boolean
  clearable?: boolean
  /** Chỉ chọn node lá (chọn 1) */
  leafOnly?: boolean
  defaultExpandAll?: boolean
  placeholder?: string
  size?: 'small' | 'medium' | 'large'
  appearance?: 'outline' | 'underline' | 'filled'
  disabled?: boolean
  invalid?: boolean
  maxHeight?: number
  maxLabels?: number
  /** Hiện đường dẫn đầy đủ (Cha / Con) khi chọn 1 */
  showPath?: boolean
  className?: string
  /** Mở popup ngay khi mount (dùng trong editor ô lưới) */
  defaultOpen?: boolean
  onClose?: () => void
  ref?: Ref<{ open(): void; close(): void; focus(): void }>
}

export function BongTreeSelect({
  value = null, onChange, nodes, multiple, checkStrategy = 'parent', searchable = true, clearable, leafOnly, defaultExpandAll,
  placeholder: placeholderProp, size: sizeProp, appearance = 'outline', disabled, invalid, maxHeight = 320, maxLabels = 2, showPath, className, defaultOpen, onClose, ref,
}: TreeSelectProps) {
  const tr = useT()
  const placeholder = placeholderProp ?? tr('selectPlaceholder')
  const field = useField()
  const popId = useId()
  const size = sizeProp ?? field?.size ?? 'medium'
  const isInvalid = !!invalid || !!field?.invalid
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const trigger = useRef<HTMLSpanElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const tree = useRef<TreeHandle>(null)
  const { style } = useFloating(trigger, pop, open, { placement: 'bottom-start', matchWidth: true })

  const index = useMemo(() => {
    const m = new Map<TreeKey, { node: TreeNode; parent: TreeNode | null }>()
    const walk = (l: TreeNode[], p: TreeNode | null) => l.forEach((n) => (m.set(n.key, { node: n, parent: p }), n.children && walk(n.children, n)))
    walk(nodes, null)
    return m
  }, [nodes])
  const pathOf = (k: TreeKey) => {
    const parts: string[] = []
    let cur = index.get(k)
    while (cur) {
      parts.unshift(cur.node.label)
      cur = cur.parent ? index.get(cur.parent.key) : undefined
    }
    return parts.join(' / ')
  }
  const arr: TreeKey[] = Array.isArray(value) ? value : []
  const leafChecked = useMemo(() => {
    const s = new Set<TreeKey>()
    arr.forEach((k) => {
      const hit = index.get(k)
      if (hit) leavesOf(hit.node).forEach((l) => !l.disabled && s.add(l.key))
    })
    return [...s]
  }, [arr.join('|'), index])
  const fromLeaves = (leaves: TreeKey[]) => {
    const set = new Set(leaves)
    const full = (n: TreeNode) => {
      const ls = leavesOf(n).filter((l) => !l.disabled)
      return ls.length > 0 && ls.every((l) => set.has(l.key))
    }
    const out: TreeKey[] = []
    const walk = (l: TreeNode[], parentFull: boolean) =>
      l.forEach((n) => {
        const f = full(n)
        if (checkStrategy === 'child') {
          if (!n.children?.length && set.has(n.key)) out.push(n.key)
        } else if (checkStrategy === 'all') {
          if (f) out.push(n.key)
        } else if (f && !parentFull) out.push(n.key)
        if (n.children) walk(n.children, checkStrategy === 'parent' ? parentFull || f : false)
      })
    walk(nodes, false)
    return out
  }
  const display = (() => {
    if (multiple) {
      const labels = arr.map((k) => index.get(k)?.node.label).filter(Boolean) as string[]
      if (!labels.length) return ''
      const shown = labels.slice(0, maxLabels).join(', ')
      return labels.length > maxLabels ? `${shown} +${labels.length - maxLabels}` : shown
    }
    if (value == null || Array.isArray(value)) return ''
    return showPath ? pathOf(value) : (index.get(value)?.node.label ?? '')
  })()
  const hasValue = multiple ? arr.length > 0 : value != null
  const initialExpanded = useMemo(() => {
    const keys = multiple ? arr : value != null ? [value as TreeKey] : []
    const out = new Set<TreeKey>()
    keys.forEach((k) => {
      let cur = index.get(k)?.parent
      while (cur) {
        out.add(cur.key)
        cur = index.get(cur.key)?.parent ?? null
      }
    })
    return [...out]
  }, [open])

  const doOpen = () => {
    if (disabled || open) return
    setOpen(true)
    setQuery('')
  }
  const close = () => {
    if (!open) return
    setOpen(false)
    onClose?.()
  }
  useEffect(() => {
    if (open) requestAnimationFrame(() => (searchable ? search.current?.focus() : tree.current?.focus()))
  }, [open])
  useEffect(() => {
    if (defaultOpen) doOpen()
  }, [])
  useClickOutside([trigger, pop], close, open)
  useImperativeHandle(ref, () => ({ open: doOpen, close, focus: () => trigger.current?.focus() }))
  const s = controlStyles({ size, appearance, invalid: isInvalid, disabled: !!disabled, open })

  return (
    <span
      ref={trigger}
      id={field?.id}
      role="combobox"
      tabIndex={disabled ? undefined : 0}
      aria-expanded={open}
      aria-controls={open ? popId : undefined}
      aria-labelledby={field?.labelId}
      aria-haspopup="tree"
      aria-invalid={isInvalid || undefined}
      aria-describedby={field?.describedBy}
      className={s.root({ className: cx('cursor-pointer select-none focus-visible:outline-none focus-visible:after:scale-x-100', disabled && 'cursor-not-allowed', className) })}
      onClick={() => (open ? close() : doOpen())}
      onKeyDown={(e) => {
        if (!open && ['ArrowDown', 'Enter', ' '].includes(e.key)) {
          e.preventDefault()
          doOpen()
        }
      }}
    >
      <span title={display} className={cx('min-w-0 flex-1 truncate px-0.5', !display && 'text-fg-4', disabled && 'text-fg-disabled')}>{display || placeholder}</span>
      {clearable && hasValue && !disabled && (
        <button type="button" className={s.btn()} aria-label={tr('clearSelection')} tabIndex={-1} onClick={(e) => (e.stopPropagation(), onChange?.(multiple ? [] : null))}>
          <BongIcon name="dismiss" size={14} strokeWidth={2} />
        </button>
      )}
      <span className={s.slot()}><BongIcon name="chevron-down" size={size === 'small' ? 16 : 20} /></span>
      {open &&
        <BongPortal>{
          <div
            id={popId}
            ref={pop}
            data-bong-popup=""
            style={style}
            className={cx(surfaceClass, 'flex min-w-65 cursor-default flex-col p-1')}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                close()
                trigger.current?.focus()
              } else if (e.key === 'ArrowDown' && e.target === search.current) {
                e.preventDefault()
                tree.current?.focus()
              }
            }}
          >
            {searchable && (
              <div className="mb-1 flex h-8 items-center gap-1.5 border-b border-stroke-2 px-2 text-fg-3">
                <BongIcon name="search" size={16} />
                <input ref={search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr('searchEllipsis')} aria-label={tr('searchTree')} className="flex-1 border-0 bg-transparent text-fg outline-0 [font:inherit] placeholder:text-fg-4" />
              </div>
            )}
            <div className="bong-scroll overflow-y-auto" style={{ maxHeight }}>
              <BongTree
                ref={tree}
                nodes={nodes}
                checkable={multiple}
                checked={leafChecked}
                selected={multiple ? null : (value as TreeKey | null)}
                expanded={defaultExpandAll ? undefined : initialExpanded}
                defaultExpandAll={defaultExpandAll}
                filter={query}
                leafOnly={leafOnly}
                size={size === 'small' ? 'small' : 'medium'}
                emptyText={tr('notFound')}
                onCheckedChange={(l) => onChange?.(fromLeaves(l))}
                onSelectedChange={(k) => {
                  onChange?.(k)
                  close()
                  trigger.current?.focus()
                }}
              />
            </div>
            {multiple && (
              <div className="mt-1 flex items-center gap-3 border-t border-stroke-2 px-2 pt-2 pb-1 text-200 text-fg-3">
                <span className="me-auto">{tr('selectedCount', leafChecked.length)}</span>
                <button type="button" className="bong-link text-200" onClick={() => tree.current?.expandAll()}>{tr('expandAll')}</button>
                <button type="button" className="bong-link text-200" onClick={() => tree.current?.collapseAll()}>{tr('collapseAll')}</button>
              </div>
            )}
          </div>}</BongPortal>}
    </span>
  )
}
