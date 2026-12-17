import { useT } from '../provider/BongProvider'
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react'
import { cx } from '../hooks'
import { BongIcon } from './Icon'

export type TreeKey = string | number
export interface TreeNode {
  key: TreeKey
  label: string
  icon?: string
  disabled?: boolean
  /** Dòng phụ / số đếm bên phải */
  meta?: string | number
  children?: TreeNode[]
}
export interface TreeHandle { expandAll(): void; collapseAll(): void; focus(): void }

export interface TreeProps {
  nodes: TreeNode[]
  /** Checkbox, check cascade cha ↔ con */
  checkable?: boolean
  /** Danh sách key LÁ đang check */
  checked?: TreeKey[]
  onCheckedChange?: (keys: TreeKey[]) => void
  /** Node đang chọn (khi không checkable) */
  selected?: TreeKey | null
  onSelectedChange?: (key: TreeKey) => void
  /** Điều khiển nhánh đang mở (bỏ trống = tự quản) */
  expanded?: TreeKey[]
  onExpandedChange?: (keys: TreeKey[]) => void
  defaultExpandAll?: boolean
  /** Lọc theo từ khoá (không dấu); tự mở các nhánh khớp */
  filter?: string
  /** Chỉ cho chọn node lá */
  leafOnly?: boolean
  size?: 'small' | 'medium'
  emptyText?: string
  renderLabel?: (node: TreeNode) => ReactNode
  onNodeClick?: (node: TreeNode) => void
  className?: string
  ref?: Ref<TreeHandle>
}

const norm = (s: string) => s.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd')
export const leavesOf = (n: TreeNode): TreeNode[] => (n.children?.length ? n.children.flatMap(leavesOf) : [n])
const CHECK = <svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
const MIXED = <svg viewBox="0 0 12 12"><rect x="2.5" y="5.25" width="7" height="1.5" rx=".75" fill="currentColor" /></svg>

