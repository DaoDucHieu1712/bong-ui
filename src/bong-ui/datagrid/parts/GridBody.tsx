import type { CSSProperties } from 'react'
import { BongCheckbox } from '../../components/Checkbox'
import { BongIcon } from '../../components/Icon'
import { BongSpinner } from '../../components/Spinner'
import { cx } from '../../hooks'
import { GridCell } from '../GridCell'
import { GridEditor } from '../GridEditor'
import { alignOf, justify } from '../hooks/useGridColumns'
import { CK } from '../hooks/useGridEditing'
import type { CellFormat } from '../hooks/useGridFormat'
import type { DataRow } from '../hooks/useGridPipeline'
import type { GridColumn, Row } from '../types'
import type { GridCtl } from '../useDataGrid'
import { specialStyle } from './GridHeader'

const ROW_STATE_DOT: Record<string, string> = { error: 'bg-danger', new: 'bg-success', dirty: 'bg-orange' }

/** Thân lưới: dòng nhóm, cộng nhóm, chi tiết, tải thêm, dòng dữ liệu (+ ô trống khi không có dữ liệu) */
export function GridBody<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { v, p, cols, t, fmt, sel } = g
  const groupBg = (depth: number) => (depth % 2 ? 'bg-surface-2' : 'bg-surface-3')
  const firstLeaf = v.renderLeaves[0]
  const firstPin = firstLeaf && cols.pinOffsets.get(firstLeaf.key)
  const stickyLabel: CSSProperties = firstPin ? { position: 'sticky', insetInlineStart: firstPin.offset, zIndex: 2 } : {}
  return (
    <tbody>
      {v.renderList.map((it) => {
        if (it.kind === 'spacer')
          return (
            <tr key={it.key} aria-hidden="true">
              <td colSpan={v.totalColspan} style={{ height: it.h, padding: 0, border: 0 }} />
            </tr>
          )
        const d = it.d
        if (d.t === 'group') {
          const st = sel.groupSelState(d.rows)
          return (
            <tr key={it.key} role="row" aria-expanded={d.open} aria-level={d.depth + 1} className="group/row cursor-pointer" style={{ height: g.rh }} onClick={() => p.toggleNode(d.key)}>
              {cols.specials.includes('rownum') && <td className="border-e border-b border-stroke-2 bg-surface-3" style={specialStyle(g, 'rownum')} />}
              {cols.specials.includes('select') && (
                <td className="border-b border-stroke-2 bg-surface-3 text-center" style={specialStyle(g, 'select')} onClick={(e) => e.stopPropagation()}>
                  <BongCheckbox className="py-0" checked={st === 'on'} indeterminate={st === 'mixed'} aria-label={d.label} onChange={() => sel.toggleGroupSel(d.rows)} />
                </td>
              )}
              {cols.specials.includes('detail') && <td className="border-b border-stroke-2 bg-surface-3" style={specialStyle(g, 'detail')} />}
              <td colSpan={g.labelSpan} className={cx('overflow-hidden border-b border-stroke-2 px-2 font-semibold whitespace-nowrap group-hover/row:bg-pressed', groupBg(d.depth))} style={{ paddingInlineStart: 8 + d.depth * 20, ...stickyLabel }}>
                <BongIcon name="chevron-right" size={12} strokeWidth={2} className={cx('me-1.5 inline text-fg-3 transition-transform duration-200 rtl:-scale-x-100', d.open && 'rotate-90')} />
                <span className="align-middle">{d.label}</span>
                <span className="ms-2 inline-block min-w-[18px] rounded-full bg-surface px-1.5 text-center align-middle text-[11px] leading-[18px] font-semibold text-fg-3">{d.rows.length}</span>
              </td>
              {v.renderCols.slice(g.labelSpan).map((rc) => {
                const a = rc.t === 'col' ? fmt.fmtAgg(rc.col, d.rows) : null
                return (
                  <td key={rc.t === 'col' ? rc.col.key : rc.key} className={cx('overflow-hidden border-b border-stroke-2 px-2.5 font-semibold whitespace-nowrap tabular-nums group-hover/row:bg-pressed', groupBg(d.depth))} style={rc.t === 'col' ? { textAlign: alignOf(rc.col), ...cols.stickyStyle(rc.col) } : {}}>
                    {a && (
                      <>
                        <span className="me-1 text-[11px] font-normal text-fg-3">{a.label}</span>
                        {a.text}
                      </>
                    )}
                  </td>
                )
              })}
            </tr>
          )
        }
        if (d.t === 'gfoot')
          return (
            <tr key={it.key} role="row" className="italic" style={{ height: g.rh }}>
              {cols.specials.map((k) => <td key={k} className="border-b border-stroke-2 bg-surface-2" style={specialStyle(g, k)} />)}
              <td colSpan={g.labelSpan} className="overflow-hidden border-b border-stroke-2 bg-surface-2 px-2 whitespace-nowrap text-fg-2" style={{ paddingInlineStart: 28 + d.depth * 20 }}>{d.label}</td>
              {v.renderCols.slice(g.labelSpan).map((rc) => (
                <td key={rc.t === 'col' ? rc.col.key : rc.key} className="overflow-hidden border-b border-stroke-2 bg-surface-2 px-2.5 font-semibold whitespace-nowrap not-italic tabular-nums" style={rc.t === 'col' ? { textAlign: alignOf(rc.col), ...cols.stickyStyle(rc.col) } : {}}>
                  {rc.t === 'col' && fmt.fmtAgg(rc.col, d.rows).text}
                </td>
              ))}
            </tr>
          )
        if (d.t === 'detail') {
          const D = g.S.detail?.component
          return (
            <tr key={it.key} role="row">
              <td colSpan={v.totalColspan} className="border-b border-stroke-2 bg-surface-2 p-0">
                <div tabIndex={0} className="sticky start-0 overflow-auto p-3 ps-10 outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--bong-focus)]" style={{ width: v.view.w, ...(v.virtualOn ? { height: v.detailH - 1 } : {}) }}>
                  {g.props.renderDetail ? g.props.renderDetail(d.row) : D ? <D row={d.row} /> : g.S.detail?.render?.(d.row)}
                </div>
              </td>
            </tr>
          )
        }
        if (d.t === 'more')
          return (
            <tr key={it.key}>
              <td colSpan={v.totalColspan} className="h-10 border-b border-stroke-2 bg-surface text-center">
                <span className="sticky start-0 inline-flex items-center justify-center gap-2 text-200 text-fg-3" style={{ width: v.view.w }}>
                  <BongSpinner size="tiny" />
                  {t.loading}
                </span>
              </td>
            </tr>
          )
        return <DataRowView key={it.key} g={g} d={d} bi={it.bi} fi={it.fi} />
      })}
      {!p.bodyRows.length && !p.frozenRows.length && !g.busy && (
        <tr>
          <td colSpan={v.totalColspan} className="border-0 p-0">
            <div className="sticky start-0 py-10 text-center text-fg-3" style={{ width: v.view.w }}>
              {g.props.empty ?? (
                <>
                  <BongIcon name={p.totalCount ? 'filter' : 'document'} size={28} className="mb-1 text-fg-4" />
                  <div>{p.totalCount ? t.noMatch : (g.S.emptyText ?? t.noData)}</div>
                  {p.totalCount > 0 && g.q.activeFilterCount > 0 && (
                    <button type="button" className="bong-link mt-1 text-200" onClick={g.q.clearAllFilters}>{t.clearAllFilters}</button>
                  )}
                </>
              )}
            </div>
          </td>
        </tr>
      )}
    </tbody>
  )
}

