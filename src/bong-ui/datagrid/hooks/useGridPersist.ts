import { useEffect, useRef } from 'react'
import type { GridSchema, Row } from '../types'
import type { GridColumnsApi } from './useGridColumns'
import type { GridQueryApi } from './useGridPipeline'

// LƯU TRẠNG THÁI — thứ tự / ẩn / ghim / độ rộng cột, sort, mật độ, nhóm, phép tổng hợp → localStorage

export function useGridPersist<T extends Row>(
  S: GridSchema<T>, cols: GridColumnsApi<T>, q: GridQueryApi<T>,
  extra: { density: string; setDensity: (d: any) => void; aggOverride: Record<string, string>; setAggOverride: (a: Record<string, string>) => void; onStateChange?: (s: Record<string, any>) => void },
) {
  const state = { order: cols.colOrder, hidden: [...cols.hidden], pinned: cols.pinned, widths: cols.widths, sorts: q.sorts, density: extra.density, groupBy: q.groupBy, aggOverride: extra.aggOverride }
  const loaded = useRef(false)
  useEffect(() => {
    loaded.current = true
    if (!S.stateKey) return
    try {
      const s = JSON.parse(localStorage.getItem(`bong-grid:${S.stateKey}`) ?? 'null')
      if (!s) return
      if (s.order) cols.setColOrder(s.order)
      if (s.hidden) cols.setHidden(new Set(s.hidden))
      if (s.pinned) cols.setPinned(s.pinned)
      if (s.widths) cols.setWidths(s.widths)
      if (s.sorts) q.setSorts(s.sorts)
      if (s.density) extra.setDensity(s.density)
      if (s.groupBy) q.setGroupBy(s.groupBy)
      if (s.aggOverride) extra.setAggOverride(s.aggOverride)
    } catch {
      /* localStorage có thể bị chặn */
    }
  }, [])
  const json = JSON.stringify(state)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) return void (first.current = false)
    extra.onStateChange?.(state)
    if (!S.stateKey) return
    try {
      localStorage.setItem(`bong-grid:${S.stateKey}`, json)
    } catch {
      /* bỏ qua */
    }
  }, [json])
  return state
}
