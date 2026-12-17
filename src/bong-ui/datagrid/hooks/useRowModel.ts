import { useMemo, useState } from 'react'
import { evalRow } from '../../core/expression'
import type { FieldAccess, FilterKind } from '../../core/filtering'
import { aggregate, formatValue, optionLabel } from '../cells'
import type { GridColumn, GridSchema, Row, RowKey } from '../types'
import type { GridColumnsApi } from './useGridColumns'

// ② (a) MÔ HÌNH DÒNG — khoá, cây con (kể cả lazy), giá trị ô (công thức), chuỗi hiển thị, truy cập cho bộ lọc

/** Khoá so sánh cho lọc tập giá trị / nhóm */
export const setKey = (v: any) =>
  v === null || v === undefined || v === '' ? '' : v instanceof Date ? String(new Date(v.getFullYear(), v.getMonth(), v.getDate()).getTime()) : typeof v === 'object' ? String(v.name ?? JSON.stringify(v)) : String(v)

export function filterKindOf<T extends Row>(c: GridColumn<T>): FilterKind {
  if (typeof c.filter === 'string') return c.filter
  const cell = c.cell ?? 'text'
  if (['number', 'currency', 'percent', 'progress', 'heat', 'rating', 'trend'].includes(cell)) return 'number'
  if (['date', 'datetime'].includes(cell)) return 'date'
  if (['boolean', 'checkbox', 'switch'].includes(cell)) return 'boolean'
  if (['badge', 'status', 'tag', 'tags', 'user'].includes(cell) || c.editorOptions?.options) return 'set'
  return 'text'
}

export function useRowModel<T extends Row>(S: GridSchema<T>, cols: GridColumnsApi<T>, locale: string) {
  const mode = S.mode ?? 'flat'
  const ck = cols.childrenKey
  const keyOf = (r: T): RowKey => {
    const k = S.rowKey ?? 'id'
    return typeof k === 'function' ? k(r) : r[k]
  }
  // cây: con có sẵn hoặc đã lazy-load
  const [lazyKids, setLazyKids] = useState(() => new Map<RowKey, T[]>())
  const [loadingKids, setLoadingKids] = useState(() => new Set<RowKey>())
  const kids = (r: T): T[] => (mode === 'tree' ? ((r[ck] as T[] | undefined) ?? lazyKids.get(keyOf(r)) ?? []) : [])
  const canHaveKids = (r: T) => mode === 'tree' && (kids(r).length > 0 || (!!S.loadChildren && (S.hasChildren?.(r) ?? false) && !lazyKids.has(keyOf(r))))
  const leavesOfRow = (r: T): T[] => (kids(r).length ? kids(r).flatMap(leavesOfRow) : [r])

  // công thức có thể tham chiếu cột tính toán khác hoặc tiêu đề cột → resolver qua Proxy
  const exprRow = (r: T, depth = 0): any =>
    new Proxy(r, {
      get(target, name) {
        if (typeof name !== 'string') return undefined
        if (name in target) return (target as any)[name]
        const key = cols.keyByTitle.get(name) ?? name
        const col = cols.colByKey.get(key)
        if (col && depth < 8 && (col.value || col.expression)) return col.value ? col.value(r) : evalRow(col.expression!, exprRow(r, depth + 1))
        return (target as any)[key]
      },
      has: () => true,
    })
  const cellValue = (c: GridColumn<T>, r: T): any => {
    let v: any
    if (c.value) v = c.value(r)
    else if (c.expression) {
      try { v = evalRow(c.expression, exprRow(r)) } catch { v = null }
    } else v = r[c.key]
    // dòng cha của cây: ô trống có aggregate → tổng hợp từ lá
    if (mode === 'tree' && (v == null || v === '') && (c.aggregate || c.aggregateExpression) && kids(r).length) return aggregate(leavesOfRow(r), c, (x) => cellValue(c, x as T))
    return v
  }
  const isComputedCell = (c: GridColumn<T>, r: T) =>
    !!(c.value || c.expression) || (mode === 'tree' && kids(r).length > 0 && !!(c.aggregate || c.aggregateExpression) && (r[c.key] == null || r[c.key] === ''))
  const displayText = (c: GridColumn<T>, r: T): string => {
    const v = cellValue(c, r)
    if (c.format) return c.format(v, r)
    const opts = c.editorOptions?.options
    if (opts && (c.cell ?? 'text') === 'text') return Array.isArray(v) ? v.map((x) => optionLabel(opts, x) ?? x).join(', ') : (optionLabel(opts, v, c.editorOptions?.showPath) ?? (v == null ? '' : String(v)))
    return formatValue(v, c.cell, c.cellOptions, locale)
  }
  const access: FieldAccess = useMemo(
    () => ({
      raw: (r, f) => {
        const c = cols.colByKey.get(f)
        if (!c) return r[f]
        const v = cellValue(c, r as T)
        return filterKindOf(c) === 'set' ? (Array.isArray(v) ? v.map(setKey) : setKey(v)) : v
      },
      text: (r, f) => {
        const c = cols.colByKey.get(f)
        return c ? displayText(c, r as T) : String(r[f] ?? '')
      },
      kind: (f) => {
        const c = cols.colByKey.get(f)
        return c ? filterKindOf(c) : 'text'
      },
    }),
    [cols.colByKey, lazyKids, locale],
  )
  return { mode, keyOf, kids, canHaveKids, leavesOfRow, lazyKids, setLazyKids, loadingKids, setLoadingKids, exprRow, cellValue, isComputedCell, displayText, access }
}
export type RowModelApi<T extends Row> = ReturnType<typeof useRowModel<T>>
