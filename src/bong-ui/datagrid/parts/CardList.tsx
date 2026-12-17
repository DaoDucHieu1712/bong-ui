import { BongCheckbox } from '../../components/Checkbox'
import { BongIcon } from '../../components/Icon'
import { cx } from '../../hooks'
import { GridCell } from '../GridCell'
import type { Row } from '../types'
import type { GridCtl } from '../useDataGrid'

/** Dạng thẻ cho màn hẹp (responsive) */
export function GridCardList<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { p, cols, m, sel, t, props, S } = g
  const [first, ...rest] = cols.leafCols
  return (
    <div role="list" className="scrollbar-thin flex min-h-0 flex-1 flex-col gap-2 overflow-auto bg-canvas p-2" style={{ maxHeight: props.maxHeight }}>
      {[...p.frozenRows, ...p.bodyRows].map((d) =>
        d.t === 'group' ? (
          <div key={d.key} className="flex cursor-pointer items-center gap-2 px-1 pt-2 text-300 font-semibold" onClick={() => p.toggleNode(d.key)}>
            <BongIcon name="chevron-right" size={12} className={cx('transition-transform', d.open && 'rotate-90')} />
            {d.label}
            <span className="text-200 text-fg-3">({d.rows.length})</span>
          </div>
        ) : d.t === 'row' ? (
          <div key={d.key} role="listitem" className={cx('rounded-lg bg-surface p-3 shadow-2', sel.selSet.has(d.key) && 'ring-2 ring-brand')} onClick={(e) => props.onRowClick?.(d.row, e)}>
            <div className="mb-2 flex items-center gap-2">
              {sel.selection === 'multiple' && (
                <span onClick={(e) => e.stopPropagation()}>
                  <BongCheckbox className="py-0" checked={sel.selSet.has(d.key)} aria-label={`${g.t.selectRow} ${d.num}`} onChange={() => sel.toggleRowSel(d.row)} />
                </span>
              )}
              {m.mode === 'tree' && <span className="text-fg-4" style={{ paddingInlineStart: d.depth * 12 }}>{d.depth ? '└' : ''}</span>}
              <div className="min-w-0 flex-1 font-semibold">
                {first && <GridCell column={first} row={d.row} value={m.cellValue(first, d.row)} rowKey={d.key} depth={d.depth} locale={g.locale} />}
              </div>
              {d.hasChildren && (
                <button type="button" aria-label={d.open ? t.collapse : t.expand} className="grid size-7 cursor-pointer place-items-center rounded border-0 bg-transparent text-fg-3" onClick={(e) => (e.stopPropagation(), p.toggleNode(d.key, d.row))}>
                  <BongIcon name="chevron-down" size={14} className={d.open ? 'rotate-180' : ''} />
                </button>
              )}
            </div>
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-200">
              {rest.map((c) => (
                <div key={c.key} className="contents">
                  <dt className="text-fg-3">{c.title}</dt>
                  <dd className="m-0 flex min-w-0 items-center">
                    <GridCell column={c} row={d.row} value={m.cellValue(c, d.row)} rowKey={d.key} depth={d.depth} locale={g.locale} onAction={(k) => props.onAction?.(k, d.row)} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null,
      )}
      {!p.bodyRows.length && !p.frozenRows.length && <div className="py-10 text-center text-fg-3">{p.totalCount ? t.noMatch : (S.emptyText ?? t.noData)}</div>}
    </div>
  )
}
