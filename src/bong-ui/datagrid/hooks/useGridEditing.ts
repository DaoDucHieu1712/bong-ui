import { useEffect, useRef } from 'react'
import { parseBoolLoose, parseDateLoose, parseNumberLoose } from '../../core/utils'
import { fmtMsg, type GridMessages } from '../../core/i18n'
import { formatValue, isNumericType, optionValue } from '../cells'
import { editorKind } from '../GridEditor'
import type { CellChange, GridColumn, GridSchema, Row, RowKey } from '../types'
import type { GridColumnsApi } from './useGridColumns'
import type { RowModelApi } from './useRowModel'
import type { CellPos } from './useGridSelection'
import { useStateRef } from './useStateRef'

// ⑤ SỬA & LỊCH SỬ — ghi ô (1 bước hoàn tác), kiểm tra, dirty / lỗi / dòng mới, sửa theo dòng, undo / redo

export const CK = (rk: RowKey, ck: string) => `${rk}\u0000${ck}`
export interface RowsStore<T> { current(): T[]; set(next: T[]): void }
export interface Snap<T> { rows: T[]; dirty: Map<string, any>; newRows: Set<RowKey> }

export function useGridEditing<T extends Row>(
  S: GridSchema<T>, cols: GridColumnsApi<T>, m: RowModelApi<T>, store: RowsStore<T>,
  ctx: { t: GridMessages; locale: string; onCellChange?: (c: CellChange<T>) => void; onRowSave?: (row: T, old: T) => void; say: (msg: string) => void },
) {
  const editable = !!S.editable
  const [dirty, setDirty, dirtyRef] = useStateRef(() => new Map<string, any>())
  const [errors, setErrors, errorsRef] = useStateRef(() => new Map<string, string>())
  const [newRows, setNewRows, newRowsRef] = useStateRef(() => new Set<RowKey>())
  const [flashing, setFlashing] = useStateRef(() => new Set<string>())
  const [undoStack, setUndo, undoRef] = useStateRef<Snap<T>[]>([])
  const [redoStack, setRedo, redoRef] = useStateRef<Snap<T>[]>([])
  const [editCell, setEditCell, editCellRef] = useStateRef<(CellPos & { seed?: string }) | null>(null)
  const [rowEdit, setRowEdit, rowEditRef] = useStateRef<{ rk: RowKey; draft: T; errors: Record<string, string> } | null>(null)

  const snapNow = (): Snap<T> => ({ rows: store.current(), dirty: new Map(dirtyRef.current), newRows: new Set(newRowsRef.current) })
  const snapshot = () => {
    setUndo((u) => [...u.slice(-99), snapNow()])
    setRedo([])
  }
  const restore = (s: Snap<T>) => {
    store.set(s.rows)
    setDirty(s.dirty)
    setNewRows(s.newRows)
  }
  const undo = () => {
    const s = undoRef.current[undoRef.current.length - 1]
    if (!s) return
    setRedo((r) => [...r, snapNow()])
    setUndo((u) => u.slice(0, -1))
    restore(s)
    setErrors(new Map())
    ctx.say(ctx.t.undo)
  }
  const redo = () => {
    const s = redoRef.current[redoRef.current.length - 1]
    if (!s) return
    setUndo((u) => [...u, snapNow()])
    setRedo((r) => r.slice(0, -1))
    restore(s)
    ctx.say(ctx.t.redo)
  }

  const findRow = (k: RowKey): T | undefined => {
    const walk = (l: T[]): T | undefined => {
      for (const r of l) {
        if (m.keyOf(r) === k) return r
        const hit = walk(m.kids(r))
        if (hit) return hit
      }
    }
    return walk(store.current())
  }
  const patchRows = (list: T[], patches: Map<RowKey, Partial<T>>): T[] => {
    let changed = false
    const ck = cols.childrenKey
    const next = list.map((r) => {
      const p = patches.get(m.keyOf(r))
      let out = p ? ({ ...r, ...p } as T) : r
      const ch = r[ck] as T[] | undefined
      if (ch?.length) {
        const nk = patchRows(ch, patches)
        if (nk !== ch) out = { ...out, [ck]: nk } as T
      }
      if (out !== r) changed = true
      return out
    })
    return changed ? next : list
  }
  const canEdit = (c: GridColumn<T>, r: T) => {
    if (!editable || !c.editable || m.isComputedCell(c, r) || c.cell === 'actions') return false
    return typeof c.editable === 'function' ? c.editable(r) : true
  }
  const isToggle = (c: GridColumn<T>) => c.cell === 'checkbox' || c.cell === 'switch'

  const validateCell = (c: GridColumn<T>, r: T, v: any): string | undefined => {
    const msg = ctx.t
    const empty = v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)
    const rules = [...(c.rules ?? [])]
    if (c.required) rules.unshift({ type: 'required' })
    if (c.editorOptions?.min !== undefined) rules.push({ type: 'min', value: c.editorOptions.min })
    if (c.editorOptions?.max !== undefined) rules.push({ type: 'max', value: c.editorOptions.max })
    for (const rule of rules) {
      if (rule.type === 'required' && empty) return rule.message ?? msg.required
      if (empty) continue
      if (rule.type === 'min' && typeof v === 'number' && v < rule.value) return rule.message ?? fmtMsg(msg.minValue, formatValue(rule.value, 'number', {}, ctx.locale))
      if (rule.type === 'max' && typeof v === 'number' && v > rule.value) return rule.message ?? fmtMsg(msg.maxValue, formatValue(rule.value, 'number', {}, ctx.locale))
      if (rule.type === 'minLength' && String(v).length < rule.value) return rule.message ?? fmtMsg(msg.minLength, rule.value)
      if (rule.type === 'maxLength' && String(v).length > rule.value) return rule.message ?? fmtMsg(msg.maxLength, rule.value)
      if (rule.type === 'pattern' && !rule.value.test(String(v))) return rule.message ?? msg.pattern
      if (rule.type === 'custom') {
        const res = rule.validator(v, { ...r, [c.key]: v })
        if (res !== true) return typeof res === 'string' ? res : (rule.message ?? msg.pattern)
      }
    }
    if (!empty && isNumericType(c.cell) && typeof v !== 'number') return msg.invalidNumber
    return c.validate?.(v, { ...r, [c.key]: v }) || undefined
  }

  /** Ghi nhiều ô 1 lần (1 bước hoàn tác). Trả về số ô ghi được / lỗi */
  const setCells = (changes: { rk: RowKey; col: GridColumn<T>; value: any }[], opts: { history?: boolean } = {}) => {
    const em = new Map(errorsRef.current)
    const dm = new Map(dirtyRef.current)
    const patches = new Map<RowKey, Partial<T>>()
    const events: CellChange<T>[] = []
    let failed = 0
    for (const ch of changes) {
      const r = findRow(ch.rk)
      if (!r) continue
      const cur = { ...r, ...(patches.get(ch.rk) ?? {}) } as T
      const ck = CK(ch.rk, ch.col.key)
      const err = validateCell(ch.col, cur, ch.value)
      if (err) {
        em.set(ck, err)
        failed++
        continue
      }
      em.delete(ck)
      const old = r[ch.col.key]
      if (old === ch.value || (old instanceof Date && ch.value instanceof Date && +old === +ch.value)) continue
      if (!dm.has(ck)) dm.set(ck, old)
      else if (dm.get(ck) === ch.value) dm.delete(ck)
      patches.set(ch.rk, { ...(patches.get(ch.rk) ?? {}), [ch.col.key]: ch.value } as Partial<T>)
      events.push({ rowKey: ch.rk, key: ch.col.key, value: ch.value, oldValue: old, row: { ...cur, [ch.col.key]: ch.value } as T })
    }
    setErrors(em)
    if (patches.size) {
      if (opts.history !== false) snapshot()
      setDirty(dm)
      store.set(patchRows(store.current(), patches))
      events.forEach((ev) => ctx.onCellChange?.(ev))
    }
    return { applied: events.length, failed }
  }
  const clearError = (rk: RowKey, key: string) =>
    setErrors((e) => {
      const n = new Map(e)
      n.delete(CK(rk, key))
      return n
    })

  // sửa theo dòng
  const startRowEdit = (rk: RowKey) => {
    const r = findRow(rk)
    if (r) setRowEdit({ rk, draft: { ...r }, errors: {} })
  }
  const setRowDraft = (key: string, v: any) => {
    const re = rowEditRef.current
    if (re) setRowEdit({ ...re, draft: { ...re.draft, [key]: v } as T })
  }
  /** Lưu dòng đang sửa; false nếu còn lỗi */
  const saveRowEdit = () => {
    const re = rowEditRef.current
    if (!re) return true
    const r = findRow(re.rk)
    if (!r) return setRowEdit(null), true
    const errs: Record<string, string> = {}
    cols.leafCols.forEach((c) => {
      if (!canEdit(c, r)) return
      const e = validateCell(c, re.draft, re.draft[c.key])
      if (e) errs[c.key] = e
    })
    const rv = S.rowValidate?.(re.draft)
    if (typeof rv === 'string') errs.__row = rv
    else if (rv) Object.assign(errs, rv)
    if (Object.keys(errs).length) {
      setRowEdit({ ...re, errors: errs })
      ctx.say(errs.__row ?? Object.values(errs)[0])
      return false
    }
    setCells(cols.leafCols.filter((c) => canEdit(c, r) && r[c.key] !== re.draft[c.key]).map((c) => ({ rk: re.rk, col: c, value: re.draft[c.key] })))
    ctx.onRowSave?.(re.draft, r)
    setRowEdit(null)
    return true
  }
  const rowState = (rk: RowKey) => {
    if (rowEditRef.current?.rk === rk || editCellRef.current?.rk === rk) return 'editing'
    const prefix = `${rk}\u0000`
    for (const k of errors.keys()) if (k.startsWith(prefix)) return 'error'
    if (newRows.has(rk)) return 'new'
    for (const k of dirty.keys()) if (k.startsWith(prefix)) return 'dirty'
    return ''
  }
  const validateAll = () => {
    const em = new Map<string, string>()
    const list: { rowKey: RowKey; key: string; message: string }[] = []
    const walk = (l: T[]) =>
      l.forEach((r) => {
        cols.leafCols.forEach((c) => {
          if (!c.editable && !c.required && !c.validate && !c.rules) return
          const err = validateCell(c, r, r[c.key])
          if (err) {
            em.set(CK(m.keyOf(r), c.key), err)
            list.push({ rowKey: m.keyOf(r), key: c.key, message: err })
          }
        })
        const rv = S.rowValidate?.(r)
        if (rv) {
          const entries = typeof rv === 'string' ? [[cols.leafCols[0].key, rv]] : Object.entries(rv)
          entries.forEach(([k, msg]) => {
            em.set(CK(m.keyOf(r), k), msg)
            list.push({ rowKey: m.keyOf(r), key: k, message: msg })
          })
        }
        walk(m.kids(r))
      })
    walk(store.current())
    setErrors(em)
    return list
  }
  const markNew = (keys: RowKey[], replace = false) => setNewRows((n) => new Set([...(replace ? [] : n), ...keys]))
  const removeRowsRaw = (keys: RowKey[]) => {
    if (!keys.length) return
    snapshot()
    const ks = new Set(keys)
    const ck = cols.childrenKey
    const strip = (l: T[]): T[] => l.filter((r) => !ks.has(m.keyOf(r))).map((r) => ((r[ck] as T[] | undefined)?.length ? ({ ...r, [ck]: strip(r[ck]) } as T) : r))
    store.set(strip(store.current()))
  }
  const getChanges = () =>
    [...dirtyRef.current.entries()].map(([k, oldValue]) => {
      const [rs, key] = k.split('\u0000')
      let row: T | undefined
      const walk = (l: T[]) => l.forEach((r) => (String(m.keyOf(r)) === rs ? (row = r) : walk(m.kids(r))))
      walk(store.current())
      return { rowKey: row ? m.keyOf(row) : rs, key, oldValue, value: row?.[key], row }
    })
  const resetChanges = () => {
    setDirty(new Map())
    setErrors(new Map())
    setNewRows(new Set())
    setUndo([])
    setRedo([])
  }

  /** Chuỗi (dán / nhập) → giá trị theo kiểu cột */
  const parseInput = (c: GridColumn<T>, text: any): { ok: boolean; value: any } => {
    if (text === null || text === undefined || text === '') return { ok: true, value: isToggle(c) ? false : null }
    if (typeof text !== 'string') {
      if (text instanceof Date || typeof text === 'number' || typeof text === 'boolean') {
        if ((c.cell === 'date' || c.cell === 'datetime') && typeof text === 'number') return { ok: true, value: parseDateLoose(text) }
        if (c.cell === 'percent' && typeof text === 'number' && c.cellOptions?.ratio !== false && text > 1) return { ok: true, value: text / 100 }
        return { ok: true, value: text }
      }
      text = String(text)
    }
    const ed = editorKind(c, {} as T)
    const opts = c.editorOptions?.options ?? (c.cellOptions?.map ? Object.entries(c.cellOptions.map).map(([value, s]) => ({ label: s.label ?? value, value })) : null)
    if (opts && (ed === 'select' || ed === 'combobox' || ['badge', 'status', 'tag'].includes(c.cell ?? '') || c.editorOptions?.options)) {
      const v = optionValue(opts, text)
      return v === undefined ? { ok: false, value: text } : { ok: true, value: v }
    }
    if (isNumericType(c.cell) || ['number', 'currency', 'percent'].includes(ed)) {
      let n = parseNumberLoose(text, ctx.locale)
      if (n === null) return { ok: false, value: text }
      if (c.cell === 'percent' && c.cellOptions?.ratio !== false && !String(text).includes('%') && n > 1) n = n / 100
      return { ok: true, value: n }
    }
    if (c.cell === 'date' || c.cell === 'datetime' || ed === 'date') {
      const d = parseDateLoose(text)
      return d ? { ok: true, value: d } : { ok: false, value: text }
    }
    if (c.cell === 'time' || ed === 'time') return /^\d{1,2}:\d{2}/.test(text) ? { ok: true, value: text.slice(0, 5) } : { ok: false, value: text }
    if (['boolean', 'checkbox', 'switch'].includes(c.cell ?? '')) {
      const b = parseBoolLoose(text)
      return b === null ? { ok: false, value: text } : { ok: true, value: b }
    }
    if (c.cell === 'tags') return { ok: true, value: text.split(/[,;]\s*/).filter(Boolean) }
    return { ok: true, value: text }
  }

  // realtime: ô thay đổi so với lần trước → nhấp nháy
  const prev = useRef(new Map<RowKey, T>())
  const rowsNow = store.current()
  useEffect(() => {
    if (!S.flashChanges) return
    const next = new Map<RowKey, T>()
    const hits = new Set<string>()
    const walk = (l: T[]) =>
      l.forEach((r) => {
        const k = m.keyOf(r)
        next.set(k, r)
        const old = prev.current.get(k)
        if (old && old !== r) cols.leafCols.forEach((c) => m.cellValue(c, r) !== m.cellValue(c, old) && hits.add(CK(k, c.key)))
        walk(m.kids(r))
      })
    walk(rowsNow)
    prev.current = next
    if (hits.size) {
      setFlashing(hits)
      const tm = setTimeout(() => setFlashing(new Set()), 1200)
      return () => clearTimeout(tm)
    }
  }, [rowsNow])
  /** Cập nhật realtime: thêm / sửa (theo key, merge) / xoá */
  const applyTransaction = (tx: { add?: T[]; update?: Partial<T>[]; remove?: RowKey[] }) => {
    let list = store.current()
    if (tx.remove?.length) {
      const ks = new Set(tx.remove)
      list = list.filter((r) => !ks.has(m.keyOf(r)))
    }
    if (tx.update?.length) list = patchRows(list, new Map(tx.update.map((u) => [m.keyOf(u as T), u])))
    if (tx.add?.length) list = [...list, ...tx.add]
    store.set(list)
  }

  return {
    editable, dirty, errors, setErrors, errorsRef, newRows, flashing, undoStack, redoStack, undo, redo, snapshot,
    editCell, setEditCell, editCellRef, rowEdit, setRowEdit, rowEditRef, startRowEdit, setRowDraft, saveRowEdit, rowState,
    findRow, patchRows, canEdit, isToggle, validateCell, setCells, clearError, validateAll, markNew, removeRowsRaw, getChanges, resetChanges,
    parseInput, applyTransaction,
  }
}
export type EditingApi<T extends Row> = ReturnType<typeof useGridEditing<T>>
