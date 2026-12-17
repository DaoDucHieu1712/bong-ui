import { useState } from 'react'
import { toast } from '../../hooks/toast'
import { exportCsv, exportXlsx, printPdf, readCsv, readXlsx, toHtmlTable, writeClipboard, type ExportCellKind, type ExportColumn, type ExportOptions, type ExportRow } from '../../core/exporters'
import { norm } from '../../core/filtering'
import { fmtMsg, type GridMessages } from '../../core/i18n'
import { formatValue } from '../cells'
import type { GridColumn, GridSchema, Row } from '../types'
import { alignOf, leavesOfCol, type GridColumnsApi } from './useGridColumns'
import type { EditingApi, RowsStore } from './useGridEditing'
import type { FormatApi } from './useGridFormat'
import type { PipelineApi } from './useGridPipeline'
import type { RowModelApi } from './useRowModel'

// ⑦ XUẤT / NHẬP — Excel (.xlsx), CSV, PDF (in), clipboard; nhập .xlsx / .csv có xem trước

export function exportKindOf<T extends Row>(c: GridColumn<T>): ExportCellKind {
  const cell = c.cell ?? 'text'
  if (cell === 'currency') return 'currency'
  if (cell === 'percent' || cell === 'progress') return 'percent'
  if (cell === 'date') return 'date'
  if (cell === 'datetime') return 'datetime'
  if (['number', 'heat', 'rating', 'trend'].includes(cell)) return c.cellOptions?.precision ? 'number' : 'integer'
  if (['boolean', 'checkbox', 'switch'].includes(cell)) return 'boolean'
  return 'text'
}