export function BongTree({
  nodes, checkable, checked = [], onCheckedChange, selected = null, onSelectedChange, expanded, onExpandedChange,
  defaultExpandAll, filter = '', leafOnly, size = 'medium', emptyText: emptyProp, renderLabel, onNodeClick, className, ref,
}: TreeProps) {
  const tr = useT()
  const emptyText = emptyProp ?? tr('noData')
  const { parentOf, allParents } = useMemo(() => {
    const m = new Map<TreeKey, TreeNode | null>()
    const ps: TreeKey[] = []
    const walk = (list: TreeNode[], p: TreeNode | null) =>
      list.forEach((n) => {
        m.set(n.key, p)
        if (n.children?.length) {
          ps.push(n.key)
          walk(n.children, n)
        }
      })
    walk(nodes, null)
    return { parentOf: m, allParents: ps }
  }, [nodes])
  const [inner, setInner] = useState<Set<TreeKey>>(() => new Set(expanded ?? (defaultExpandAll ? allParents : [])))
  useEffect(() => {
    if (expanded) setInner(new Set(expanded))
  }, [expanded?.join('|')])
  const setExp = (s: Set<TreeKey>) => {
    setInner(s)
    onExpandedChange?.([...s])
  }
  const toggleExpand = (n: TreeNode) => {
    const s = new Set(inner)
    s.has(n.key) ? s.delete(n.key) : s.add(n.key)
    setExp(s)
  }
  const list = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => ({ expandAll: () => setExp(new Set(allParents)), collapseAll: () => setExp(new Set()), focus: () => list.current?.focus() }))

  const q = norm(filter.trim())
  const matchSet = useMemo(() => {
    if (!q) return null
    const keep = new Set<TreeKey>()
    const walk = (n: TreeNode): boolean => {
      const self = norm(n.label).includes(q)
      const kid = (n.children ?? []).map(walk).some(Boolean)
      if (self || kid) keep.add(n.key)
      return self || kid
    }
    nodes.forEach(walk)
    return keep
  }, [nodes, q])

  type Row = { node: TreeNode; depth: number; hasChildren: boolean; open: boolean }
  const rows = useMemo(() => {
    const out: Row[] = []
    const walk = (l: TreeNode[], depth: number) =>
      l.forEach((node) => {
        if (matchSet && !matchSet.has(node.key)) return
        const hasChildren = !!node.children?.length
        const open = hasChildren && (!!matchSet || inner.has(node.key))
        out.push({ node, depth, hasChildren, open })
        if (open) walk(node.children!, depth + 1)
      })
    walk(nodes, 0)
    return out
  }, [nodes, matchSet, inner])

  const checkedSet = new Set(checked)
  const stateOf = (n: TreeNode): 'on' | 'off' | 'mixed' => {
    const ls = leavesOf(n).filter((l) => !l.disabled)
    if (!ls.length) return checkedSet.has(n.key) ? 'on' : 'off'
    const c = ls.filter((l) => checkedSet.has(l.key)).length
    return c === 0 ? 'off' : c === ls.length ? 'on' : 'mixed'
  }
  const toggleCheck = (n: TreeNode) => {
    if (n.disabled) return
    const ls = leavesOf(n).filter((l) => !l.disabled).map((l) => l.key)
    const s = new Set(checked)
    if (stateOf(n) === 'on') ls.forEach((k) => s.delete(k))
    else ls.forEach((k) => s.add(k))
    onCheckedChange?.([...s])
  }
  const onRow = (r: Row) => {
    const n = r.node
    if (n.disabled) return
    onNodeClick?.(n)
    if (checkable) return toggleCheck(n)
    if (leafOnly && r.hasChildren) return toggleExpand(n)
    onSelectedChange?.(n.key)
  }
  const [active, setActive] = useState<TreeKey | null>(null)
  const focusRow = (k: TreeKey) => {
    setActive(k)
    list.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(String(k))}"]`)?.scrollIntoView({ block: 'nearest' })
  }
  const parts = (label: string) => {
    if (!q) return label
    const i = norm(label).indexOf(q)
    if (i < 0) return label
    return (
      <>
        {label.slice(0, i)}
        <mark className="rounded-sm bg-highlight text-inherit">{label.slice(i, i + q.length)}</mark>
        {label.slice(i + q.length)}
      </>
    )
  }
  return (
    <div
      ref={list}
      role="tree"
      tabIndex={0}
      aria-multiselectable={checkable || undefined}
      className={cx('group/tree flex flex-col gap-px font-sans text-300 text-fg outline-none', className)}
      onFocus={() => {
        if (active === null && rows.length) setActive(selected !== null && rows.some((r) => r.node.key === selected) ? selected : rows[0].node.key)
      }}
      onKeyDown={(e) => {
        if (!rows.length) return
        let i = rows.findIndex((r) => r.node.key === active)
        if (i < 0) i = 0
        const r = rows[i]
        const k = e.key
        if (k === 'ArrowDown') focusRow(rows[Math.min(i + 1, rows.length - 1)].node.key)
        else if (k === 'ArrowUp') focusRow(rows[Math.max(i - 1, 0)].node.key)
        else if (k === 'Home') focusRow(rows[0].node.key)
        else if (k === 'End') focusRow(rows[rows.length - 1].node.key)
        else if (k === 'ArrowRight') {
          if (r.hasChildren && !r.open) toggleExpand(r.node)
          else if (r.open) focusRow(rows[i + 1].node.key)
        } else if (k === 'ArrowLeft') {
          if (r.open && !matchSet) toggleExpand(r.node)
          else {
            const p = parentOf.get(r.node.key)
            if (p) focusRow(p.key)
          }
        } else if (k === 'Enter' || k === ' ') onRow(r)
        else return
        e.preventDefault()
      }}
    >
      {rows.map((r) => {
        const st = checkable ? stateOf(r.node) : 'off'
        const sel = !checkable && selected === r.node.key
        return (
          <div
            key={r.node.key}
            role="treeitem"
            data-key={r.node.key}
            aria-level={r.depth + 1}
            aria-expanded={r.hasChildren ? r.open : undefined}
            aria-selected={!checkable ? sel : undefined}
            aria-checked={checkable ? (st === 'mixed' ? 'mixed' : st === 'on') : undefined}
            aria-disabled={r.node.disabled || undefined}
            style={{ paddingInlineStart: 4 + r.depth * 20 }}
            onClick={() => {
              setActive(r.node.key)
              onRow(r)
            }}
            className={cx(
              'relative flex cursor-pointer items-center gap-1.5 rounded pe-2 select-none',
              size === 'small' ? 'min-h-6 text-200' : 'min-h-8',
              r.node.disabled ? 'cursor-not-allowed text-fg-disabled' : 'hover:bg-hover active:bg-pressed',
              sel && "bg-selected font-semibold before:content-[''] before:absolute before:start-0 before:inset-y-2 before:w-[3px] before:rounded-sm before:bg-brand",
              active === r.node.key && 'group-focus-visible/tree:outline-2 group-focus-visible/tree:-outline-offset-2 group-focus-visible/tree:outline-focus',
            )}
          >
            {r.hasChildren ? (
              <button
                type="button"
                tabIndex={-1}
                aria-label={r.open ? tr('collapse') : tr('expand')}
                onClick={(e) => {
                  e.stopPropagation()
                  toggleExpand(r.node)
                }}
                className="grid size-5 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent p-0 text-fg-3 hover:bg-pressed hover:text-fg"
              >
                <BongIcon name="chevron-right" size={12} strokeWidth={2} className={cx('transition-transform duration-200 ease-decel', r.open && 'rotate-90')} />
              </button>
            ) : (
              <span className="size-5 shrink-0" />
            )}
            {checkable && (
              <span
                aria-hidden="true"
                className={cx(
                  'grid size-4 shrink-0 place-items-center box-border rounded-sm border text-fg-on-brand [&>svg]:size-3',
                  r.node.disabled ? 'border-stroke-disabled bg-disabled' : st !== 'off' ? 'border-brand bg-brand' : 'border-stroke-accessible bg-surface',
                )}
              >
                {st === 'on' ? CHECK : st === 'mixed' ? MIXED : null}
              </span>
            )}
            {r.node.icon && <BongIcon name={r.node.icon} size={16} className="text-fg-3" />}
            <span className="min-w-0 flex-1 truncate">{renderLabel ? renderLabel(r.node) : parts(r.node.label)}</span>
            {r.node.meta !== undefined && <span className="text-200 text-fg-3 tabular-nums">{r.node.meta}</span>}
          </div>
        )
      })}
      {!rows.length && <div className="p-2 text-fg-3 italic">{emptyText}</div>}
    </div>
  )
}
