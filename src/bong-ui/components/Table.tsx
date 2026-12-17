import { useBong, useT } from '../provider/BongProvider'
import { useMemo, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { cx, useControllable } from '../hooks'
import { BongCheckbox } from './Checkbox'
import { BongIcon } from './Icon'
import { BongSpinner } from './Spinner'

export interface TableColumn<R = any> {
  key: string
  title: ReactNode
  /** px (number) hoặc chuỗi CSS. Bắt buộc number nếu dùng fixed */
  width?: number | string
  minWidth?: number | string
  align?: 'left' | 'center' | 'right'
  /** Cho phép xuống dòng (mặc định 1 dòng) */
  wrap?: boolean
  /** number: canh phải + định dạng vi-VN; date: dd/MM/yyyy */
  type?: 'text' | 'number' | 'date'
  sortable?: boolean
  sortValue?: (row: R) => any
  format?: (value: any, row: R) => string
  /** Nội dung ô tuỳ biến */
  render?: (row: R, value: any, index: number) => ReactNode
  /** Tiêu đề tuỳ biến */
  renderHeader?: (column: TableColumn<R>) => ReactNode
  ellipsis?: boolean
  fixed?: 'left' | 'right'
}
export interface SortState { key: string; order: 'asc' | 'desc' }
export type TableKey = string | number

export interface TableProps<T extends Record<string, any>> {
  columns: TableColumn<T>[]
  rows: T[]
  rowKey?: string | ((row: T) => TableKey)
  selectionMode?: 'none' | 'single' | 'multiple'
  selected?: TableKey[]
  onSelectedChange?: (keys: TableKey[]) => void
  sort?: SortState | null
  onSortChange?: (s: SortState | null) => void
  /** client: tự sort; server: chỉ báo, dữ liệu do bạn sort */
  sortMode?: 'client' | 'server'
  size?: 'extra-small' | 'small' | 'medium'
  loading?: boolean
  emptyText?: ReactNode
  /** Bật cuộn + header dính */
  maxHeight?: number | string
  striped?: boolean
  bordered?: boolean
  rowClass?: (row: T, index: number) => string | undefined
  locale?: string
  footer?: ReactNode
  onRowClick?: (row: T, index: number, e: MouseEvent) => void
  onRowDoubleClick?: (row: T, index: number, e: MouseEvent) => void
  className?: string
}

const SELECT_W = 44
const px = (v?: number | string) => (v === undefined ? undefined : typeof v === 'number' ? `${v}px` : v)

export function BongTable<T extends Record<string, any>>({
  columns, rows, rowKey = 'id', selectionMode = 'none', selected = [], onSelectedChange, sort, onSortChange, sortMode = 'client',
  size = 'medium', loading, emptyText: emptyProp, maxHeight, striped, bordered, rowClass, locale: localeProp, footer,
  onRowClick, onRowDoubleClick, className,
}: TableProps<T>) {
  const ctxLocale = useBong().locale
  const locale = localeProp ?? ctxLocale
  const tr = useT()
  const emptyText = emptyProp ?? tr('noData')
  const keyOf = (r: T, i: number): TableKey => (typeof rowKey === 'function' ? rowKey(r) : (r[rowKey] ?? i))
  const [curSort, setSort] = useControllable<SortState | null>(sort, null, onSortChange)
  const [scrolledX, setScrolledX] = useState(false)
  const collator = useMemo(() => new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }), [locale])
  const nf = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }), [locale])
  const df = useMemo(() => new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }), [locale])

  const view = useMemo(() => {
    const s = curSort
    if (!s || sortMode === 'server') return rows
    const col = columns.find((c) => c.key === s.key)
    if (!col) return rows
    const get = col.sortValue ?? ((r: T) => r[col.key])
    const dir = s.order === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const va = get(a)
      const vb = get(b)
      if (va == null && vb == null) return 0
      if (va == null) return 1
      if (vb == null) return -1
      if (va instanceof Date || vb instanceof Date) return (+va - +vb) * dir
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
      return collator.compare(String(va), String(vb)) * dir
    })
  }, [rows, curSort, sortMode, columns, collator])

  const selSet = new Set(selected)
  const allKeys = view.map(keyOf)
  const allChecked = allKeys.length > 0 && allKeys.every((k) => selSet.has(k))
  const someChecked = !allChecked && allKeys.some((k) => selSet.has(k))
  const toggleRow = (k: TableKey) => {
    if (selectionMode === 'single') return onSelectedChange?.(selSet.has(k) ? [] : [k])
    onSelectedChange?.(selSet.has(k) ? selected.filter((x) => x !== k) : [...selected, k])
  }
  const display = (c: TableColumn<T>, r: T) => {
    const v = r[c.key]
    if (c.format) return c.format(v, r)
    if (v == null || v === '') return ''
    if (c.type === 'number' && typeof v === 'number') return nf.format(v)
    if (c.type === 'date') {
      const d = v instanceof Date ? v : new Date(v)
      return Number.isNaN(+d) ? String(v) : df.format(d)
    }
    return String(v)
  }
  const alignOf = (c: TableColumn<T>) => c.align ?? (c.type === 'number' ? 'right' : 'left')

  // cột ghim
  const fixed = useMemo(() => {
    const res: Record<string, { side: 'left' | 'right'; offset: number; edge: boolean }> = {}
    let left = selectionMode === 'multiple' ? SELECT_W : 0
    const ls = columns.filter((c) => c.fixed === 'left')
    ls.forEach((c, i) => {
      res[c.key] = { side: 'left', offset: left, edge: i === ls.length - 1 }
      left += typeof c.width === 'number' ? c.width : 0
    })
    let right = 0
    const rs = columns.filter((c) => c.fixed === 'right').reverse()
    rs.forEach((c, i) => {
      res[c.key] = { side: 'right', offset: right, edge: i === rs.length - 1 }
      right += typeof c.width === 'number' ? c.width : 0
    })
    return res
  }, [columns, selectionMode])
  const cellStyle = (c: TableColumn<T>): CSSProperties => {
    const f = fixed[c.key]
    return { width: px(c.width), minWidth: px(c.minWidth ?? c.width), maxWidth: c.ellipsis ? px(c.width) : undefined, textAlign: alignOf(c), ...(f ? { position: 'sticky', [f.side]: f.offset } : {}) }
  }
  const fixedCls = (c: TableColumn<T>, head: boolean) => {
    const f = fixed[c.key]
    if (!f) return head && maxHeight !== undefined ? 'sticky top-0 z-[2]' : ''
    return cx(
      head ? (maxHeight !== undefined ? 'sticky top-0 z-[4]' : 'z-[3]') : 'z-[1]',
      f.edge && f.side === 'left' && (scrolledX ? 'shadow-[inset_-1px_0_0_var(--bong-stroke-2),6px_0_6px_-4px_rgba(0,0,0,.12)]' : 'shadow-[inset_-1px_0_0_var(--bong-stroke-2)]'),
      f.edge && f.side === 'right' && 'shadow-[inset_1px_0_0_var(--bong-stroke-2)]',
    )
  }
  const pad = size === 'extra-small' ? 'px-2' : 'px-3'
  const tdH = size === 'medium' ? 'h-11' : size === 'small' ? 'h-[34px]' : 'h-7 text-200'
  const thH = size === 'extra-small' ? 'h-8 text-200' : 'h-10'
  const cellBase = cx('box-border border-b border-stroke-2 bg-surface text-start align-middle', pad, bordered && 'border-e last:border-e-0')
  const selStyle: CSSProperties = { width: SELECT_W, minWidth: SELECT_W, maxWidth: SELECT_W, left: 0, position: 'sticky' }
  const colCount = columns.length + (selectionMode === 'multiple' ? 1 : 0)
  return (
    <div
      tabIndex={0}
      className={cx('bong-scroll relative overflow-auto bg-surface font-sans text-300 text-fg focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--bong-focus)]', bordered && 'rounded border border-stroke-2', className)}
      style={{ maxHeight: px(maxHeight) }}
      onScroll={(e) => setScrolledX(e.currentTarget.scrollLeft > 0)}
    >
      <table className="w-full table-auto border-separate border-spacing-0" aria-busy={loading || undefined}>
        <thead>
          <tr>
            {selectionMode === 'multiple' && (
              <th className={cx(cellBase, thH, 'ps-3! pe-0! z-[3]', maxHeight !== undefined && 'top-0 z-[4]')} style={selStyle}>
                <BongCheckbox className="py-0" checked={allChecked} indeterminate={someChecked} aria-label={tr('selectAll')} onChange={() => onSelectedChange?.(allChecked ? selected.filter((k) => !allKeys.includes(k)) : [...new Set([...selected, ...allKeys])])} />
              </th>
            )}
            {columns.map((c) => {
              const on = curSort?.key === c.key
              const al = alignOf(c)
              return (
                <th key={c.key} scope="col" style={cellStyle(c)} aria-sort={on ? (curSort!.order === 'asc' ? 'ascending' : 'descending') : undefined} className={cx(cellBase, thH, 'font-semibold whitespace-nowrap text-fg', fixedCls(c, true))}>
                  {c.sortable ? (
                    <button
                      type="button"
                      onClick={() => setSort(!curSort || curSort.key !== c.key ? { key: c.key, order: 'asc' } : curSort.order === 'asc' ? { key: c.key, order: 'desc' } : null)}
                      className={cx('group/sort -mx-2 inline-flex h-full min-h-8 w-[calc(100%+16px)] cursor-pointer items-center gap-1 rounded border-0 bg-transparent px-2 text-inherit [font:inherit] hover:bg-hover focus-visible:ring-fluent', al === 'right' && 'justify-end', al === 'center' && 'justify-center')}
                    >
                      {c.renderHeader ? c.renderHeader(c) : c.title}
                      <BongIcon
                        name={on ? (curSort!.order === 'asc' ? 'arrow-up' : 'arrow-down') : 'arrow-sort'}
                        size={14}
                        strokeWidth={1.75}
                        className={cx('transition-opacity duration-100', on ? 'text-fg opacity-100' : 'text-fg-4 opacity-0 group-hover/sort:opacity-100')}
                      />
                    </button>
                  ) : (
                    <span>{c.renderHeader ? c.renderHeader(c) : c.title}</span>
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {view.map((r, i) => {
            const k = keyOf(r, i)
            const sel = selSet.has(k)
            const zebra = striped && i % 2 === 1 && !sel
            return (
              <tr
                key={k}
                aria-selected={selectionMode !== 'none' ? sel : undefined}
                className={cx(
                  'group/row transition-colors duration-100',
                  sel ? '[&>td]:bg-selected hover:[&>td]:bg-pressed' : 'hover:[&>td]:bg-hover active:[&>td]:bg-pressed',
                  zebra && '[&>td]:bg-surface-2',
                  rowClass?.(r, i),
                )}
                onClick={(e) => {
                  onRowClick?.(r, i, e)
                  if (selectionMode === 'single') toggleRow(k)
                }}
                onDoubleClick={(e) => onRowDoubleClick?.(r, i, e)}
              >
                {selectionMode === 'multiple' && (
                  <td className={cx(cellBase, tdH, 'z-[1] ps-3! pe-0!')} style={selStyle} onClick={(e) => e.stopPropagation()}>
                    <BongCheckbox className="py-0" checked={sel} aria-label={tr('selectRow')} onChange={() => toggleRow(k)} />
                  </td>
                )}
                {columns.map((c) => (
                  <td
                    key={c.key}
                    style={cellStyle(c)}
                    title={c.ellipsis ? display(c, r) : undefined}
                    className={cx(cellBase, tdH, fixedCls(c, false), c.wrap ? 'whitespace-normal' : 'whitespace-nowrap', c.ellipsis && 'truncate', c.type === 'number' && 'tabular-nums')}
                  >
                    {c.render ? c.render(r, r[c.key], i) : display(c, r)}
                  </td>
                ))}
              </tr>
            )
          })}
          {!view.length && !loading && (
            <tr>
              <td colSpan={colCount} className={cx(cellBase, 'bg-surface!')}>
                <div className="py-8 text-center text-fg-3">{emptyText}</div>
              </td>
            </tr>
          )}
        </tbody>
        {footer && <tfoot className="[&_td]:border-t [&_td]:border-stroke [&_td]:bg-surface-2 [&_td]:font-semibold [&_td]:px-3 [&_td]:h-10">{footer}</tfoot>}
      </table>
      {loading && (
        <div className={cx('z-[4] grid place-items-center bg-surface/60', view.length ? 'absolute inset-x-0 top-10 bottom-0' : 'relative h-30')}>
          <BongSpinner size="small" label={tr('loading')} />
        </div>
      )}
    </div>
  )
}