export function useGridIO<T extends Row>(
  S: GridSchema<T>, cols: GridColumnsApi<T>, m: RowModelApi<T>, p: PipelineApi<T>, f: FormatApi<T>, ed: EditingApi<T>, store: RowsStore<T>,
  ctx: { t: GridMessages; locale: string; serverOn: boolean; summaryLabel: string; summaryRows: T[]; hasSummary: boolean; say: (s: string) => void },
) {
  const exportValue = (c: GridColumn<T>, r: T) => {
    if (c.exportValue) return c.exportValue(r)
    const k = exportKindOf(c)
    const v = m.cellValue(c, r)
    if (k === 'text') return m.displayText(c, r)
    if (k === 'percent' && c.cell === 'percent' && c.cellOptions?.ratio === false && typeof v === 'number') return v / 100
    if (k === 'percent' && c.cell === 'progress' && typeof v === 'number') return v / (c.cellOptions?.max ?? 1)
    if ((k === 'date' || k === 'datetime') && v && !(v instanceof Date)) return new Date(v)
    return v
  }
  const buildExport = (): ExportOptions => {
    const list = cols.leafCols.filter((c) => c.cell !== 'actions')
    const columns: ExportColumn[] = list.map((c) => ({ key: c.key, title: c.title, width: cols.widthOf(c), kind: exportKindOf(c), numFmt: c.exportFormat }))
    const keys = new Set(list.map((c) => c.key))
    const headerRows =
      cols.headDepth > 1
        ? cols.headerRows.map((hr) => hr.filter((h) => leavesOfCol(h.col).some((l) => keys.has(l.key))).map((h) => ({ title: h.col.title, colspan: leavesOfCol(h.col).filter((l) => keys.has(l.key)).length, rowspan: h.rowspan })))
        : undefined
    const rows: ExportRow[] = []
    const vals = (r: T) => Object.fromEntries(list.map((c) => [c.key, exportValue(c, r)]))
    ;[...p.frozenRows, ...(ctx.serverOn ? p.bodyRows : p.allBodyRows())].forEach((d) => {
      if (d.t === 'row') rows.push({ values: vals(d.row), level: d.depth })
      else if (d.t === 'group' || d.t === 'gfoot') {
        const v: Record<string, any> = {}
        list.forEach((c, i) => (v[c.key] = i === 0 ? `${d.label} (${d.rows.length})` : (f.aggValue(c, d.rows) ?? null)))
        rows.push({ values: v, kind: 'group', level: d.depth })
      }
    })
    if (ctx.hasSummary) {
      const v: Record<string, any> = {}
      list.forEach((c, i) => (v[c.key] = i === 0 ? ctx.summaryLabel : (f.aggValue(c, ctx.summaryRows) ?? null)))
      rows.push({ values: v, kind: 'summary' })
    }
    return { filename: S.exportFilename ?? S.title ?? 'du-lieu', title: S.title, sheetName: S.title, columns, headerRows, rows, locale: ctx.locale }
  }
  const fmtExport = (col: ExportColumn, v: any) => {
    const c = cols.colByKey.get(col.key)
    if (v === null || v === undefined) return ''
    if (typeof v === 'string') return v
    return c ? formatValue(v, c.cell === 'progress' ? 'percent' : c.cell, c.cell === 'progress' ? {} : c.cellOptions, ctx.locale) : String(v)
  }
  const alignExp = (c: ExportColumn) => alignOf(cols.colByKey.get(c.key)!)
  const doExport = (kind: string) => {
    const o = buildExport()
    if (kind === 'xlsx') exportXlsx(o)
    else if (kind === 'csv') exportCsv(o, fmtExport)
    else if (kind === 'pdf') printPdf(o, fmtExport, alignExp)
    else if (kind === 'clipboard') {
      const tsv = [o.columns.map((c) => c.title).join('\t'), ...o.rows.map((r) => o.columns.map((c) => fmtExport(c, r.values[c.key])).join('\t'))].join('\r\n')
      writeClipboard(tsv, toHtmlTable(o, fmtExport, alignExp)).then(() => ctx.say(fmtMsg(ctx.t.copied, o.rows.length * o.columns.length)))
    }
  }

  // nhập
  const [imp, setImp] = useState({ open: false, rows: [] as T[], headers: [] as string[], unmatched: [] as string[], errors: 0, mode: 'append' as 'append' | 'replace', fileName: '' })
  const importFile = async (file: File) => {
    try {
      const matrix: any[][] = /\.xlsx$/i.test(file.name) ? await readXlsx(file) : await readCsv(file)
      const mapCol = (h: string) => (h ? cols.allLeaves.find((c) => norm(c.title) === norm(h) || norm(c.key) === norm(h)) : undefined)
      const hits = (r: any[] | undefined) => (r ?? []).filter((x) => mapCol(String(x ?? '').trim())).length
      // dòng tiêu đề = dòng khớp nhiều cột nhất trong 10 dòng đầu (bỏ tiêu đề bảng / dòng trống)
      let headerIdx = 0
      for (let i = 1; i < Math.min(10, matrix.length); i++) if (hits(matrix[i]) > hits(matrix[headerIdx])) headerIdx = i
      if (!hits(matrix[headerIdx])) headerIdx = Math.max(0, matrix.findIndex((r) => r && r.filter((x) => x !== null && x !== '').length >= 2))
      let headers = (matrix[headerIdx] ?? []).map((h) => String(h ?? '').trim())
      // header 2 tầng (file xuất từ chính lưới): dòng dưới bổ sung tên cột lá
      const below = matrix[headerIdx + 1]
      let dataStart = headerIdx + 1
      if (below && hits(below) > 0 && below.filter((x, j) => x !== null && x !== '' && !mapCol(String(x).trim()) && headers[j]).length === 0) {
        headers = headers.map((h, j) => {
          const b = String(below[j] ?? '').trim()
          return b && mapCol(b) ? b : h
        })
        dataStart++
      }
      const mapped = headers.map(mapCol)
      const summaryText = norm(ctx.summaryLabel)
      let errs = 0
      const rk = typeof S.rowKey === 'string' ? S.rowKey : 'id'
      const rows = matrix
        .slice(dataStart)
        .filter((r) => r && r.some((x) => x !== null && x !== '') && norm(String(r[0] ?? '')) !== summaryText)
        .map((r, i) => {
          const obj: Record<string, any> = {}
          mapped.forEach((c, j) => {
            if (!c || c.value || c.expression) return
            const res = ed.parseInput(c, r[j])
            if (!res.ok) errs++
            obj[c.key] = res.ok ? res.value : null
          })
          if (obj[rk] === undefined || obj[rk] === null || obj[rk] === '') obj[rk] = `imp-${Date.now().toString(36)}-${i}`
          return obj as T
        })
      setImp({ open: true, rows, headers, unmatched: headers.filter((h, j) => h && !mapped[j]), errors: errs, mode: 'append', fileName: file.name })
    } catch (err) {
      toast.error(ctx.t.import, err instanceof Error ? err.message : String(err))
    }
  }
  const applyImport = () => {
    ed.snapshot()
    store.set(imp.mode === 'replace' ? imp.rows : [...store.current(), ...imp.rows])
    ed.markNew(imp.rows.map(m.keyOf), imp.mode === 'replace')
    setImp((s) => ({ ...s, open: false }))
    toast.success(ctx.t.import, `${imp.rows.length} ${ctx.t.rows}`)
  }
  return { doExport, buildExport, imp, setImp, importFile, applyImport }
}
