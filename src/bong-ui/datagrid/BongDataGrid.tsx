import type { CSSProperties } from 'react'
import { cx } from '../hooks'
import { GridBody } from './parts/GridBody'
import { GridCardList } from './parts/CardList'
import { GridDialogs } from './parts/GridDialogs'
import { GridSummary, GridStatusBar } from './parts/GridFooter'
import { GridColGroup, GridHeader } from './parts/GridHeader'
import { GridFilterChips, GridGroupPanel, GridToolbar } from './parts/Toolbar'
import type { Row } from './types'
import { useDataGrid, type DataGridProps } from './useDataGrid'

/**
 * BongDataGrid — lưới dữ liệu cấu hình bằng schema.
 * Logic chia theo hook trong ./hooks:
 *   ① useGridColumns  ② useRowModel · useGridQuery · useServerData · useGridPipeline
 *   ③ useGridVirtual · useGridFormat  ④ useGridSelection  ⑤ useGridEditing
 *   ⑥ useGridClipboard  ⑦ useGridIO  · useGridPersist   — ghép lại ở useDataGrid (bàn phím, chuột, popup)
 */
export function BongDataGrid<T extends Row>(props: DataGridProps<T>) {
  const g = useDataGrid(props)
  const { S, cols, v, sel, m } = g
  const bordered = S.bordered ?? true
  return (
    <div
      ref={g.root}
      dir={g.dir}
      className={cx('flex min-w-0 flex-col overflow-hidden rounded bg-surface font-sans text-300 text-fg', bordered && 'border border-stroke-2', props.className)}
      style={{ height: props.height, '--rh': `${g.rh}px`, '--hh': `${g.hh}px` } as CSSProperties}
    >
      <GridToolbar g={g} />
      <GridGroupPanel g={g} />
      <GridFilterChips g={g} />
      {g.cardMode ? (
        <GridCardList g={g} />
      ) : (
        <div
          ref={g.viewport}
          tabIndex={0}
          role={m.mode === 'tree' || g.q.groupBy.length ? 'treegrid' : 'grid'}
          aria-rowcount={g.p.filteredCount + cols.headDepth + (g.hasSummary ? 1 : 0)}
          aria-colcount={cols.leafCols.length + cols.specials.length}
          aria-multiselectable={sel.selection === 'multiple' || sel.cellSel || undefined}
          aria-label={S.title}
          aria-busy={g.busy || undefined}
          className="scrollbar-thin relative min-h-0 flex-1 overflow-auto outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--bong-focus)]"
          style={{ maxHeight: props.maxHeight }}
          onKeyDown={g.onKey}
          onScroll={g.onScroll}
          onPaste={g.onPaste}
          onPointerMove={g.onResizeMove}
          onPointerUp={g.onResizeEnd}
          onPointerCancel={g.onResizeEnd}
        >
          <table role="presentation" className="border-separate border-spacing-0 [table-layout:fixed]" style={{ width: v.tableWidth, minWidth: '100%' }}>
            <GridColGroup g={g} />
            <GridHeader g={g} />
            <GridBody g={g} />
            <GridSummary g={g} />
          </table>
          {g.busy && (
            <div className="pointer-events-none sticky start-0 bottom-0 z-[8] flex h-0 justify-center">
              <div className="pointer-events-auto absolute bottom-6 flex items-center gap-2 rounded-full bg-surface px-4 py-2 shadow-8">
                <span className="size-3.5 animate-spin rounded-full border-2 border-stroke-2 border-t-brand" />
                <span className="text-200">{g.t.loading}</span>
              </div>
            </div>
          )}
        </div>
      )}
      <GridStatusBar g={g} />
      {props.footer}
      <span className="sr-only" aria-live="polite" aria-atomic="true">{g.announce}</span>
      <GridDialogs g={g} />
    </div>
  )
}
