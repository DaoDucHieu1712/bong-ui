import { BongIcon } from '../../components/Icon'
import { BongPagination } from '../../components/Pagination'
import { cx } from '../../hooks'
import { alignOf } from '../hooks/useGridColumns'
import type { Row } from '../types'
import type { GridCtl } from '../useDataGrid'

/** Dòng tổng (grand total) — bấm ô để đổi phép tổng hợp */
export function GridSummary<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { cols, v, fmt, p } = g
  if (!g.hasSummary || (!p.bodyRows.length && !p.frozenRows.length)) return null
  const first = v.renderLeaves[0]
  const firstPin = first && cols.pinOffsets.get(first.key)
  const cell = 'sticky bottom-0 overflow-hidden border-t border-stroke bg-surface-3 px-2.5 whitespace-nowrap'
  return (
    <tfoot>
      <tr role="row" style={{ height: g.hh }}>
        {cols.specials.map((k) => <td key={k} className="sticky bottom-0 z-[6] border-t border-stroke bg-surface-3" style={{ insetInlineStart: cols.specialOffset(k) }} />)}
        <td colSpan={g.labelSpan} className={cx(cell, 'z-[5] font-bold')} style={firstPin ? { insetInlineStart: firstPin.offset, zIndex: 6 } : {}}>{g.summaryLabel}</td>
        {v.renderCols.slice(g.labelSpan).map((rc) => {
          if (rc.t === 'gap') return <td key={rc.key} className={cx(cell, 'z-[5]')} />
          const c = rc.col
          const a = fmt.fmtAgg(c, g.summaryRows)
          const clickable = c.cell !== 'actions'
          return (
            <td
              key={c.key}
              title={clickable ? g.t.aggHint : undefined}
              className={cx(cell, 'z-[5] font-bold tabular-nums', clickable && 'cursor-pointer hover:bg-pressed')}
              style={{ textAlign: alignOf(c), ...cols.stickyStyle(c), ...(cols.pinOffsets.has(c.key) ? { zIndex: 6 } : {}) }}
              onClick={(e) => clickable && g.openFooterMenu(e.currentTarget.getBoundingClientRect(), c)}
            >
              <span className="me-1 text-[11px] font-normal text-fg-3">{a.label}</span>
              {a.text}
            </td>
          )
        })}
      </tr>
    </tfoot>
  )
}

/** Thanh trạng thái: số dòng / đã lọc / đã chọn, thống kê vùng chọn, phân trang */
export function GridStatusBar<T extends Row>({ g }: { g: GridCtl<T> }) {
  const { t, p, q, sel, server } = g
  if (!g.showStatus) return null
  const nf = new Intl.NumberFormat(g.locale)
  const num = (n: number | null) => (n === null ? '—' : new Intl.NumberFormat(g.locale, { maximumFractionDigits: 2 }).format(n))
  const rs = sel.rangeStats
  return (
    <div role="status" className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1 border-t border-stroke-2 bg-surface-2 px-3 py-1 text-200 text-fg-2">
      <span className="tabular-nums">
        <b className="font-semibold text-fg">{nf.format(p.filteredCount)}</b> {t.rows}
        {p.filteredCount !== p.totalCount && <> ({t.filtered} / {nf.format(p.totalCount)})</>}
        {g.selected.length > 0 && <> · <b className="font-semibold text-brand-fg">{nf.format(g.selected.length)}</b> {t.selected}</>}
      </span>
      {rs && (
        <span className="flex flex-wrap gap-x-3 tabular-nums">
          <span>{t.count}: <b className="font-semibold text-fg">{nf.format(rs.count)}</b></span>
          {rs.sum !== null && (
            <>
              <span>{t.sum}: <b className="font-semibold text-fg">{num(rs.sum)}</b></span>
              <span>{t.avg}: <b className="font-semibold text-fg">{num(rs.avg)}</b></span>
              <span>{t.min}: <b className="font-semibold text-fg">{num(rs.min)}</b></span>
              <span>{t.max}: <b className="font-semibold text-fg">{num(rs.max)}</b></span>
            </>
          )}
        </span>
      )}
      {server.error ? (
        <span className="inline-flex items-center gap-1 text-danger">
          <BongIcon name="error" size={14} />
          {server.error}
          <button type="button" className="bong-link text-200" onClick={() => server.fetchServer(false)}>↻</button>
        </span>
      ) : (
        g.statusMsg && <span className="text-brand-fg">{g.statusMsg}</span>
      )}
      <span className="flex-1" />
      {g.props.statusEnd}
      {q.pagingCfg && !q.infinite && g.m.mode !== 'tree' && (
        <BongPagination
          size="small"
          page={q.page}
          pageSize={q.pageSize}
          total={server.on ? server.total : p.filteredRows.length}
          pageSizes={q.pagingCfg.pageSizes ?? [10, 20, 50, 100]}
          showSummary={false}
          onChange={(pg, size) => {
            q.setPageSize(size)
            q.setPage(pg)
          }}
        />
      )}
    </div>
  )
}
