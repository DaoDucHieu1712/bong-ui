import { useT } from '../provider/BongProvider'
import { cx } from '../hooks'
import { BongButton } from './Button'
import { BongSelect } from './Select'

export interface PaginationProps {
  /** Trang hiện tại (bắt đầu từ 1) */
  page: number
  pageSize?: number
  total: number
  pageSizes?: number[]
  /** Số nút trang quanh trang hiện tại */
  siblings?: number
  showSummary?: boolean
  showPageSize?: boolean
  size?: 'small' | 'medium'
  onChange?: (page: number, pageSize: number) => void
  className?: string
}
const nf = new Intl.NumberFormat('vi-VN')

/** [1, '…', 4, 5, 6, '…', 20] */
export function pageItems(page: number, count: number, s = 1): (number | '…')[] {
  if (count <= s * 2 + 5) return Array.from({ length: count }, (_, i) => i + 1)
  const left = Math.max(page - s, 2)
  const right = Math.min(page + s, count - 1)
  const out: (number | '…')[] = [1]
  if (left > 3) out.push('…')
  else for (let i = 2; i < left; i++) out.push(i)
  for (let i = left; i <= right; i++) out.push(i)
  if (right < count - 2) out.push('…')
  else for (let i = right + 1; i < count; i++) out.push(i)
  out.push(count)
  return out
}

export function BongPagination({ page, pageSize = 20, total, pageSizes = [10, 20, 50, 100], siblings = 1, showSummary = true, showPageSize = true, size = 'medium', onChange, className }: PaginationProps) {
  const tr = useT()
  const count = Math.max(1, Math.ceil(total / pageSize))
  const from = total ? (page - 1) * pageSize + 1 : 0
  const to = Math.min(total, page * pageSize)
  const go = (p: number) => {
    const n = Math.min(Math.max(1, p), count)
    if (n !== page) onChange?.(n, pageSize)
  }
  const sm = size === 'small'
  return (
    <nav aria-label={tr('pagination')} className={cx('flex flex-wrap items-center gap-4 font-sans text-fg-2', sm ? 'text-200' : 'text-300', className)}>
      {showSummary && <span className="tabular-nums">{nf.format(from)}–{nf.format(to)} / {nf.format(total)}</span>}
      {showPageSize && (
        <BongSelect
          className={sm ? 'w-27.5' : 'w-32.5'}
          size={size}
          value={pageSize}
          aria-label={tr('rowsPerPage')}
          options={pageSizes.map((s) => ({ label: tr('perPage', s), value: s }))}
          // giữ bản ghi đầu tiên đang xem trong trang mới
          onChange={(v) => onChange?.(Math.max(1, Math.ceil(from / v)), v)}
        />
      )}
      <div className="ms-auto flex items-center gap-0.5">
        <BongButton appearance="subtle" size={sm ? 'small' : 'medium'} icon="chevron-left" aria-label={tr('prevPage')} disabled={page <= 1} onClick={() => go(page - 1)} />
        {pageItems(page, count, siblings).map((it, i) =>
          it === '…' ? (
            <span key={`e${i}`} className="min-w-6 text-center text-fg-3">…</span>
          ) : (
            <button
              key={it}
              type="button"
              aria-current={it === page ? 'page' : undefined}
              onClick={() => go(it)}
              className={cx(
                'cursor-pointer rounded border-0 px-1.5 [font:inherit] tabular-nums focus-visible:ring-fluent',
                sm ? 'h-6 min-w-6 text-200' : 'h-8 min-w-8',
                it === page ? 'bg-brand-subtle font-semibold text-brand-fg' : 'bg-transparent text-fg hover:bg-hover active:bg-pressed',
              )}
            >
              {it}
            </button>
          ),
        )}
        <BongButton appearance="subtle" size={sm ? 'small' : 'medium'} icon="chevron-right" aria-label={tr('nextPage')} disabled={page >= count} onClick={() => go(page + 1)} />
      </div>
    </nav>
  )
}
