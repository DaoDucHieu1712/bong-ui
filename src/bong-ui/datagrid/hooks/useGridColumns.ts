import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { isNumericType } from '../cells'
import type { GridColumn, GridSchema, Row } from '../types'

// ① CỘT — thứ tự, ẩn/hiện, ghim, độ rộng, header nhiều tầng, vị trí sticky

export type Pin = 'left' | 'right' | null
export type SpecialKey = 'detail' | 'select' | 'rownum'
export interface HeadCell<T extends Row> { col: GridColumn<T>; colspan: number; rowspan: number; leaf: boolean; first: GridColumn<T>; last: GridColumn<T>; top: string }

export const SPECIAL_W: Record<SpecialKey, number> = { detail: 32, select: 40, rownum: 52 }
const DEFAULT_W: Record<string, number> = {
  checkbox: 84, switch: 84, boolean: 72, rating: 110, heat: 76, number: 120, currency: 140, percent: 100, date: 116, datetime: 150, time: 84,
  user: 180, badge: 130, status: 130, tag: 120, tags: 180, sparkline: 104, progress: 150, actions: 96, image: 64, barcode: 150, trend: 90, link: 120, icon: 60,
}
export const leavesOfCol = <T extends Row>(c: GridColumn<T>): GridColumn<T>[] => (c.children?.length ? c.children.flatMap(leavesOfCol) : [c])
const depthOfCol = <T extends Row>(c: GridColumn<T>): number => (c.children?.length ? 1 + Math.max(...c.children.map(depthOfCol)) : 1)
const humanize = (k: string) => k.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())

/** Suy kiểu cột từ dữ liệu (autoColumns) */
export function inferColumns<T extends Row>(rows: T[], childrenKey: string): GridColumn<T>[] {
  const sample = rows.slice(0, 50)
  const keys: string[] = []
  sample.forEach((r) => Object.keys(r).forEach((k) => !keys.includes(k) && k !== childrenKey && keys.push(k)))
  return keys.map((key) => {
    const v = sample.map((r) => r[key]).find((x) => x !== null && x !== undefined && x !== '')
    let cell: GridColumn<T>['cell'] = 'text'
    if (typeof v === 'number') cell = /amount|price|loss|budget|cost|tien|gia|von|plan|actual/i.test(key) ? 'currency' : /rate|percent|ratio|pct|ty_?le/i.test(key) ? 'percent' : 'number'
    else if (typeof v === 'boolean') cell = 'boolean'
    else if (v instanceof Date || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v))) cell = 'date'
    else if (Array.isArray(v)) cell = v.every((x) => typeof x === 'number') ? 'sparkline' : 'tags'
    else if (typeof v === 'string' && /^https?:\/\/.+\.(png|jpe?g|gif|webp|svg)$/i.test(v)) cell = 'image'
    return { key, title: humanize(key), cell, sortable: true }
  })
}

export const alignOf = <T extends Row>(c: GridColumn<T>) =>
  c.align ??
  (isNumericType(c.cell) && c.cell !== 'rating' && c.cell !== 'heat'
    ? 'right'
    : ['checkbox', 'switch', 'boolean', 'rating', 'heat', 'icon', 'actions', 'image', 'barcode'].includes(c.cell ?? '')
      ? 'center'
      : 'left')
export const justify = <T extends Row>(c: GridColumn<T>) => ({ left: 'justify-start', right: 'justify-end', center: 'justify-center' })[alignOf(c)]

