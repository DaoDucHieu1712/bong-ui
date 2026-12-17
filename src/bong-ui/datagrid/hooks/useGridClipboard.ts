import { toast } from '../../hooks/toast'
import { toHtmlTable, writeClipboard } from '../../core/exporters'
import { fmtMsg, type GridMessages } from '../../core/i18n'
import { parseDelimited } from '../../core/utils'
import { isNumericType } from '../cells'
import type { GridColumn, Row, RowKey } from '../types'
import { alignOf, type GridColumnsApi } from './useGridColumns'
import { CK, type EditingApi } from './useGridEditing'
import type { RowModelApi } from './useRowModel'
import type { SelectionApi } from './useGridSelection'

// ⑥ CLIPBOARD — sao chép (TSV + HTML cho Excel/Word), cắt, dán vùng, xoá vùng

export function useGridClipboard<T extends Row>(cols: GridColumnsApi<T>, m: RowModelApi<T>, sel: SelectionApi<T>, ed: EditingApi<T>, ctx: { t: GridMessages; locale: string; say: (s: string) => void }) {
  const copyText = (c: GridColumn<T>, r: T) => {
    const v = m.cellValue(c, r)
    if (v === null || v === undefined) return ''
    if (typeof v === 'number' && ['number', 'currency', 'heat', 'rating'].includes(c.cell ?? 'number')) return String(v).replace('.', ctx.locale.startsWith('vi') ? ',' : '.')
    return m.displayText(c, r).replace(/\t|\n/g, ' ')
  }
  const clearRange = () => {
    const { rows, cols: cs } = sel.rangeCells()
    if (!rows.length) {
      const f = sel.focus
      const c = f && cols.colByKey.get(f.ck)
      const r = f && ed.findRow(f.rk)
      if (c && r && ed.canEdit(c, r)) ed.setCells([{ rk: f!.rk, col: c, value: ed.isToggle(c) ? false : null }])
      return
    }
    ed.setCells(rows.flatMap((r) => cs.filter((c) => ed.canEdit(c, r)).map((c) => ({ rk: m.keyOf(r), col: c, value: ed.isToggle(c) ? false : null }))))
  }
  const copyRange = async (withHeaders = false, cut = false) => {
    const { rows, cols: cs } = sel.rangeCells()
    if (!rows.length) return
    const lines = rows.map((r) => cs.map((c) => copyText(c, r)).join('\t'))
    if (withHeaders) lines.unshift(cs.map((c) => c.title).join('\t'))
    const html = toHtmlTable(
      { filename: '', columns: cs.map((c) => ({ key: c.key, title: c.title })), rows: rows.map((r) => ({ values: Object.fromEntries(cs.map((c) => [c.key, m.displayText(c, r)])) })) },
      (_c, v) => String(v ?? ''),
      (c) => alignOf(cols.colByKey.get(c.key)!),
    )
    await writeClipboard(lines.join('\r\n'), html)
    ctx.say(fmtMsg(ctx.t.copied, rows.length * cs.length))
    if (cut) clearRange()
  }
  const pasteText = (text: string) => {
    const f = sel.focus
    if (!ed.editable || !f) return
    const matrix = parseDelimited(text.replace(/\r?\n$/, ''))
    if (!matrix.length) return
    const r = sel.rangeRect ?? { r1: sel.navRowIndex.get(f.rk) ?? 0, c1: cols.leafIndex.get(f.ck) ?? 0, r2: 0, c2: 0 }
    // dán 1 giá trị vào cả vùng đang chọn
    const single = matrix.length === 1 && matrix[0].length === 1
    const nRows = single && sel.rangeSize > 1 ? r.r2 - r.r1 + 1 : matrix.length
    const nCols = single && sel.rangeSize > 1 ? r.c2 - r.c1 + 1 : Math.max(...matrix.map((x) => x.length))
    const changes: { rk: RowKey; col: GridColumn<T>; value: any }[] = []
    let bad = 0
    const em = new Map(ed.errorsRef.current)
    for (let i = 0; i < nRows; i++) {
      const d = sel.navRows[r.r1 + i]
      if (!d) break
      for (let j = 0; j < nCols; j++) {
        const c = sel.navCols[r.c1 + j]
        if (!c || !ed.canEdit(c, d.row)) continue
        const raw = single ? matrix[0][0] : matrix[i]?.[j]
        if (raw === undefined) continue
        const p = ed.parseInput(c, raw)
        if (!p.ok) {
          bad++
          em.set(CK(d.key, c.key), c.cell === 'date' ? ctx.t.invalidDate : isNumericType(c.cell) ? ctx.t.invalidNumber : ctx.t.pattern)
          continue
        }
        changes.push({ rk: d.key, col: c, value: p.value })
      }
    }
    ed.setErrors(em)
    const res = ed.setCells(changes)
    const failed = bad + res.failed
    const lastRow = sel.navRows[Math.min(sel.navRows.length - 1, r.r1 + nRows - 1)]
    const lastCol = sel.navCols[Math.min(sel.navCols.length - 1, r.c1 + nCols - 1)]
    if (lastRow && lastCol && !single) {
      sel.setAnchor({ rk: sel.navRows[r.r1].key, ck: sel.navCols[r.c1].key })
      sel.setFocus({ rk: lastRow.key, ck: lastCol.key })
    }
    const msg = fmtMsg(ctx.t.pasted, res.applied) + (failed ? ` · ${fmtMsg(ctx.t.pastedErrors, failed)}` : '')
    ctx.say(msg)
    if (failed) toast.warning(msg)
  }
  return { copyRange, pasteText, clearRange }
}
