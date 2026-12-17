import { useEffect, useMemo, useState, type RefObject } from 'react'
import type { GridColumn, GridSchema, Row } from '../types'
import type { GridColumnsApi } from './useGridColumns'
import type { DataRow, DRow, PipelineApi } from './useGridPipeline'
import type { RowModelApi } from './useRowModel'

// ③ HIỂN THỊ — virtual hoá dòng & cột, gộp ô, danh sách cần vẽ

export type RCol<T extends Row> = { t: 'col'; col: GridColumn<T> } | { t: 'gap'; key: string; width: number }
export type RCell<T extends Row> = { rc: RCol<T>; span: number; rowspan: number; skip: boolean }
export type RItem<T extends Row> = { kind: 'spacer'; key: string; h: number } | { kind: 'd'; key: string; d: DRow<T>; bi: number; fi: number }

export function useGridVirtual<T extends Row>(
  S: GridSchema<T>, viewport: RefObject<HTMLDivElement | null>, root: RefObject<HTMLDivElement | null>,
  cols: GridColumnsApi<T>, m: RowModelApi<T>, p: PipelineApi<T>, sizes: { rh: number; hh: number; hasDetail: boolean; dir: 'ltr' | 'rtl'; cardMode: boolean },
) {
  const [scroll, setScroll] = useState({ top: 0, left: 0 })
  const [view, setView] = useState({ h: 600, w: 1000, rootW: 1200 })
  useEffect(() => {
    const ro = new ResizeObserver(() =>
      setView({ h: viewport.current?.clientHeight ?? 600, w: viewport.current?.clientWidth ?? 1000, rootW: root.current?.clientWidth ?? 1200 }),
    )
    if (root.current) ro.observe(root.current)
    if (viewport.current) ro.observe(viewport.current)
    return () => ro.disconnect()
  }, [sizes.cardMode])
  const onScrollPos = () => {
    const vp = viewport.current
    if (!vp) return
    setScroll({ top: vp.scrollTop, left: sizes.dir === 'rtl' ? Math.abs(vp.scrollLeft) : vp.scrollLeft })
  }

  const { bodyRows } = p
  const detailH = S.detail?.height ?? 220
  const virtualOn = S.virtual === true || (S.virtual !== false && bodyRows.length > 300)
  const offsets = useMemo(() => {
    if (!virtualOn) return null
    const o = new Float64Array(bodyRows.length + 1)
    for (let i = 0; i < bodyRows.length; i++) o[i + 1] = o[i] + (sizes.hasDetail && bodyRows[i].t === 'detail' ? detailH : sizes.rh)
    return o
  }, [virtualOn, bodyRows, sizes.rh, detailH, sizes.hasDetail])
  const overscan = S.overscan ?? 8
  const [w0, w1] = useMemo(() => {
    const o = offsets
    if (!o) return [0, bodyRows.length]
    const top = Math.max(0, scroll.top - sizes.hh * cols.headDepth)
    const bottom = top + view.h
    const find = (y: number) => {
      let lo = 0
      let hi = bodyRows.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (o[mid + 1] <= y) lo = mid + 1
        else hi = mid
      }
      return lo
    }
    return [Math.max(0, find(top) - overscan), Math.min(bodyRows.length, find(bottom) + overscan + 1)]
  }, [offsets, scroll.top, view.h, bodyRows.length, overscan, sizes.hh, cols.headDepth])
  const padTop = offsets ? offsets[w0] : 0
  const padBottom = offsets ? offsets[bodyRows.length] - offsets[w1] : 0

  // virtual hoá cột (chỉ khi header 1 tầng)
  const colVirtualOn = !!S.virtualColumns && cols.headDepth === 1
  const renderCols = useMemo<RCol<T>[]>(() => {
    if (!colVirtualOn) return cols.leafCols.map((col) => ({ t: 'col', col }))
    const left = cols.leafCols.filter((c) => cols.leafPin(c) === 'left')
    const right = cols.leafCols.filter((c) => cols.leafPin(c) === 'right')
    const mid = cols.leafCols.filter((c) => !cols.leafPin(c))
    const from = scroll.left
    const to = from + view.w - cols.pinnedLeftW - cols.pinnedRightW
    let x = 0
    let i0 = -1
    let i1 = mid.length
    mid.forEach((c, i) => {
      const w = cols.widthOf(c)
      if (i0 < 0 && x + w >= from - 300) i0 = i
      if (x <= to + 300) i1 = i + 1
      x += w
    })
    i0 = Math.max(0, i0)
    const before = mid.slice(0, i0).reduce((a, c) => a + cols.widthOf(c), 0)
    const after = mid.slice(i1).reduce((a, c) => a + cols.widthOf(c), 0)
    return [
      ...left.map((col) => ({ t: 'col' as const, col })),
      ...(before ? [{ t: 'gap' as const, key: 'gap-l', width: before }] : []),
      ...mid.slice(i0, i1).map((col) => ({ t: 'col' as const, col })),
      ...(after ? [{ t: 'gap' as const, key: 'gap-r', width: after }] : []),
      ...right.map((col) => ({ t: 'col' as const, col })),
    ]
  }, [colVirtualOn, cols.leafCols, cols.widths, cols.pinned, scroll.left, view.w])
  const renderLeaves = useMemo(() => renderCols.filter((x): x is { t: 'col'; col: GridColumn<T> } => x.t === 'col').map((x) => x.col), [renderCols])
  const tableWidth = cols.specialsW + cols.leafCols.reduce((a, c) => a + cols.widthOf(c), 0)
  const totalColspan = cols.specials.length + renderCols.length

  // gộp dọc (merge) + ngang (colSpan) — tắt khi virtual (không đo được chiều cao)
  const mergeSpans = useMemo(() => {
    const ms = new Map<string, number>()
    if (virtualOn) return ms
    cols.leafCols.filter((c) => c.merge).forEach((c) => {
      let start = -1
      let prev: string | null = null
      const close = (end: number) => {
        if (start >= 0 && end - start > 1) {
          ms.set(`${start}|${c.key}`, end - start)
          for (let k = start + 1; k < end; k++) ms.set(`${k}|${c.key}`, 0)
        }
      }
      bodyRows.forEach((d, i) => {
        if (d.t !== 'row') {
          close(i)
          start = -1
          prev = null
          return
        }
        const v = m.displayText(c, d.row)
        if (start < 0 || v !== prev) {
          close(i)
          start = i
          prev = v
        }
      })
      close(bodyRows.length)
    })
    return ms
  }, [virtualOn, bodyRows, cols.leafCols])
  const anyColSpan = cols.leafCols.some((c) => c.colSpan)
  const rowCells = (d: DataRow<T>, bodyIndex: number): RCell<T>[] => {
    const out: RCell<T>[] = []
    let skipN = 0
    for (let i = 0; i < renderCols.length; i++) {
      const rc = renderCols[i]
      if (rc.t === 'gap') {
        out.push({ rc, span: 1, rowspan: 1, skip: false })
        continue
      }
      const ms = mergeSpans.get(`${bodyIndex}|${rc.col.key}`)
      if (skipN > 0) {
        skipN--
        out.push({ rc, span: 1, rowspan: 1, skip: true })
        continue
      }
      let span = 1
      if (anyColSpan && !virtualOn && rc.col.colSpan) {
        span = Math.max(1, Math.min(renderCols.length - i, rc.col.colSpan(d.row) ?? 1))
        skipN = span - 1
      }
      out.push({ rc, span, rowspan: ms ?? 1, skip: ms === 0 })
    }
    return out
  }

  // danh sách vẽ: dòng cố định → khoảng trống trên → cửa sổ virtual → khoảng trống dưới
  const renderList = useMemo<RItem<T>[]>(() => {
    const out: RItem<T>[] = p.frozenRows.map((d, i) => ({ kind: 'd', key: `fz:${d.key}`, d, bi: -1, fi: i }))
    if (padTop > 0) out.push({ kind: 'spacer', key: '__top', h: padTop })
    const slice = virtualOn ? bodyRows.slice(w0, w1) : bodyRows
    slice.forEach((d, i) => out.push({ kind: 'd', key: String(d.key), d, bi: (virtualOn ? w0 : 0) + i, fi: -1 }))
    if (padBottom > 0) out.push({ kind: 'spacer', key: '__bottom', h: padBottom })
    return out
  }, [p.frozenRows, bodyRows, virtualOn, w0, w1, padTop, padBottom])

  return { scroll, view, onScrollPos, virtualOn, offsets, detailH, colVirtualOn, renderCols, renderLeaves, tableWidth, totalColspan, rowCells, renderList }
}
export type VirtualApi<T extends Row> = ReturnType<typeof useGridVirtual<T>>