export function useGridColumns<T extends Row>(S: GridSchema<T>, sourceRows: T[], opts: { hasDetail: boolean; selection: string }) {
  const childrenKey = S.childrenKey ?? 'children'
  const [extraCols, setExtraCols] = useState<GridColumn<T>[]>([])
  const auto = !S.columns?.length && !!S.autoColumns
  const autoCols = useMemo(() => (auto ? inferColumns(sourceRows, childrenKey) : null), [auto, auto ? sourceRows : null])
  const baseCols = useMemo(() => [...(autoCols ?? S.columns ?? []), ...extraCols], [autoCols, S.columns, extraCols])

  const { allLeaves, colByKey, keyByTitle, topOfLeaf } = useMemo(() => {
    const allLeaves = baseCols.flatMap(leavesOfCol)
    const colByKey = new Map(allLeaves.map((c) => [c.key, c]))
    const keyByTitle = new Map(allLeaves.map((c) => [c.title, c.key]))
    const topOfLeaf = new Map<string, string>()
    baseCols.forEach((top) => leavesOfCol(top).forEach((l) => topOfLeaf.set(l.key, top.key)))
    return { allLeaves, colByKey, keyByTitle, topOfLeaf }
  }, [baseCols])

  // trạng thái cột người dùng thay đổi được
  const [colOrder, setColOrder] = useState<string[]>([])
  const [hidden, setHidden] = useState<Set<string>>(() => new Set())
  const [pinned, setPinned] = useState<Record<string, Pin>>({})
  const [widths, setWidths] = useState<Record<string, number>>({})
  // lần đầu thấy 1 cột: lấy hidden / fixed mặc định từ schema
  const seen = useRef(new Set<string>())
  const fresh: { hide: string[]; pin: Record<string, Pin> } = { hide: [], pin: {} }
  const visit = (c: GridColumn<T>) => {
    if (!seen.current.has(c.key)) {
      if (c.hidden) fresh.hide.push(c.key)
      if (c.fixed && pinned[c.key] === undefined) fresh.pin[c.key] = c.fixed
    }
    c.children?.forEach(visit)
  }
  baseCols.forEach(visit)
  if (fresh.hide.length || Object.keys(fresh.pin).length) {
    baseCols.forEach(function mark(c: GridColumn<T>) { seen.current.add(c.key); c.children?.forEach(mark) })
    if (fresh.hide.length) setHidden((h) => new Set([...h, ...fresh.hide]))
    if (Object.keys(fresh.pin).length) setPinned((p) => ({ ...fresh.pin, ...p }))
  } else baseCols.forEach(function mark(c: GridColumn<T>) { seen.current.add(c.key); c.children?.forEach(mark) })

  // thứ tự: giữ thứ tự người dùng, cột mới nối cuối
  const order = useMemo(() => {
    const keys = baseCols.map((c) => c.key)
    const o = colOrder.filter((k) => keys.includes(k))
    keys.forEach((k) => !o.includes(k) && o.push(k))
    return o
  }, [baseCols, colOrder])

  const pinOf = (topKey: string): Pin => pinned[topKey] ?? null
  const orderedTop = useMemo(() => {
    const byKey = new Map(baseCols.map((c) => [c.key, c]))
    const list = order.map((k) => byKey.get(k)).filter(Boolean) as GridColumn<T>[]
    return [...list.filter((c) => pinOf(c.key) === 'left'), ...list.filter((c) => !pinOf(c.key)), ...list.filter((c) => pinOf(c.key) === 'right')]
  }, [baseCols, order, pinned])
  const visibleTop = useMemo(() => {
    const strip = (c: GridColumn<T>): GridColumn<T> | null => {
      if (hidden.has(c.key)) return null
      if (!c.children?.length) return c
      const kids = c.children.map(strip).filter(Boolean) as GridColumn<T>[]
      return kids.length ? { ...c, children: kids } : null
    }
    return orderedTop.map(strip).filter(Boolean) as GridColumn<T>[]
  }, [orderedTop, hidden])
  const leafCols = useMemo(() => visibleTop.flatMap(leavesOfCol), [visibleTop])
  const leafIndex = useMemo(() => new Map(leafCols.map((c, i) => [c.key, i])), [leafCols])
  const leafPin = (c: GridColumn<T>) => pinOf(topOfLeaf.get(c.key) ?? c.key)
  const widthOf = (c: GridColumn<T>) => Math.max(c.minWidth ?? 48, Math.min(c.maxWidth ?? 2000, widths[c.key] ?? c.width ?? DEFAULT_W[c.cell ?? ''] ?? 180))

  // cột đặc biệt đầu bảng (luôn ghim)
  const specials: SpecialKey[] = []
  if (S.rowNumbers) specials.push('rownum')
  if (opts.selection === 'multiple') specials.push('select')
  if (opts.hasDetail) specials.push('detail')
  const specialOffset = (k: SpecialKey) => specials.slice(0, specials.indexOf(k)).reduce((a, x) => a + SPECIAL_W[x], 0)
  const specialsW = specials.reduce((a, x) => a + SPECIAL_W[x], 0)

  // header nhiều tầng
  const headDepth = Math.max(1, ...visibleTop.map(depthOfCol))
  const headerRows = useMemo(() => {
    const rows: HeadCell<T>[][] = Array.from({ length: headDepth }, () => [])
    const walk = (cs: GridColumn<T>[], lv: number, top?: string) =>
      cs.forEach((c) => {
        const leaves = leavesOfCol(c)
        const cell = { col: c, colspan: leaves.length, rowspan: 1, leaf: !c.children?.length, first: leaves[0], last: leaves[leaves.length - 1], top: top ?? c.key }
        if (c.children?.length) {
          rows[lv].push(cell)
          walk(c.children, lv + 1, top ?? c.key)
        } else rows[lv].push({ ...cell, rowspan: headDepth - lv })
      })
    walk(visibleTop, 0)
    return rows
  }, [visibleTop, headDepth])

  // vị trí ghim (sticky)
  const pinOffsets = useMemo(() => {
    const res = new Map<string, { side: 'left' | 'right'; offset: number; edge: boolean }>()
    let left = specialsW
    const L = leafCols.filter((c) => leafPin(c) === 'left')
    L.forEach((c, i) => {
      res.set(c.key, { side: 'left', offset: left, edge: i === L.length - 1 })
      left += widthOf(c)
    })
    let right = 0
    const R = leafCols.filter((c) => leafPin(c) === 'right').reverse()
    R.forEach((c, i) => {
      res.set(c.key, { side: 'right', offset: right, edge: i === R.length - 1 })
      right += widthOf(c)
    })
    return res
  }, [leafCols, pinned, widths, specialsW])
  const pinnedLeftW = specialsW + leafCols.filter((c) => leafPin(c) === 'left').reduce((a, c) => a + widthOf(c), 0)
  const pinnedRightW = leafCols.filter((c) => leafPin(c) === 'right').reduce((a, c) => a + widthOf(c), 0)
  const stickyStyle = (c: GridColumn<T>): CSSProperties => {
    const p = pinOffsets.get(c.key)
    return p ? { position: 'sticky', [p.side === 'left' ? 'insetInlineStart' : 'insetInlineEnd']: p.offset } : {}
  }
  const resetColumns = () => {
    setColOrder(baseCols.map((c) => c.key))
    const h = new Set<string>()
    const p: Record<string, Pin> = {}
    const v = (c: GridColumn<T>) => (c.hidden && h.add(c.key), c.children?.forEach(v))
    baseCols.forEach((c) => (v(c), c.fixed && (p[c.key] = c.fixed)))
    setHidden(h)
    setPinned(p)
    setWidths({})
  }
  return {
    childrenKey, baseCols, allLeaves, colByKey, keyByTitle, topOfLeaf, extraCols, setExtraCols,
    colOrder: order, setColOrder, hidden, setHidden, pinned, setPinned, widths, setWidths, resetColumns,
    pinOf, orderedTop, visibleTop, leafCols, leafIndex, leafPin, widthOf,
    specials, specialOffset, specialsW, headDepth, headerRows, pinOffsets, pinnedLeftW, pinnedRightW, stickyStyle,
  }
}
export type GridColumnsApi<T extends Row> = ReturnType<typeof useGridColumns<T>>
