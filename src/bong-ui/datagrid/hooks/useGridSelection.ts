import { useMemo, useRef, useState } from 'react'
import { isNumericType } from '../cells'
import type { GridColumn, GridSchema, Row, RowKey } from '../types'
import type { GridColumnsApi } from './useGridColumns'
import type { DataRow, PipelineApi } from './useGridPipeline'
import type { RowModelApi } from './useRowModel'

// ④ CHỌN Ô / VÙNG / DÒNG — ô đang focus, vùng chọn kiểu Excel, chọn dòng (shift), chọn theo nhóm

export type CellPos = { rk: RowKey; ck: string }

export function useGridSelection<T extends Row>(
  S: GridSchema<T>, cols: GridColumnsApi<T>, m: RowModelApi<T>, p: PipelineApi<T>,
  sel: { selected: RowKey[]; onSelectedChange?: (keys: RowKey[]) => void },
) {
  const selection = S.selection ?? 'none'
  const cellSel = S.cellSelection !== false
  const selSet = useMemo(() => new Set(sel.selected), [sel.selected])
  const navRows = useMemo(() => [...p.frozenRows, ...p.bodyRows].filter((d): d is DataRow<T> => d.t === 'row'), [p.frozenRows, p.bodyRows])
  const navRowIndex = useMemo(() => new Map(navRows.map((d, i) => [d.key, i])), [navRows])
  const navCols = cols.leafCols
  const [anchor, setAnchor] = useState<CellPos | null>(null)
  const [focus, setFocus] = useState<CellPos | null>(null)
  const setBoth = (c: CellPos | null) => (setAnchor(c), setFocus(c))

  const rangeRect = useMemo(() => {
    if (!anchor || !focus) return null
    const r1 = navRowIndex.get(anchor.rk)
    const r2 = navRowIndex.get(focus.rk)
    const c1 = cols.leafIndex.get(anchor.ck)
    const c2 = cols.leafIndex.get(focus.ck)
    if (r1 === undefined || r2 === undefined || c1 === undefined || c2 === undefined) return null
    return { r1: Math.min(r1, r2), r2: Math.max(r1, r2), c1: Math.min(c1, c2), c2: Math.max(c1, c2) }
  }, [anchor, focus, navRowIndex, cols.leafIndex])
  const rangeSize = rangeRect ? (rangeRect.r2 - rangeRect.r1 + 1) * (rangeRect.c2 - rangeRect.c1 + 1) : 0
  const inRange = (rk: RowKey, ck: string) => {
    const r = rangeRect
    if (!r || rangeSize < 2) return false
    const ri = navRowIndex.get(rk)
    const ci = cols.leafIndex.get(ck)
    return ri !== undefined && ci !== undefined && ri >= r.r1 && ri <= r.r2 && ci >= r.c1 && ci <= r.c2
  }
  const isActive = (rk: RowKey, ck: string) => focus?.rk === rk && focus?.ck === ck
  const rangeCells = () => {
    const r = rangeRect
    if (!r) return { rows: [] as T[], cols: [] as GridColumn<T>[] }
    return { rows: navRows.slice(r.r1, r.r2 + 1).map((d) => d.row), cols: navCols.slice(r.c1, r.c2 + 1) }
  }
  const rangeStats = useMemo(() => {
    if (rangeSize < 2) return null
    const { rows, cols: cs } = rangeCells()
    const nums: number[] = []
    let count = 0
    rows.forEach((r) =>
      cs.forEach((c) => {
        const v = m.cellValue(c, r)
        if (v !== null && v !== undefined && v !== '') count++
        if (typeof v === 'number' && isNumericType(c.cell ?? 'number')) nums.push(v)
      }),
    )
    if (!nums.length) return { count, sum: null as number | null, avg: null as number | null, min: null as number | null, max: null as number | null }
    const sum = nums.reduce((a, b) => a + b, 0)
    return { count, sum, avg: sum / nums.length, min: Math.min(...nums), max: Math.max(...nums) }
  }, [rangeRect, navRows])

  const dragging = useRef(false)
  const selectAllCells = () => {
    if (!navRows.length || !navCols.length) return
    setAnchor({ rk: navRows[0].key, ck: navCols[0].key })
    setFocus({ rk: navRows[navRows.length - 1].key, ck: navCols[navCols.length - 1].key })
  }
  const selectRowRange = (d: DataRow<T>) => {
    setAnchor({ rk: d.key, ck: navCols[0].key })
    setFocus({ rk: d.key, ck: navCols[navCols.length - 1].key })
  }

  // chọn dòng
  const allRowKeys = useMemo(() => {
    if (m.mode !== 'tree') return p.filteredRows.map(m.keyOf)
    const out: RowKey[] = []
    const walk = (l: T[]) => l.forEach((r) => (!p.treeKeep || p.treeKeep.has(m.keyOf(r))) && (out.push(m.keyOf(r)), walk(m.kids(r))))
    walk(p.filteredRows)
    return out
  }, [p.filteredRows, p.treeKeep, m.lazyKids])
  const allChecked = allRowKeys.length > 0 && allRowKeys.every((k) => selSet.has(k))
  const someChecked = !allChecked && allRowKeys.some((k) => selSet.has(k))
  const emit = (keys: RowKey[]) => sel.onSelectedChange?.(keys)
  const toggleAllRows = () => emit(allChecked ? [] : [...allRowKeys])
  const lastSel = useRef(-1)
  const toggleRowSel = (row: T, shift = false) => {
    const k = m.keyOf(row)
    if (selection === 'single') return emit(selSet.has(k) ? [] : [k])
    const idx = navRowIndex.get(k) ?? -1
    if (shift && lastSel.current >= 0 && idx >= 0) {
      const [a, b] = [Math.min(lastSel.current, idx), Math.max(lastSel.current, idx)]
      const s = new Set(sel.selected)
      navRows.slice(a, b + 1).forEach((d) => s.add(d.key))
      return emit([...s])
    }
    lastSel.current = idx
    const sub = (x: T): T[] => [x, ...m.kids(x).flatMap(sub)]
    const subtree = m.mode === 'tree' ? sub(row).map(m.keyOf) : [k]
    const s = new Set(sel.selected)
    if (s.has(k)) subtree.forEach((x) => s.delete(x))
    else subtree.forEach((x) => s.add(x))
    emit([...s])
  }
  const groupSelState = (rows: T[]) => {
    const n = rows.filter((r) => selSet.has(m.keyOf(r))).length
    return n === 0 ? 'off' : n === rows.length ? 'on' : 'mixed'
  }
  const toggleGroupSel = (rows: T[]) => {
    const keys = rows.map(m.keyOf)
    const all = keys.every((k) => selSet.has(k))
    const s = new Set(sel.selected)
    keys.forEach((k) => (all ? s.delete(k) : s.add(k)))
    emit([...s])
  }
  return {
    selection, cellSel, selSet, navRows, navRowIndex, navCols, anchor, setAnchor, focus, setFocus, setBoth,
    rangeRect, rangeSize, inRange, isActive, rangeCells, rangeStats, dragging, selectAllCells, selectRowRange,
    allRowKeys, allChecked, someChecked, toggleAllRows, toggleRowSel, groupSelState, toggleGroupSel,
  }
}
export type SelectionApi<T extends Row> = ReturnType<typeof useGridSelection<T>>
