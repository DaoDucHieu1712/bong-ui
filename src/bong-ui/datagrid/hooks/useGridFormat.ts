import { useMemo, useState, type CSSProperties } from 'react'
import { evalRow } from '../../core/expression'
import type { GridMessages } from '../../core/i18n'
import { aggFnOf, aggregate, formatValue, mixColor, readableText } from '../cells'
import type { GridColumn, GridSchema, Row } from '../types'
import type { PipelineApi } from './useGridPipeline'
import type { RowModelApi } from './useRowModel'

// ③ (b) ĐỊNH DẠNG CÓ ĐIỀU KIỆN + TỔNG HỢP ĐỘNG (dòng tổng / nhóm)

export interface CellFormat { style: CSSProperties; cls: string[]; bar: { pct: number; color: string } | null; icon: { name: string; color: string } | null }

export function useGridFormat<T extends Row>(S: GridSchema<T>, colByKey: Map<string, GridColumn<T>>, m: RowModelApi<T>, p: PipelineApi<T>, ctx: { t: GridMessages; locale: string }) {
  const formats = S.conditionalFormats ?? []
  const cfStats = useMemo(() => {
    const st = new Map<string, { min: number; max: number }>()
    formats.forEach((f) => {
      if (f.type !== 'dataBar' && f.type !== 'colorScale') return
      const c = colByKey.get(f.column)
      if (!c) return
      const vals = p.filteredRows.map((r) => Number(m.cellValue(c, r))).filter(Number.isFinite)
      st.set(f.column, { min: f.min ?? Math.min(...vals, 0), max: f.max ?? Math.max(...vals, 1) })
    })
    return st
  }, [formats, p.filteredRows, colByKey])
  const hit = (f: { type: 'rule' | 'expression' } & any, v: any, r: T) => {
    try {
      return f.type === 'rule' ? f.when(v, r) : !!evalRow(f.expression, m.exprRow(r))
    } catch {
      return false
    }
  }
  const cfCell = (c: GridColumn<T>, r: T, v: any): CellFormat => {
    const style: CSSProperties = {}
    const cls: string[] = []
    let bar: CellFormat['bar'] = null
    let icon: CellFormat['icon'] = null
    for (const f of formats) {
      if ((f.type === 'rule' || f.type === 'expression') && (f.scope ?? 'cell') === 'cell' && (!f.columns || f.columns.includes(c.key))) {
        if (hit(f, v, r)) {
          Object.assign(style, f.style)
          if (f.class) cls.push(f.class)
        }
      } else if (f.type === 'dataBar' && f.column === c.key && typeof v === 'number') {
        const s = cfStats.get(c.key)!
        bar = { pct: Math.max(0, Math.min(100, ((v - s.min) / (s.max - s.min || 1)) * 100)), color: f.color ?? 'var(--bong-brand-subtle-2)' }
      } else if (f.type === 'colorScale' && f.column === c.key && typeof v === 'number') {
        const s = cfStats.get(c.key)!
        const tt = (v - s.min) / (s.max - s.min || 1)
        const [a, b, cc] = f.colors
        style.background = cc ? (tt < 0.5 ? mixColor(a, b, tt * 2) : mixColor(b, cc, (tt - 0.5) * 2)) : mixColor(a, b, tt)
        // nền do thang màu sinh ra (thường là màu sáng) → chữ tự chọn đen / trắng để đủ tương phản ở cả theme tối
        style.color = readableText(style.background as string)
      } else if (f.type === 'iconSet' && f.column === c.key && typeof v === 'number') {
        const [lo, hi] = f.thresholds
        const i = v >= hi ? 2 : v >= lo ? 1 : 0
        icon = { name: (f.icons ?? ['arrow-down', 'subtract', 'arrow-up'])[i], color: (f.colors ?? ['var(--bong-danger)', 'var(--bong-orange)', 'var(--bong-success)'])[i] }
      }
    }
    const user = c.cellStyle?.(r, v)
    if (user) Object.assign(style, user)
    return { style, cls, bar, icon }
  }
  const cfRow = (r: T) => {
    const style: CSSProperties = { ...(S.rowStyle?.(r) ?? {}) }
    const cls: string[] = []
    for (const f of formats)
      if ((f.type === 'rule' || f.type === 'expression') && f.scope === 'row' && hit(f, undefined, r)) {
        Object.assign(style, f.style)
        if (f.class) cls.push(f.class)
      }
    return { style, cls }
  }

  // tổng hợp động: người dùng đổi phép tính ở dòng tổng
  const [aggOverride, setAggOverride] = useState<Record<string, string>>({})
  const aggValue = (c: GridColumn<T>, rows: T[]) => aggregate(rows, c, (r) => m.cellValue(c, r as T), aggOverride[c.key])
  const AGG_LABEL: Record<string, string> = { sum: ctx.t.sum, avg: ctx.t.avg, count: ctx.t.count, min: ctx.t.min, max: ctx.t.max }
  const fmtAgg = (c: GridColumn<T>, rows: T[]) => {
    const v = aggValue(c, rows)
    if (v === undefined || v === null) return { text: '', label: '' }
    const fn = aggFnOf(c, aggOverride[c.key]) ?? ''
    if (c.summaryFormat) return { text: c.summaryFormat(v, fn), label: '' }
    const type = fn === 'count' ? 'number' : ['heat', 'rating', 'trend', 'progress'].includes(c.cell ?? '') ? (c.cell === 'progress' ? 'percent' : 'number') : c.cell
    const text = c.format && fn !== 'count' ? c.format(v, {} as T) : formatValue(v, type, fn === 'avg' && type === 'number' ? { ...c.cellOptions, precision: c.cellOptions?.precision ?? 1 } : c.cellOptions, ctx.locale)
    return { text, label: fn && fn !== 'sum' && fn !== 'custom' ? (AGG_LABEL[fn] ?? '') : '' }
  }
  return { cfCell, cfRow, aggOverride, setAggOverride, aggValue, fmtAgg, AGG_LABEL }
}
export type FormatApi<T extends Row> = ReturnType<typeof useGridFormat<T>>
