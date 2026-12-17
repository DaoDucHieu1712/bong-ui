import { useBong } from '../provider/BongProvider'
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react'
import { toast } from '../hooks/toast'
import { useLatest } from '../hooks'
import { compile, evalRow } from '../core/expression'
import { countConditions, describe, norm, testGroup, type FilterGroup } from '../core/filtering'
import { fmtMsg, getMessages, type GridMessages } from '../core/i18n'
import { measureText } from '../core/utils'
import { aggFnOf, formatValue, isNumericType } from './cells'
import { editorKind, type GridEditorHandle, type MoveDir } from './GridEditor'
import type { ChooserCol } from './GridColumnChooser'
import type { BuilderField } from './GridFilterBuilder'
import type { PopupItem } from './GridPopupMenu'
import type { CellChange, DataSource, GridColumn, GridSchema, Row, RowKey, SortState, ToolbarConfig } from './types'
import { useGridClipboard } from './hooks/useGridClipboard'
import { useGridColumns, type HeadCell } from './hooks/useGridColumns'
import { useGridEditing, type RowsStore } from './hooks/useGridEditing'
import { useGridFormat } from './hooks/useGridFormat'
import { useGridIO } from './hooks/useGridIO'
import { useGridPersist } from './hooks/useGridPersist'
import { useGridPipeline, useGridQuery, useServerData, type DataRow } from './hooks/useGridPipeline'
import { useGridSelection } from './hooks/useGridSelection'
import { useGridVirtual } from './hooks/useGridVirtual'
import { filterKindOf, setKey, useRowModel } from './hooks/useRowModel'

export interface DataGridHandle<T extends Row = Row> {
  validateAll(): { rowKey: RowKey; key: string; message: string }[]
  getChanges(): { rowKey: RowKey; key: string; oldValue: any; value: any; row?: T }[]
  hasChanges(): boolean
  resetChanges(): void
  addRow(row: T, position?: 'top' | 'bottom'): void
  removeRows(keys: RowKey[]): void
  undo(): void
  redo(): void
  canUndo(): boolean
  canRedo(): boolean
  commitEdit(): void
  cancelEdit(): void
  expandAll(): void
  collapseAll(): void
  applyTransaction(tx: { add?: T[]; update?: Partial<T>[]; remove?: RowKey[] }): void
  exportTo(kind: 'xlsx' | 'csv' | 'pdf' | 'clipboard'): void
  getState(): Record<string, any>
  setFilter(key: string, g: FilterGroup | null): void
  setAdvancedFilter(g: FilterGroup): void
  setSearch(s: string): void
  setGroupBy(keys: string[]): void
  setSort(s: SortState[]): void
  autosizeAll(): void
  refresh(): void
  scrollToRow(k: RowKey): void
}

export interface DataGridProps<T extends Row> {
  schema: GridSchema<T>
  /** Dữ liệu (client) */
  rows?: T[]
  /** Nhận dữ liệu mới sau khi sửa / dán / nhập / thêm / xoá */
  onRowsChange?: (rows: T[]) => void
  /** Dữ liệu phía server: phân trang / sort / lọc / tìm kiếm do server xử lý */
  dataSource?: DataSource<T>
  selected?: RowKey[]
  onSelectedChange?: (keys: RowKey[]) => void
  loading?: boolean
  /** Chiều cao tối đa vùng cuộn (header + dòng tổng dính) */
  maxHeight?: number | string
  /** Chiều cao cố định (bắt buộc với dữ liệu rất lớn) */
  height?: number | string
  locale?: string
  messages?: Partial<GridMessages>
  dir?: 'ltr' | 'rtl'
  onCellChange?: (c: CellChange<T>) => void
  onRowClick?: (row: T, e: React.MouseEvent) => void
  onRowDoubleClick?: (row: T, e: React.MouseEvent) => void
  /** Nút trong ô actions / link */
  onAction?: (key: string, row: T) => void
  /** Mục tuỳ biến trong menu chuột phải */
  onContextAction?: (key: string, ctx: { row?: T; column?: GridColumn<T> }) => void
  onRowSave?: (row: T, old: T) => void
  onStateChange?: (s: Record<string, any>) => void
  /** Nút / nội dung đầu & cuối toolbar */
  toolbarStart?: ReactNode
  toolbarEnd?: ReactNode
  /** Nội dung dòng chi tiết (master–detail) */
  renderDetail?: (row: T) => ReactNode
  empty?: ReactNode
  statusEnd?: ReactNode
  footer?: ReactNode
  className?: string
  ref?: Ref<DataGridHandle<T>>
}

const DENSITY_H = { compact: 28, normal: 36, comfortable: 44 } as const

