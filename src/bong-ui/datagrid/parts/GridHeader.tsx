import type { CSSProperties } from 'react'
import { BongCheckbox } from '../../components/Checkbox'
import { BongIcon } from '../../components/Icon'
import { cn } from '../../components/tv'
import { cx } from '../../hooks'
import { alignOf, justify, leavesOfCol, SPECIAL_W, type HeadCell, type SpecialKey } from '../hooks/useGridColumns'
import type { Row } from '../types'
import type { GridCtl } from '../useDataGrid'

export const thBase = 'box-border border-b border-stroke-2 bg-surface-2 px-2.5 text-start align-middle font-semibold whitespace-nowrap'

/** style dính (sticky) cho cột đặc biệt (#, chọn, chi tiết) */
export function specialStyle<T extends Row>(g: GridCtl<T>, k: SpecialKey, fi = -1, head = -1): CSSProperties {
  return {
    position: 'sticky',
    insetInlineStart: g.cols.specialOffset(k),
    ...(head >= 0 ? { top: head * g.hh, zIndex: 7 } : fi >= 0 ? { top: g.cols.headDepth * g.hh + fi * g.rh, zIndex: 5 } : { zIndex: 2 }),
  }
}

export function GridColGroup<T extends Row>({ g }: { g: GridCtl<T> }) {
  return (
    <colgroup>
      {g.cols.specials.map((k) => <col key={k} style={{ width: SPECIAL_W[k] }} />)}
      {g.v.renderCols.map((rc) => <col key={rc.t === 'col' ? rc.col.key : rc.key} style={{ width: rc.t === 'col' ? g.cols.widthOf(rc.col) : rc.width }} />)}
    </colgroup>
  )
}