/** Một dòng dữ liệu */
function DataRowView<T extends Row>({ g, d, bi, fi }: { g: GridCtl<T>; d: DataRow<T>; bi: number; fi: number }) {
  const { cols, sel, ed, m, fmt, t, p, v, props, S } = g
  const re = ed.rowEdit?.rk === d.key ? ed.rowEdit : null
  const rowCf = fmt.cfRow(d.row)
  const state = ed.rowState(d.key)
  const selected = sel.selSet.has(d.key)
  const fullRowRange = sel.inRange(d.key, sel.navCols[0]?.key) && sel.inRange(d.key, sel.navCols[sel.navCols.length - 1]?.key)
  const specialBg = fi >= 0 ? 'bg-surface-2' : 'bg-surface group-hover/row:bg-hover'
  const firstRowEditable = re ? cols.leafCols.find((c) => ed.canEdit(c, d.row) && !ed.isToggle(c))?.key : undefined
  const bordered = S.bordered ?? true

  const tdClass = (c: GridColumn<T>, cf: CellFormat) => {
    const ck = CK(d.key, c.key)
    const p0 = cols.pinOffsets.get(c.key)
    const err = ed.errors.has(ck)
    const editing = ed.editCell?.rk === d.key && ed.editCell.ck === c.key
    return cx(
      'relative box-border overflow-hidden border-b border-stroke-2 px-2.5 align-middle whitespace-nowrap',
      bordered && 'border-e border-e-stroke-3 last:border-e-0',
      c.wrap && 'whitespace-normal! py-1.5',
      err
        ? 'bg-danger-bg! shadow-[inset_0_0_0_1px_var(--bong-danger)]'
        : ed.dirty.has(ck)
          ? "bg-flash! after:absolute after:end-0 after:top-0 after:border-4 after:border-transparent after:border-e-orange after:border-t-orange after:content-['']"
          : sel.inRange(d.key, c.key)
            ? 'bg-brand-subtle!'
            : selected
              ? 'bg-selected group-hover/row:bg-pressed'
              : fi >= 0
                ? 'bg-surface-2 group-hover/row:bg-hover'
                : cx('bg-surface group-hover/row:bg-hover', S.striped && bi % 2 === 1 && 'bg-surface-2'),
      sel.isActive(d.key, c.key) && (err ? 'shadow-[inset_0_0_0_2px_var(--bong-danger)]' : 'shadow-[inset_0_0_0_2px_var(--bong-brand)]'),
      p0?.edge && (p0.side === 'left' ? 'border-e border-e-stroke-2' : 'border-s border-s-stroke-2'),
      ed.editable && ed.canEdit(c, d.row) && 'cursor-cell',
      m.mode === 'tree' && d.hasChildren && m.isComputedCell(c, d.row) && 'text-fg-2',
      d.hasChildren && 'font-semibold',
      ed.flashing.has(ck) && 'animate-flash',
      editing && 'z-[3] overflow-visible! px-1!',
      typeof c.cellClass === 'function' && (c.cellClass(d.row) as any),
      ...cf.cls,
    )
  }
  const tdStyle = (c: GridColumn<T>, cf: CellFormat): CSSProperties => {
    const st: CSSProperties = { ...cols.stickyStyle(c), ...cf.style }
    if (fi >= 0) Object.assign(st, { position: 'sticky', top: cols.headDepth * g.hh + fi * g.rh, zIndex: cols.pinOffsets.has(c.key) ? 5 : 4 })
    else if (cols.pinOffsets.has(c.key)) st.zIndex = 2
    return st
  }

  return (
    <tr
      role="row"
      className={cx('group/row', S.rowClass?.(d.row) as any, ...rowCf.cls)}
      data-rk={d.key}
      aria-rowindex={d.num + cols.headDepth}
      aria-selected={sel.selection !== 'none' ? selected : undefined}
      aria-level={m.mode === 'tree' ? d.depth + 1 : undefined}
      aria-expanded={d.hasChildren ? d.open : undefined}
      style={{ height: g.rh, ...rowCf.style }}
      onClick={(e) => {
        props.onRowClick?.(d.row, e)
        if (sel.selection === 'single') sel.toggleRowSel(d.row, e.shiftKey)
      }}
      onDoubleClick={(e) => props.onRowDoubleClick?.(d.row, e)}
    >
      {cols.specials.includes('rownum') && (
        <td
          title={({ editing: t.rowStateEditing, error: t.rowStateError, new: t.rowStateNew, dirty: t.rowStateDirty } as Record<string, string>)[state]}
          className={cx('cursor-pointer border-e border-b border-stroke-2 px-1! text-center text-200 text-fg-3 tabular-nums', re ? 'bg-brand-subtle' : fullRowRange ? 'bg-brand-subtle-2 text-brand-fg' : 'bg-surface-2 hover:bg-hover')}
          style={specialStyle(g, 'rownum', fi)}
          onMouseDown={(e) => (e.preventDefault(), sel.selectRowRange(d))}
        >
          {re ? (
            <span className="inline-flex gap-0.5" onMouseDown={(e) => e.stopPropagation()}>
              <button type="button" aria-label={t.save} className="grid size-5 cursor-pointer place-items-center rounded border-0 bg-brand text-fg-on-brand" onClick={(e) => (e.stopPropagation(), g.saveRowEdit())}>
                <BongIcon name="checkmark" size={12} strokeWidth={2.4} />
              </button>
              <button type="button" aria-label={t.cancel} className="grid size-5 cursor-pointer place-items-center rounded border-0 bg-surface-4 text-fg-2" onClick={(e) => (e.stopPropagation(), g.cancelEdit())}>
                <BongIcon name="dismiss" size={12} strokeWidth={2.4} />
              </button>
            </span>
          ) : (
            <span className="inline-flex items-center justify-center gap-0.5">
              {state === 'editing' ? <BongIcon name="edit" size={12} className="text-brand" /> : ROW_STATE_DOT[state] && <span className={cx('size-1.5 rounded-full', ROW_STATE_DOT[state])} />}
              {fi >= 0 && p.pinnedRowKeys.includes(d.key) && <BongIcon name="pin" size={11} className="text-brand" />}
              {d.num}
            </span>
          )}
        </td>
      )}
      {cols.specials.includes('select') && (
        <td className={cx('border-b border-stroke-2 text-center', selected ? 'bg-selected' : specialBg)} style={specialStyle(g, 'select', fi)} onClick={(e) => e.stopPropagation()}>
          <span
            className="inline-flex align-middle"
            onClickCapture={(e) => {
              e.stopPropagation()
              e.preventDefault()
              sel.toggleRowSel(d.row, e.shiftKey)
            }}
          >
            <BongCheckbox className="py-0" checked={selected} aria-label={`${g.t.selectRow} ${d.num}`} />
          </span>
        </td>
      )}
      {cols.specials.includes('detail') && (
        <td className={cx('border-b border-stroke-2 text-center', specialBg)} style={specialStyle(g, 'detail', fi)}>
          <button type="button" tabIndex={-1} aria-expanded={p.detailOpen.has(d.key)} aria-label={t.showDetail} className="grid size-6 cursor-pointer place-items-center rounded border-0 bg-transparent text-fg-3 hover:bg-pressed" onClick={(e) => (e.stopPropagation(), p.toggleDetail(d.key))}>
            <BongIcon name="chevron-right" size={12} strokeWidth={2} className={cx('transition-transform duration-200 rtl:-scale-x-100', p.detailOpen.has(d.key) && 'rotate-90')} />
          </button>
        </td>
      )}
      {v.rowCells(d, bi).map((cell) => {
        if (cell.rc.t === 'gap') return <td key={cell.rc.key} className="border-b border-stroke-2 bg-surface group-hover/row:bg-hover" />
        if (cell.skip) return null
        const c = cell.rc.col
        const rowForView = re ? (re.draft as T) : d.row
        const value = re && !m.isComputedCell(c, d.row) ? re.draft[c.key] : m.cellValue(c, rowForView)
        const cf = fmt.cfCell(c, d.row, m.cellValue(c, d.row))
        const ck = CK(d.key, c.key)
        const editing = ed.editCell?.rk === d.key && ed.editCell.ck === c.key
        const isTreeCol = m.mode === 'tree' && c.key === (S.treeColumn ?? v.renderLeaves[0]?.key)
        const indent = c.key === v.renderLeaves[0]?.key && (m.mode === 'tree' || p.grouping)
        return (
          <td
            key={c.key}
            role="gridcell"
            className={tdClass(c, cf)}
            style={tdStyle(c, cf)}
            colSpan={cell.span > 1 ? cell.span : undefined}
            rowSpan={cell.rowspan > 1 ? cell.rowspan : undefined}
            aria-colindex={(cols.leafIndex.get(c.key) ?? 0) + cols.specials.length + 1}
            aria-selected={sel.cellSel ? sel.isActive(d.key, c.key) || sel.inRange(d.key, c.key) : undefined}
            aria-readonly={ed.editable ? !ed.canEdit(c, d.row) : undefined}
            aria-invalid={ed.errors.has(ck) || undefined}
            data-active={sel.isActive(d.key, c.key) || undefined}
            data-editing={editing || undefined}
            title={ed.errors.get(ck) ?? (c.ellipsis ? m.displayText(c, d.row) : undefined)}
            onMouseDown={(e) => g.onCellDown(e, d.key, c.key)}
            onMouseEnter={() => g.onCellEnter(d.key, c.key)}
            onDoubleClick={(e) => (e.stopPropagation(), g.startEdit())}
            onContextMenu={(e) => {
              e.preventDefault()
              g.openContextMenu(e.clientX, e.clientY, d, c)
            }}
            onPointerDown={(e) => g.onTouchStart(e, d, c)}
            onPointerUp={g.cancelPress}
            onPointerMove={g.cancelPress}
          >
            {/* data bar (định dạng có điều kiện) */}
            {cf.bar && <span className="pointer-events-none absolute inset-y-1 start-0.5 rounded-sm" style={{ width: `calc(${cf.bar.pct}% - 4px)`, background: cf.bar.color }} />}
            <div className={cx('relative flex h-full min-w-0 items-center gap-1', justify(c))} style={indent ? { paddingInlineStart: d.depth * 20 + (m.mode === 'tree' && !d.hasChildren ? 20 : 0) } : undefined}>
              {isTreeCol && d.hasChildren && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={d.open ? t.collapse : t.expand}
                  className="-ms-0.5 grid size-5 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent text-fg-3 hover:bg-pressed hover:text-fg"
                  onClick={(e) => (e.stopPropagation(), p.toggleNode(d.key, d.row))}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {m.loadingKids.has(d.key) ? <BongSpinner size="tiny" /> : <BongIcon name="chevron-right" size={12} strokeWidth={2} className={cx('transition-transform duration-200 rtl:-scale-x-100', d.open && 'rotate-90')} />}
                </button>
              )}
              {cf.icon && <BongIcon name={cf.icon.name} size={14} strokeWidth={2} style={{ color: cf.icon.color }} />}
              {editing ? (
                <GridEditor ref={g.editorRef} column={c} row={d.row} value={d.row[c.key]} seed={ed.editCell!.seed} error={ed.errors.get(ck)} onCommit={g.onCommit} onCancel={g.cancelEdit} />
              ) : re && ed.canEdit(c, d.row) && !ed.isToggle(c) ? (
                <GridEditor
                  mode="row"
                  autoFocus={c.key === firstRowEditable}
                  column={c}
                  row={d.row}
                  value={re.draft[c.key]}
                  error={re.errors[c.key]}
                  onDraft={(val) => ed.setRowDraft(c.key, val)}
                  onCommit={(val) => (ed.setRowDraft(c.key, val), setTimeout(g.saveRowEdit, 0))}
                  onCancel={g.cancelEdit}
                />
              ) : (
                <GridCell
                  column={c}
                  row={rowForView}
                  value={value}
                  rowKey={d.key}
                  depth={d.depth}
                  locale={g.locale}
                  interactive={ed.canEdit(c, d.row)}
                  onToggle={(val) => (re ? ed.setRowDraft(c.key, val) : ed.setCells([{ rk: d.key, col: c, value: val }]))}
                  onAction={(k) => props.onAction?.(k, d.row)}
                />
              )}
            </div>
          </td>
        )
      })}
    </tr>
  )
}