export function useDataGrid<T extends Row>(props: DataGridProps<T>) {
  const S = props.schema
  const bong = useBong()
  const locale = props.locale ?? bong.locale
  const dir = props.dir ?? bong.dir
  const t = useMemo(() => getMessages(locale, props.messages), [locale, props.messages])
  const selected = props.selected ?? []
  const hasDetail = !!S.detail || !!props.renderDetail
  const [density, setDensity] = useState<'compact' | 'normal' | 'comfortable'>(S.density ?? (bong.density === 'compact' ? 'compact' : 'normal'))
  const rh = S.rowHeight ?? DENSITY_H[density]
  const hh = Math.max(32, Math.min(40, rh))

  // thông báo cho trình đọc màn hình + thanh trạng thái
  const [announce, setAnnounce] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const statusTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const say = (msg: string, toStatus = true) => {
    setAnnounce(msg)
    if (!toStatus) return
    setStatusMsg(msg)
    clearTimeout(statusTimer.current)
    statusTimer.current = setTimeout(() => setStatusMsg(''), 4000)
  }

  // ── nguồn dữ liệu: props.rows (client) hoặc dataSource (server)
  const q = useGridQuery(S)
  const server = useServerData(props.dataSource, q)
  const [pending, setPending] = useState<T[] | null>(null)
  const pendingRef = useRef<T[] | null>(null)
  const propRows = useRef(props.rows)
  if (propRows.current !== props.rows) {
    // cha đã nhận dữ liệu mới → bỏ bản nháp nội bộ
    propRows.current = props.rows
    pendingRef.current = null
    if (pending) setPending(null)
  }
  const serverRowsRef = useRef(server.rows)
  serverRowsRef.current = server.rows
  const source = server.on ? server.rows : (pending ?? props.rows ?? [])
  const onRowsChange = useLatest(props.onRowsChange)
  const store: RowsStore<T> = {
    current: () => (server.on ? serverRowsRef.current : (pendingRef.current ?? propRows.current ?? [])),
    set: (next) => {
      if (server.on) {
        serverRowsRef.current = next
        server.setRows(next)
      } else {
        pendingRef.current = next
        setPending(next)
        onRowsChange.current?.(next)
      }
    },
  }

  const cols = useGridColumns(S, source, { hasDetail, selection: S.selection ?? 'none' })
  const m = useRowModel(S, cols, locale)
  const p = useGridPipeline(S, source, q, server, cols, m, { locale, t, hasDetail })
  const viewport = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [rootW, setRootW] = useState(1200)
  const bp = S.responsive === true ? 640 : typeof S.responsive === 'number' ? S.responsive : 0
  const cardMode = bp > 0 && rootW < bp
  useEffect(() => {
    if (!root.current) return
    const ro = new ResizeObserver(() => setRootW(root.current?.clientWidth ?? 1200))
    ro.observe(root.current)
    return () => ro.disconnect()
  }, [])
  const v = useGridVirtual(S, viewport, root, cols, m, p, { rh, hh, hasDetail, dir, cardMode })
  const sel = useGridSelection(S, cols, m, p, { selected, onSelectedChange: props.onSelectedChange })
  const ed = useGridEditing(S, cols, m, store, { t, locale, onCellChange: props.onCellChange, onRowSave: props.onRowSave, say })
  const fmt = useGridFormat(S, cols.colByKey, m, p, { t, locale })
  const clip = useGridClipboard(cols, m, sel, ed, { t, locale, say })
  const hasSummary = !!S.summary
  const summaryLabel = (typeof S.summary === 'object' ? S.summary.label : undefined) ?? t.total
  const summaryRows = useMemo(() => (m.mode === 'tree' ? source.flatMap(m.leavesOfRow) : p.filteredRows), [m.mode, source, p.filteredRows, m.lazyKids])
  const io = useGridIO(S, cols, m, p, fmt, ed, store, { t, locale, serverOn: server.on, summaryLabel, summaryRows, hasSummary, say })
  const gridState = useGridPersist(S, cols, q, { density, setDensity, aggOverride: fmt.aggOverride, setAggOverride: fmt.setAggOverride, onStateChange: props.onStateChange })

  // nhãn nhóm / dòng tổng trải tới cột tổng hợp đầu tiên
  const labelSpan = (() => {
    const i = v.renderLeaves.findIndex((c) => !!(c.aggregate || c.aggregateExpression || fmt.aggOverride[c.key]))
    return i < 0 ? Math.max(1, v.renderCols.length) : i === 0 ? 1 : i
  })()

  // ═══ ⑨ BÀN PHÍM & CUỘN ═══
  const ensureVisible = (f = sel.focus) => {
    const vp = viewport.current
    if (!vp || !f) return
    const headH = hh * cols.headDepth
    const frozenH = p.frozenRows.length * rh
    const bi = p.bodyRows.findIndex((d) => d.t === 'row' && d.key === f.rk)
    if (bi >= 0) {
      const top = v.offsets ? v.offsets[bi] : (vp.querySelector<HTMLElement>(`tr[data-rk="${CSS.escape(String(f.rk))}"]`)?.offsetTop ?? 0) - headH
      const bottom = top + rh
      const foot = hasSummary ? hh : 0
      if (top < vp.scrollTop + frozenH) vp.scrollTop = top - frozenH
      else if (bottom + headH + frozenH > vp.scrollTop + vp.clientHeight - foot) vp.scrollTop = bottom + headH + frozenH - vp.clientHeight + foot
    }
    const c = cols.colByKey.get(f.ck)
    if (c && !cols.leafPin(c)) {
      let x = 0
      for (const l of cols.leafCols) {
        if (l.key === c.key) break
        if (!cols.leafPin(l)) x += cols.widthOf(l)
      }
      const w = cols.widthOf(c)
      const visW = vp.clientWidth - cols.pinnedLeftW - cols.pinnedRightW
      const sl = Math.abs(vp.scrollLeft)
      const sign = dir === 'rtl' ? -1 : 1
      if (x < sl) vp.scrollLeft = x * sign
      else if (x + w > sl + visW) vp.scrollLeft = (x + w - visW) * sign
    }
  }
  const pendingVisible = useRef(false)
  useEffect(() => {
    if (pendingVisible.current) {
      pendingVisible.current = false
      ensureVisible()
    }
  })
  const setFocusCell = (f: { rk: RowKey; ck: string }, extend = false) => {
    sel.setFocus(f)
    if (!extend || !sel.cellSel) sel.setAnchor(f)
    pendingVisible.current = true
  }
  const moveFocus = (dr: number, dc: number, wrap = false, extend = false) => {
    const rows = sel.navRows
    const cs = sel.navCols
    if (!rows.length || !cs.length) return
    let ri = sel.focus ? (sel.navRowIndex.get(sel.focus.rk) ?? 0) : 0
    let ci = sel.focus ? (cols.leafIndex.get(sel.focus.ck) ?? 0) : 0
    ci += dc
    if (wrap && ci >= cs.length) (ci = 0), ri++
    if (wrap && ci < 0) (ci = cs.length - 1), ri--
    ci = Math.max(0, Math.min(cs.length - 1, ci))
    ri = Math.max(0, Math.min(rows.length - 1, ri + dr))
    setFocusCell({ rk: rows[ri].key, ck: cs[ci].key }, extend)
  }
  const focusGrid = () => requestAnimationFrame(() => viewport.current?.focus({ preventScroll: true }))

  // sửa ô
  const editorRef = useRef<GridEditorHandle>(null)
  const startEdit = (seed?: string) => {
    const f = sel.focus
    if (!f) return
    const c = cols.colByKey.get(f.ck)
    const r = ed.findRow(f.rk)
    if (!c || !r || !ed.canEdit(c, r)) return
    if (S.editMode === 'row') return ed.startRowEdit(f.rk)
    if (ed.isToggle(c)) return void ed.setCells([{ rk: f.rk, col: c, value: !r[c.key] }])
    ed.setEditCell({ ...f, seed })
  }
  const onCommit = (value: any, move: MoveDir = 'none') => {
    const e = ed.editCellRef.current
    if (!e) return
    const c = cols.colByKey.get(e.ck)!
    const res = ed.setCells([{ rk: e.rk, col: c, value }])
    // không hợp lệ → giữ trình sửa, trả focus để sửa tiếp hoặc Esc huỷ
    if (res.failed) return void requestAnimationFrame(() => editorRef.current?.focus())
    ed.setEditCell(null)
    if (move === 'down') moveFocus(1, 0)
    else if (move === 'right') moveFocus(0, 1, true)
    else if (move === 'left') moveFocus(0, -1, true)
    focusGrid()
  }
  const cancelEdit = () => {
    const e = ed.editCellRef.current
    if (e) ed.clearError(e.rk, e.ck)
    ed.setEditCell(null)
    ed.setRowEdit(null)
    focusGrid()
  }
  const saveRowEdit = () => {
    const ok = ed.saveRowEdit()
    if (ok) focusGrid()
    return ok
  }
  const addRow = (row: T, position: 'top' | 'bottom' = 'top') => {
    ed.snapshot()
    const list = store.current()
    store.set(position === 'top' ? [row, ...list] : [...list, row])
    ed.markNew([m.keyOf(row)])
    const first = cols.leafCols.find((c) => ed.canEdit(c, row))
    if (!first) return
    if (position === 'top') q.setPage(1)
    else if (q.pagingCfg && !q.infinite) q.setPage(Math.max(1, Math.ceil((p.filteredRows.length + 1) / q.pageSize)))
    const pos = { rk: m.keyOf(row), ck: first.key }
    sel.setBoth(pos)
    pendingVisible.current = true
    setTimeout(() => {
      viewport.current?.focus({ preventScroll: true })
      if (S.editMode === 'row') ed.startRowEdit(pos.rk)
      else if (!ed.isToggle(first)) ed.setEditCell(pos)
    }, 0)
  }
  const removeRows = (keys: RowKey[]) => {
    ed.removeRowsRaw(keys)
    const ks = new Set(keys)
    if (selected.some((k) => ks.has(k))) props.onSelectedChange?.(selected.filter((k) => !ks.has(k)))
  }
  const validateAll = () => {
    const list = ed.validateAll()
    if (list.length) setFocusCell({ rk: list[0].rowKey, ck: list[0].key })
    return list
  }

  // chọn ô bằng chuột
  const onCellDown = (e: React.MouseEvent, rk: RowKey, ck: string) => {
    if (e.button === 2 && sel.inRange(rk, ck)) return
    const ec = ed.editCellRef.current
    if (ec && !(ec.rk === rk && ec.ck === ck)) editorRef.current?.commit()
    if (ed.rowEditRef.current && ed.rowEditRef.current.rk !== rk) saveRowEdit()
    if (e.shiftKey && sel.anchor && sel.cellSel) sel.setFocus({ rk, ck })
    else sel.setBoth({ rk, ck })
    if (sel.cellSel && e.button === 0) sel.dragging.current = true
  }
  const onCellEnter = (rk: RowKey, ck: string) => sel.dragging.current && sel.setFocus({ rk, ck })
  useEffect(() => {
    const up = () => (sel.dragging.current = false)
    document.addEventListener('mouseup', up)
    return () => document.removeEventListener('mouseup', up)
  }, [])

  // ═══ ⑧ UI PHỤ ═══
  const tb = useMemo<ToolbarConfig | null>(() => {
    const val = S.toolbar
    if (!val) return null
    const def: ToolbarConfig = { search: true, filter: true, group: m.mode !== 'tree', columns: true, density: true, export: true, import: ed.editable, undo: ed.editable, bulkEdit: ed.editable && sel.selection === 'multiple', computed: false }
    return val === true ? def : { ...def, ...val }
  }, [S.toolbar, m.mode, ed.editable, sel.selection])
  const exportKinds = (tb?.export === true || tb?.export === undefined ? ['xlsx', 'csv', 'pdf', 'clipboard'] : tb?.export || []) as string[]
  const showStatus = S.statusBar ?? (!!tb || !!q.pagingCfg)

  // menu header / menu ngữ cảnh / menu dòng tổng
  const [popup, setPopup] = useState<{ x: number; y: number; items: PopupItem[]; ctx: { kind: 'header' | 'cell' | 'footer'; col?: GridColumn<T>; row?: T } } | null>(null)
  const openHeaderMenu = (rect: DOMRect, c: GridColumn<T>) => {
    const s = q.sorts.find((x) => x.key === c.key)
    const pin = cols.pinOf(cols.topOfLeaf.get(c.key) ?? c.key)
    const items: PopupItem[] = [
      ...(c.sortable !== false
        ? [
            { key: 'sort-asc', label: t.sortAsc, icon: 'arrow-up', checked: s?.order === 'asc' },
            { key: 'sort-desc', label: t.sortDesc, icon: 'arrow-down', checked: s?.order === 'desc' },
            ...(s ? [{ key: 'sort-clear', label: t.sortClear, icon: 'dismiss' }] : []),
            { key: 'd1', divider: true },
          ]
        : []),
      ...(c.filter !== false ? [{ key: 'filter', label: `${t.filter}…`, icon: 'filter' }] : []),
      ...(m.mode !== 'tree' && c.groupable !== false ? [q.groupBy.includes(c.key) ? { key: 'ungroup', label: t.ungroup, icon: 'dismiss' } : { key: 'group', label: t.groupBy, icon: 'folder' }] : []),
      { key: 'd2', divider: true },
      pin ? { key: 'unpin', label: t.unpin, icon: 'pin' } : { key: 'pin-left', label: t.pinLeft, icon: 'pin' },
      ...(pin !== 'right' ? [{ key: 'pin-right', label: t.pinRight, icon: 'pin' }] : []),
      { key: 'autosize', label: t.autosize, icon: 'arrow-sort' },
      { key: 'autosize-all', label: t.autosizeAll },
      { key: 'd3', divider: true },
      ...(c.hideable !== false ? [{ key: 'hide', label: t.hideColumn, icon: 'eye' }] : []),
      { key: 'columns', label: `${t.chooseColumns}…`, icon: 'settings' },
    ]
    setPopup({ x: rect.left, y: rect.bottom + 2, items, ctx: { kind: 'header', col: c } })
  }
  const openContextMenu = (x: number, y: number, d?: DataRow<T>, c?: GridColumn<T>) => {
    if (S.contextMenu === false) return
    if (d && c && !sel.inRange(d.key, c.key)) sel.setBoth({ rk: d.key, ck: c.key })
    const canEditAny = ed.editable && !!d
    const pinnedRow = d && p.pinnedRowKeys.includes(d.key)
    const custom = typeof S.contextMenu === 'function' ? S.contextMenu({ row: d?.row, column: c, value: d && c ? m.cellValue(c, d.row) : undefined }) : []
    const items: PopupItem[] = [
      { key: 'copy', label: t.copy, icon: 'copy', shortcut: 'Ctrl+C' },
      { key: 'copy-headers', label: t.copyWithHeaders, icon: 'copy' },
      ...(canEditAny
        ? [
            { key: 'cut', label: t.cut, shortcut: 'Ctrl+X', icon: 'attach' },
            { key: 'paste', label: t.paste, icon: 'document', shortcut: 'Ctrl+V' },
            { key: 'clear', label: t.clearCells, icon: 'dismiss', shortcut: 'Del' },
            { key: 'dE', divider: true },
            { key: 'edit', label: S.editMode === 'row' ? t.editRow : t.editCell, icon: 'edit', shortcut: 'F2', disabled: !(c && d && ed.canEdit(c, d.row)) },
            { key: 'delete-row', label: t.deleteRow, icon: 'delete', danger: true },
          ]
        : []),
      ...(d && p.frozenEnabled ? [{ key: 'dP', divider: true }, pinnedRow ? { key: 'unpin-row', label: t.unpinRow, icon: 'pin' } : { key: 'pin-row', label: t.pinRowTop, icon: 'pin' }] : []),
      ...(d && hasDetail ? [{ key: 'detail', label: t.showDetail, icon: 'open-external' }] : []),
      ...(ed.editable ? [{ key: 'dU', divider: true }, { key: 'undo', label: t.undo, icon: 'arrow-down', shortcut: 'Ctrl+Z', disabled: !ed.undoStack.length }, { key: 'redo', label: t.redo, icon: 'arrow-up', shortcut: 'Ctrl+Y', disabled: !ed.redoStack.length }] : []),
      ...(exportKinds.length ? [{ key: 'dX', divider: true }, { key: 'export-xlsx', label: `${t.export} ${t.exportExcel}`, icon: 'download' }] : []),
      ...(custom.length ? [{ key: 'dC', divider: true }, ...custom] : []),
    ]
    setPopup({ x, y, items, ctx: { kind: 'cell', col: c, row: d?.row } })
  }
  const openFooterMenu = (rect: DOMRect, c: GridColumn<T>) => {
    const cur = aggFnOf(c, fmt.aggOverride[c.key])
    const items: PopupItem[] = [
      { key: 'h', header: true, label: c.title },
      ...(isNumericType(c.cell) ? (['sum', 'avg', 'min', 'max'] as const).map((f) => ({ key: `agg-${f}`, label: fmt.AGG_LABEL[f], checked: cur === f })) : []),
      { key: 'agg-count', label: t.count, checked: cur === 'count' },
      { key: 'agg-none', label: t.none, checked: fmt.aggOverride[c.key] === 'none' || !cur },
    ]
    setPopup({ x: rect.left, y: rect.top - 4 - (items.length * 33 + 8), items, ctx: { kind: 'footer', col: c } })
  }
  const onPopupSelect = (key: string) => {
    const ctx = popup?.ctx
    const c = ctx?.col
    if (key.startsWith('agg-') && c) return fmt.setAggOverride({ ...fmt.aggOverride, [c.key]: key.slice(4) })
    switch (key) {
      case 'sort-asc': return c && p.toggleSort(c, false, 'asc', (x) => say(x, false))
      case 'sort-desc': return c && p.toggleSort(c, false, 'desc', (x) => say(x, false))
      case 'sort-clear': return c && p.toggleSort(c, false, null, (x) => say(x, false))
      case 'filter': return c && setTimeout(() => openFilterFor(c), 0)
      case 'group': return c && p.addGroup(c.key)
      case 'ungroup': return c && p.removeGroup(c.key)
      case 'pin-left': case 'pin-right': case 'unpin':
        if (c) cols.setPinned({ ...cols.pinned, [cols.topOfLeaf.get(c.key) ?? c.key]: key === 'unpin' ? null : key === 'pin-left' ? 'left' : 'right' })
        return
      case 'autosize': return c && autosize([c])
      case 'autosize-all': return autosize(cols.leafCols)
      case 'hide': return c && cols.setHidden(new Set(cols.hidden).add(c.key))
      case 'columns': return setTimeout(() => openChooser(), 0)
      case 'copy': return clip.copyRange(false)
      case 'copy-headers': return clip.copyRange(true)
      case 'cut': return clip.copyRange(false, true)
      case 'paste': return navigator.clipboard?.readText?.().then(clip.pasteText).catch(() => toast.info('Nhấn Ctrl+V để dán'))
      case 'clear': return clip.clearRange()
      case 'edit': return startEdit()
      case 'delete-row': {
        const { rows } = sel.rangeCells()
        return removeRows((rows.length ? rows : ctx?.row ? [ctx.row] : []).map(m.keyOf))
      }
      case 'pin-row': return ctx?.row && p.setPinnedRowKeys([...p.pinnedRowKeys, m.keyOf(ctx.row)])
      case 'unpin-row': return ctx?.row && p.setPinnedRowKeys(p.pinnedRowKeys.filter((k) => k !== m.keyOf(ctx.row!)))
      case 'detail': return ctx?.row && p.toggleDetail(m.keyOf(ctx.row))
      case 'undo': return ed.undo()
      case 'redo': return ed.redo()
      case 'export-xlsx': return io.doExport('xlsx')
    }
    props.onContextAction?.(key, { row: ctx?.row, column: c })
  }

  // lọc theo cột
  const [filterPop, setFilterPop] = useState<{ x: number; y: number; col: GridColumn<T> } | null>(null)
  const openFilterFor = (c: GridColumn<T>, th?: HTMLElement | null) => {
    const el = th ?? viewport.current?.querySelector<HTMLElement>(`th[data-col="${CSS.escape(c.key)}"]`)
    const r = el?.getBoundingClientRect()
    setFilterPop({ x: r?.left ?? 100, y: (r?.bottom ?? 100) + 2, col: c })
  }
  const distinctFor = useMemo(() => {
    const c = filterPop?.col
    if (!c) return []
    const out = new Map<string, { key: string; label: string; count: number }>()
    const others = { ...q.colFilters }
    delete others[c.key]
    const g: FilterGroup = { logic: 'and', conditions: [...Object.values(others), ...(countConditions(q.advFilter) ? [q.advFilter] : [])] }
    const base = source.filter((r) => p.matchSearch(r) && testGroup(g, r, m.access))
    const flat = (r: T): T[] => [r, ...m.kids(r).flatMap(flat)]
    ;(m.mode === 'tree' ? base.flatMap(flat) : base).forEach((r) => {
      const val = m.cellValue(c, r)
      ;(Array.isArray(val) ? val : [val]).forEach((x) => {
        const key = setKey(x)
        const e = out.get(key) ?? { key, label: Array.isArray(val) ? String(x) : m.displayText(c, r), count: 0 }
        e.count++
        out.set(key, e)
      })
    })
    return [...out.values()].sort((a, b) => (a.key === '' ? 1 : b.key === '' ? -1 : p.collator.compare(a.label, b.label)))
  }, [filterPop, source])
  const applyColFilter = (g: FilterGroup | null) => {
    const c = filterPop?.col
    if (!c) return
    const next = { ...q.colFilters }
    if (g) next[c.key] = g
    else delete next[c.key]
    q.setColFilters(next)
    setFilterPop(null)
  }
  const filterChips = (() => {
    const opLabel = (op: string) => (t as any)[`op_${op}`] ?? op
    const label = (f: string) => cols.colByKey.get(f)?.title ?? f
    const fv = (f: string, val: any) => {
      const c = cols.colByKey.get(f)
      return c ? formatValue(val, c.cell === 'progress' ? 'percent' : c.cell, c.cellOptions, locale) || String(val) : String(val)
    }
    const words = { and: t.and, or: t.or, not: t.not }
    const chips = Object.entries(q.colFilters).map(([k, g]) => ({ key: k, text: describe(g, label, opLabel as any, fv, words) }))
    if (countConditions(q.advFilter)) chips.push({ key: '__adv', text: `${t.advancedFilter}: ${describe(q.advFilter, label, opLabel as any, fv, words)}` })
    if (q.search) chips.push({ key: '__search', text: `“${q.search}”` })
    return chips
  })()
  const removeChip = (k: string) => {
    if (k === '__adv') q.setAdvFilter({ logic: 'and', conditions: [] })
    else if (k === '__search') (q.setSearchText(''), q.setSearch(''))
    else {
      const n = { ...q.colFilters }
      delete n[k]
      q.setColFilters(n)
    }
  }
  // thông báo số dòng sau khi lọc
  const lastCount = useRef(p.filteredCount)
  useEffect(() => {
    if (lastCount.current !== p.filteredCount && q.activeFilterCount) say(fmtMsg(t.showing, p.filteredCount, p.totalCount), false)
    lastCount.current = p.filteredCount
  }, [p.filteredCount])

  // bộ lọc nâng cao
  const [builder, setBuilder] = useState<FilterGroup | null>(null)
  const builderFields = useMemo<BuilderField[]>(
    () =>
      cols.allLeaves
        .filter((c) => c.filter !== false && c.cell !== 'actions')
        .map((c) => ({ key: c.key, title: c.title, kind: filterKindOf(c), options: c.editorOptions?.options ?? (c.cellOptions?.map ? Object.entries(c.cellOptions.map).map(([value, s]) => ({ label: s.label ?? value, value })) : undefined) })),
    [cols.allLeaves],
  )
  /** Xem trước số dòng khớp khi đang dựng bộ lọc (chỉ dữ liệu client) */
  const builderPreview = useMemo(() => {
    if (!builder || props.dataSource) return null
    const g: FilterGroup = { logic: 'and', conditions: [...Object.values(q.colFilters), builder] }
    return { hit: source.filter((r) => p.matchSearch(r) && testGroup(g, r, m.access)).length, total: source.length }
  }, [builder, source, q.colFilters, q.search, m.access])
  const openBuilder = () => {
    const draft: FilterGroup = JSON.parse(JSON.stringify(q.advFilter), (_k, val) => (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val) ? new Date(val) : val))
    const f0 = builderFields[0]
    if (!draft.conditions.length && f0) draft.conditions.push({ field: f0.key, op: f0.kind === 'number' ? 'gt' : f0.kind === 'set' ? 'in' : 'contains' })
    setBuilder(draft)
  }

  // chọn cột
  const [chooser, setChooser] = useState<{ x: number; y: number } | null>(null)
  const chooserBtn = useRef<HTMLSpanElement>(null)
  const openChooser = (el?: HTMLElement | null) => {
    const r = (el ?? chooserBtn.current ?? viewport.current)?.getBoundingClientRect()
    setChooser({ x: (r?.right ?? 300) - 320, y: (r?.bottom ?? 100) + 4 })
  }
  const chooserCols: ChooserCol[] = cols.orderedTop.map((c) => ({
    key: c.key,
    title: c.title,
    visible: !cols.hidden.has(c.key),
    pinned: cols.pinOf(c.key) ?? undefined,
    hideable: c.hideable !== false,
    children: c.children?.length ? c.children.map((ch) => ({ key: ch.key, title: ch.title, visible: !cols.hidden.has(ch.key), hideable: ch.hideable !== false })) : undefined,
  }))
  const toggleCol = (key: string, visible: boolean) => {
    const h = new Set(cols.hidden)
    visible ? h.delete(key) : h.add(key)
    cols.setHidden(h)
  }

  // cột tính toán thêm lúc chạy
  const [calc, setCalc] = useState({ open: false, title: '', expr: '', cell: 'number', agg: 'sum' })
  const calcCheck = useMemo(() => {
    if (!calc.expr.trim()) return { error: '', preview: '' }
    try {
      compile(calc.expr)
      const r = p.filteredRows[0]
      return { error: '', preview: r ? formatValue(evalRow(calc.expr, m.exprRow(r)), calc.cell, {}, locale) : '' }
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e), preview: '' }
    }
  }, [calc.expr, calc.cell, p.filteredRows])
  const addComputed = () => {
    if (!calc.title.trim() || !calc.expr.trim() || calcCheck.error) return
    cols.setExtraCols([...cols.extraCols, { key: `calc_${Date.now().toString(36)}`, title: calc.title.trim(), expression: calc.expr.trim(), cell: calc.cell as any, aggregate: calc.agg === 'none' ? undefined : (calc.agg as any), sortable: true }])
    setCalc({ open: false, title: '', expr: '', cell: 'number', agg: 'sum' })
  }
  const exprHint = cols.allLeaves.filter((c) => !c.expression).slice(0, 12).map((c) => (/^[\p{L}_][\p{L}\p{N}_]*$/u.test(c.key) ? c.key : `[${c.key}]`))

  // sửa hàng loạt
  const [bulk, setBulk] = useState<{ col: string | null; value: any } | null>(null)
  const bulkEditor = useRef<GridEditorHandle>(null)
  const bulkTargets = selected.length ? (selected.map((k) => ed.findRow(k)).filter(Boolean) as T[]) : sel.rangeCells().rows
  const bulkCols = cols.leafCols.filter((c) => c.editable && c.cell !== 'actions' && !c.value && !c.expression).map((c) => ({ label: c.title, value: c.key }))
  const applyBulk = () => {
    const c = bulk?.col ? cols.colByKey.get(bulk.col) : null
    if (!c) return
    const val = bulkEditor.current?.value() ?? bulk!.value
    const res = ed.setCells(bulkTargets.filter((r) => ed.canEdit(c, r)).map((r) => ({ rk: m.keyOf(r), col: c, value: val })))
    setBulk(null)
    toast.success(t.bulkEdit, `${res.applied} ${t.rows}` + (res.failed ? ` · ${fmtMsg(t.pastedErrors, res.failed)}` : ''))
  }

  // đổi độ rộng cột
  const resizing = useRef<{ key: string; startX: number; startW: number } | null>(null)
  const onResizeStart = (e: React.PointerEvent, c: GridColumn<T>) => {
    e.preventDefault()
    e.stopPropagation()
    resizing.current = { key: c.key, startX: e.clientX, startW: cols.widthOf(c) }
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onResizeMove = (e: React.PointerEvent) => {
    const r = resizing.current
    if (!r) return
    const dx = (e.clientX - r.startX) * (dir === 'rtl' ? -1 : 1)
    cols.setWidths((w) => ({ ...w, [r.key]: Math.max(48, Math.round(r.startW + dx)) }))
  }
  const onResizeEnd = () => (resizing.current = null)
  const autosize = (list: GridColumn<T>[]) => {
    const font = `14px ${getComputedStyle(document.body).fontFamily || 'Segoe UI'}`
    const sample = (sel.navRows.length ? sel.navRows.map((d) => d.row) : p.filteredRows).slice(0, 300)
    const next: Record<string, number> = {}
    list.forEach((c) => {
      const head = measureText(c.title, `600 ${font}`) + 56
      const body = sample.reduce((mx, r) => Math.max(mx, measureText(m.displayText(c, r), font)), 0) + 28 + (c.cell === 'user' ? 32 : c.cell === 'badge' ? 20 : 0)
      next[c.key] = Math.round(Math.max(56, Math.min(480, Math.max(head, body))))
    })
    cols.setWidths((w) => ({ ...w, ...next }))
  }

  // kéo tiêu đề cột: đổi thứ tự / thả vào thanh nhóm
  const [dragCol, setDragCol] = useState<string | null>(null)
  const [dropHint, setDropHint] = useState<{ key: string; side: 'before' | 'after' } | null>(null)
  const onHeadDragStart = (e: React.DragEvent, h: HeadCell<T>) => {
    if (resizing.current) return e.preventDefault()
    setDragCol(h.col.key)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('application/x-bong-col', h.col.key)
    e.dataTransfer.setData('text/plain', h.col.title)
  }
  const onHeadDragOver = (e: React.DragEvent, h: HeadCell<T>) => {
    if (!dragCol) return
    const src = cols.topOfLeaf.get(dragCol) ?? dragCol
    if (!cols.colOrder.includes(src) || h.top === src) return setDropHint(null)
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    const after = dir === 'rtl' ? e.clientX < r.left + r.width / 2 : e.clientX > r.left + r.width / 2
    if (dropHint?.key !== h.top || dropHint.side !== (after ? 'after' : 'before')) setDropHint({ key: h.top, side: after ? 'after' : 'before' })
  }
  const onHeadDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const src = dragCol && (cols.topOfLeaf.get(dragCol) ?? dragCol)
    const hint = dropHint
    setDragCol(null)
    setDropHint(null)
    if (!src || !hint || src === hint.key) return
    const order = cols.colOrder.filter((k) => k !== src)
    const i = order.indexOf(hint.key)
    order.splice(hint.side === 'after' ? i + 1 : i, 0, src)
    cols.setColOrder(order)
    const targetPin = cols.pinOf(hint.key)
    if (cols.pinOf(src) !== targetPin) cols.setPinned({ ...cols.pinned, [src]: targetPin })
  }
  const onHeadDragEnd = () => (setDragCol(null), setDropHint(null))
  const onGroupDrop = (e: React.DragEvent) => {
    const k = e.dataTransfer.getData('application/x-bong-col')
    if (!k) return
    e.preventDefault()
    const c = cols.colByKey.get(k)
    if (c && c.groupable !== false) p.addGroup(k)
  }

  // bàn phím trên lưới
  const onKey = (e: React.KeyboardEvent) => {
    if (ed.editCellRef.current || popup) return
    if (ed.rowEditRef.current) {
      if (e.key === 'Escape') (e.preventDefault(), cancelEdit())
      return
    }
    const mod = e.ctrlKey || e.metaKey
    const f = sel.focus
    if (!f) {
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Enter', 'Home'].includes(e.key) && sel.navRows.length) {
        e.preventDefault()
        setFocusCell({ rk: sel.navRows[0].key, ck: sel.navCols[0].key })
      }
      return
    }
    const c = cols.colByKey.get(f.ck)
    const r = ed.findRow(f.rk)
    const d = sel.navRows.find((x) => x.key === f.rk)
    const pageN = Math.max(1, Math.floor((v.view.h - hh * cols.headDepth) / rh) - 1)
    const first = sel.navRows[0]
    const last = sel.navRows[sel.navRows.length - 1]
    if (mod) {
      switch (e.key.toLowerCase()) {
        case 'c': e.preventDefault(); return void clip.copyRange(e.shiftKey)
        case 'x': if (ed.editable) (e.preventDefault(), clip.copyRange(false, true)); return
        case 'v': return // sự kiện paste xử lý
        case 'z': e.preventDefault(); return e.shiftKey ? ed.redo() : ed.undo()
        case 'y': e.preventDefault(); return ed.redo()
        case 'a': e.preventDefault(); return sel.selectAllCells()
        case 'home': e.preventDefault(); return setFocusCell({ rk: first.key, ck: sel.navCols[0].key }, e.shiftKey)
        case 'end': e.preventDefault(); return setFocusCell({ rk: last.key, ck: sel.navCols[sel.navCols.length - 1].key }, e.shiftKey)
      }
    }
    const fwd = dir === 'rtl' ? -1 : 1
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); return moveFocus(1, 0, false, e.shiftKey)
      case 'ArrowUp': e.preventDefault(); return moveFocus(-1, 0, false, e.shiftKey)
      case 'ArrowRight':
        e.preventDefault()
        if (e.altKey && d?.hasChildren && !d.open) return void p.toggleNode(d.key, d.row)
        return moveFocus(0, fwd, false, e.shiftKey)
      case 'ArrowLeft':
        e.preventDefault()
        if (e.altKey && d?.hasChildren && d.open) return void p.toggleNode(d.key, d.row)
        return moveFocus(0, -fwd, false, e.shiftKey)
      case 'PageDown': e.preventDefault(); return moveFocus(pageN, 0, false, e.shiftKey)
      case 'PageUp': e.preventDefault(); return moveFocus(-pageN, 0, false, e.shiftKey)
      case 'Tab': e.preventDefault(); return moveFocus(0, e.shiftKey ? -1 : 1, true)
      case 'Home': e.preventDefault(); return setFocusCell({ rk: f.rk, ck: sel.navCols[0].key }, e.shiftKey)
      case 'End': e.preventDefault(); return setFocusCell({ rk: f.rk, ck: sel.navCols[sel.navCols.length - 1].key }, e.shiftKey)
      case 'Enter':
      case 'F2':
        e.preventDefault()
        if (c && r && ed.canEdit(c, r)) return startEdit()
        if (d?.hasChildren) return void p.toggleNode(d.key, d.row)
        if (d && hasDetail) return p.toggleDetail(d.key)
        return
      case ' ':
        if (c && r && ed.isToggle(c) && ed.canEdit(c, r)) return e.preventDefault(), startEdit()
        if (sel.selection !== 'none' && r) return e.preventDefault(), sel.toggleRowSel(r)
        return
      case 'Delete':
      case 'Backspace':
        if (ed.editable) (e.preventDefault(), clip.clearRange())
        return
      case 'Escape':
        return sel.setAnchor(f)
      case 'ContextMenu':
      case 'F10': {
        if (e.key === 'F10' && !e.shiftKey) return
        e.preventDefault()
        const rect = viewport.current?.querySelector<HTMLElement>('td[data-active="true"]')?.getBoundingClientRect()
        if (d && c) openContextMenu(rect?.left ?? 100, rect?.bottom ?? 100, d, c)
        return
      }
      default:
        // gõ phím bắt đầu sửa (thay giá trị cũ)
        if (e.key.length === 1 && !mod && !e.altKey && c && r && ed.canEdit(c, r) && !ed.isToggle(c)) {
          const k = editorKind(c, r)
          if (!['select', 'combobox', 'date', 'custom'].includes(k)) {
            e.preventDefault()
            startEdit(e.key)
          }
        }
    }
  }
  const onPaste = (e: React.ClipboardEvent) => {
    if (ed.editCellRef.current || ed.rowEditRef.current) return
    const text = e.clipboardData?.getData('text/plain')
    if (text === undefined) return
    e.preventDefault()
    clip.pasteText(text)
  }
  // bấm ra ngoài khi đang sửa → lưu
  const docDown = useLatest((e: MouseEvent) => {
    const tg = e.target as HTMLElement
    const outside = (sel: string) => !tg.closest(sel) && !tg.closest('[data-bong-popup], [role=dialog], [role=menu], [aria-live]')
    if (ed.editCellRef.current && outside('td[data-editing="true"]')) editorRef.current?.commit()
    const re = ed.rowEditRef.current
    if (re && outside(`tr[data-rk="${CSS.escape(String(re.rk))}"]`)) saveRowEdit()
  })
  useEffect(() => {
    const h = (e: MouseEvent) => docDown.current(e)
    document.addEventListener('mousedown', h, true)
    return () => document.removeEventListener('mousedown', h, true)
  }, [])
  // nhấn giữ (cảm ứng) → menu ngữ cảnh
  const pressTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const onTouchStart = (e: React.PointerEvent, d: DataRow<T>, c: GridColumn<T>) => {
    if (e.pointerType !== 'touch') return
    clearTimeout(pressTimer.current)
    const { clientX, clientY } = e
    pressTimer.current = setTimeout(() => openContextMenu(clientX, clientY, d, c), 550)
  }
  const cancelPress = () => clearTimeout(pressTimer.current)
  // cuộn: virtual + vô hạn
  const onScroll = () => {
    v.onScrollPos()
    const vp = viewport.current
    if (!vp || !q.infinite || vp.scrollTop + vp.clientHeight <= vp.scrollHeight - rh * 6) return
    if (server.on) {
      if (!server.loading && server.rows.length < server.total) server.fetchServer(true)
    } else if (p.pageRows.length < p.filteredRows.length) q.setPage(q.page + 1)
  }
  const busy = !!props.loading || (server.loading && !server.loadingMore)

  useImperativeHandle(props.ref, () => ({
    validateAll,
    getChanges: ed.getChanges,
    hasChanges: () => ed.dirty.size > 0 || ed.newRows.size > 0,
    resetChanges: ed.resetChanges,
    addRow,
    removeRows,
    undo: ed.undo,
    redo: ed.redo,
    canUndo: () => ed.undoStack.length > 0,
    canRedo: () => ed.redoStack.length > 0,
    commitEdit: () => (ed.editCellRef.current ? editorRef.current?.commit() : saveRowEdit()),
    cancelEdit,
    expandAll: p.expandAll,
    collapseAll: p.collapseAll,
    applyTransaction: ed.applyTransaction,
    exportTo: io.doExport,
    getState: () => gridState,
    setFilter: (key, g) => {
      const n = { ...q.colFilters }
      g ? (n[key] = g) : delete n[key]
      q.setColFilters(n)
    },
    setAdvancedFilter: q.setAdvFilter,
    setSearch: (s) => (q.setSearchText(s), q.setSearch(s)),
    setGroupBy: q.setGroupBy,
    setSort: q.setSorts,
    autosizeAll: () => autosize(cols.leafCols),
    refresh: () => server.fetchServer(false),
    scrollToRow: (k) => sel.navRows.some((x) => x.key === k) && setFocusCell({ rk: k, ck: sel.navCols[0].key }),
  }))

  return {
    props, S, t, locale, dir, say, density, setDensity, rh, hh, announce, statusMsg, hasDetail, hasSummary, summaryLabel, summaryRows, labelSpan,
    q, server, source, cols, m, p, v, sel, ed, fmt, clip, io, viewport, root, cardMode, busy, selected,
    editorRef, startEdit, onCommit, cancelEdit, saveRowEdit, onCellDown, onCellEnter, onKey, onPaste, onScroll, onTouchStart, cancelPress,
    tb, exportKinds, showStatus, popup, setPopup, onPopupSelect, openHeaderMenu, openContextMenu, openFooterMenu,
    filterPop, setFilterPop, openFilterFor, distinctFor, applyColFilter, filterChips, removeChip,
    builder, setBuilder, builderFields, builderPreview, openBuilder, chooser, setChooser, chooserBtn, openChooser, chooserCols, toggleCol,
    calc, setCalc, calcCheck, addComputed, exprHint, bulk, setBulk, bulkEditor, bulkTargets, bulkCols, applyBulk,
    resizing, onResizeStart, onResizeMove, onResizeEnd, autosize, dragCol, dropHint, onHeadDragStart, onHeadDragOver, onHeadDrop, onHeadDragEnd, onGroupDrop,
    norm,
  }
}
export type GridCtl<T extends Row = Row> = ReturnType<typeof useDataGrid<T>>