/** Header nhiều tầng: sort (Shift = nhiều cột), lọc, menu, kéo đổi thứ tự, kéo mép đổi độ rộng */
export function GridHeader<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { cols, t, q, ed, sel, v } = g
  const bordered = g.S.bordered ?? true
  const iconBtn = 'grid size-5 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent hover:bg-pressed'
  return (
    <thead>
      {cols.headerRows.map((hr, li) => {
        const items: (HeadCell<T> | { gap: string })[] = v.colVirtualOn
          ? v.renderCols.map((rc) => (rc.t === 'col' ? hr.find((h) => h.col.key === rc.col.key)! : { gap: rc.key }))
          : hr
        return (
          <tr key={li} role="row" aria-rowindex={li + 1} style={{ height: g.hh }}>
            {li === 0 && (
              <>
                {cols.specials.includes('rownum') && (
                  <th scope="col" rowSpan={cols.headDepth} className={cn(thBase, 'border-e px-1! text-center text-200 text-fg-3')} style={specialStyle(g, 'rownum', -1, 0)}>#</th>
                )}
                {cols.specials.includes('select') && (
                  <th scope="col" rowSpan={cols.headDepth} className={cn(thBase, 'px-0! text-center')} style={specialStyle(g, 'select', -1, 0)}>
                    <BongCheckbox className="py-0 align-middle" checked={sel.allChecked} indeterminate={sel.someChecked} aria-label={t.selectAll} onChange={sel.toggleAllRows} />
                  </th>
                )}
                {cols.specials.includes('detail') && (
                  <th scope="col" rowSpan={cols.headDepth} className={thBase} style={specialStyle(g, 'detail', -1, 0)}><span className="sr-only">{t.showDetail}</span></th>
                )}
              </>
            )}
            {items.map((item) => {
              if ('gap' in item) return <th key={item.gap} className={thBase} style={{ position: 'sticky', top: li * g.hh, zIndex: 5 }} />
              const c = item.col
              const sortIdx = q.sorts.findIndex((s) => s.key === c.key)
              const s = q.sorts[sortIdx]
              const pinKey = item.leaf ? c.key : item.first.key
              const filtered = !!q.colFilters[c.key]
              return (
                <th
                  key={c.key + li}
                  role="columnheader"
                  scope="col"
                  data-col={c.key}
                  colSpan={item.colspan}
                  rowSpan={item.rowspan}
                  aria-sort={item.leaf && s ? (s.order === 'asc' ? 'ascending' : 'descending') : undefined}
                  aria-colindex={item.leaf ? (cols.leafIndex.get(c.key) ?? 0) + cols.specials.length + 1 : undefined}
                  draggable={c.reorderable !== false && cols.colOrder.includes(item.top) && !g.resizing.current}
                  className={cn(
                    thBase,
                    'group/th relative select-none',
                    bordered && 'border-e border-e-stroke-3',
                    !item.leaf && 'bg-surface-3! text-center',
                    g.dropHint?.key === item.top && (g.dropHint.side === 'before' ? 'shadow-[inset_2px_0_0_var(--bong-brand)]' : 'shadow-[inset_-2px_0_0_var(--bong-brand)]'),
                    item.leaf && cols.pinOffsets.get(pinKey)?.edge && 'border-e-stroke-2',
                    c.headerClass,
                    g.dragCol && leavesOfCol(c).some((l) => l.key === g.dragCol) && 'opacity-50',
                  )}
                  style={{
                    ...(item.leaf ? { textAlign: alignOf(c) } : {}),
                    ...cols.stickyStyle(item.leaf ? c : item.first),
                    position: 'sticky',
                    top: li * g.hh,
                    zIndex: cols.pinOffsets.has(pinKey) ? 7 : 6,
                  }}
                  onDragStart={(e) => g.onHeadDragStart(e, item)}
                  onDragOver={(e) => g.onHeadDragOver(e, item)}
                  onDrop={g.onHeadDrop}
                  onDragEnd={g.onHeadDragEnd}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    if (item.leaf) g.openHeaderMenu(e.currentTarget.getBoundingClientRect(), c)
                  }}
                >
                  <div className={cx('flex items-center gap-1', item.leaf ? justify(c) : 'justify-center')}>
                    {item.leaf && c.sortable !== false ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        title={c.description ?? t.sortHint}
                        onClick={(e) => g.p.toggleSort(c, e.shiftKey, undefined, (msg) => g.say(msg, false))}
                        className={cx(
                          '-mx-1.5 inline-flex min-w-0 cursor-pointer items-center gap-1 rounded border-0 bg-transparent px-1.5 py-1 font-sans text-[length:inherit] font-semibold text-fg hover:bg-hover',
                          alignOf(c) === 'right' && 'flex-row-reverse',
                        )}
                      >
                        <span className="truncate">
                          {c.title}
                          {c.required && ed.editable && <span className="ps-0.5 text-danger">*</span>}
                        </span>
                        {s && (
                          <>
                            <BongIcon name={s.order === 'asc' ? 'arrow-up' : 'arrow-down'} size={13} strokeWidth={2} className="shrink-0 text-brand-fg" />
                            {q.sorts.length > 1 && <sup className="text-[10px] text-brand-fg">{sortIdx + 1}</sup>}
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="truncate" title={c.description}>
                        {c.title}
                        {item.leaf && c.required && ed.editable && <span className="ps-0.5 text-danger">*</span>}
                      </span>
                    )}
                    {item.leaf && filtered && (
                      <button type="button" tabIndex={-1} aria-label={`${t.filter} ${c.title}`} className={cx(iconBtn, 'text-brand-fg')} onClick={(e) => (e.stopPropagation(), g.openFilterFor(c, e.currentTarget.closest('th')))}>
                        <BongIcon name="filter" size={13} strokeWidth={2.2} />
                      </button>
                    )}
                  </div>
                  {/* nút lọc + menu: hiện khi hover, phủ mép phải để không chiếm chỗ tiêu đề */}
                  {item.leaf && c.cell !== 'actions' && (
                    <div className="absolute inset-y-0 end-1.5 hidden items-center gap-0.5 bg-linear-to-l from-surface-2 from-70% to-transparent ps-4 group-hover/th:flex group-focus-within/th:flex pointer-coarse:flex rtl:bg-linear-to-r">
                      {c.filter !== false && !filtered && (
                        <button type="button" tabIndex={-1} aria-label={`${t.filter} ${c.title}`} className={cx(iconBtn, 'text-fg-3 hover:text-fg')} onClick={(e) => (e.stopPropagation(), g.openFilterFor(c, e.currentTarget.closest('th')))}>
                          <BongIcon name="filter" size={13} />
                        </button>
                      )}
                      <button type="button" tabIndex={-1} aria-label={`Menu ${c.title}`} className={cx(iconBtn, 'text-fg-3 hover:text-fg')} onClick={(e) => (e.stopPropagation(), g.openHeaderMenu(e.currentTarget.getBoundingClientRect(), c))}>
                        <BongIcon name="more-vertical" size={13} />
                      </button>
                    </div>
                  )}
                  {item.leaf && c.resizable !== false && (
                    <span
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`Resize ${c.title}`}
                      className="absolute inset-y-0 -end-1 z-[1] w-2 cursor-col-resize touch-none after:absolute after:inset-y-2 after:start-1/2 after:w-0.5 after:rounded after:bg-brand after:opacity-0 after:content-[''] hover:after:opacity-100 pointer-coarse:w-4"
                      onPointerDown={(e) => g.onResizeStart(e, c)}
                      onDoubleClick={(e) => (e.stopPropagation(), g.autosize([c]))}
                      onClick={(e) => e.stopPropagation()}
                      onDragStart={(e) => e.preventDefault()}
                    />
                  )}
                </th>
              )
            })}
          </tr>
        )
      })}
    </thead>
  )
}
