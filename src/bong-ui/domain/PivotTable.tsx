import { useMemo, useState } from 'react'
import { BongButton } from '../components/Button'
import { BongIcon } from '../components/Icon'
import { BongSelect } from '../components/Select'
import { cx } from '../hooks'
import { useBong } from '../provider/BongProvider'
import { pivot, type PivotAggregate as Aggregate, type PivotConfig } from './logic'

export interface PivotField { key: string; label: string; /** có thể làm giá trị (số) */ numeric?: boolean }
export interface PivotTableProps<T extends Record<string, any>> {
  data: T[]
  fields: PivotField[]
  /** Cấu hình ban đầu (người dùng đổi được trên thanh cấu hình) */
  defaultConfig: PivotConfig<T>
  onConfigChange?: (cfg: PivotConfig<T>) => void
  format?: (v: number, aggregate: Aggregate) => string
  /** Tô nền ô theo độ lớn trong bảng */
  heat?: boolean
  /** Ẩn thanh cấu hình (chỉ hiển thị) */
  readOnly?: boolean
  maxHeight?: number
  className?: string
}

const AGG_VI: Record<Aggregate, string> = { sum: 'Tổng', count: 'Đếm', avg: 'Trung bình', min: 'Nhỏ nhất', max: 'Lớn nhất' }
const AGG_EN: Record<Aggregate, string> = { sum: 'Sum', count: 'Count', avg: 'Average', min: 'Min', max: 'Max' }

/** Bảng pivot: đổi chiều hàng (nhiều cấp, có tổng phụ), chiều cột, giá trị và phép tổng hợp ngay trên giao diện */
export function BongPivotTable<T extends Record<string, any>>({ data, fields, defaultConfig, onConfigChange, format, heat, readOnly, maxHeight = 480, className }: PivotTableProps<T>) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const AGG = en ? AGG_EN : AGG_VI
  const [cfg, setCfgState] = useState(defaultConfig)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const setCfg = (p: Partial<PivotConfig<T>>) => {
    const n = { ...cfg, ...p }
    setCfgState(n)
    setCollapsed(new Set())
    onConfigChange?.(n)
  }
  const res = useMemo(() => pivot(data, cfg), [data, cfg])
  const fmt = (v: number | null) => (v === null ? '—' : format ? format(v, cfg.aggregate) : v.toLocaleString(locale, { maximumFractionDigits: cfg.aggregate === 'avg' ? 2 : 0 }))
  const visible = res.rows.filter((r) => !r.path.slice(0, -1).some((_, i) => collapsed.has(r.path.slice(0, i + 1).join('\u0001'))))
  const leafVals = res.rows.filter((r) => r.leaf).flatMap((r) => Object.values(r.values).filter((v): v is number => v !== null))
  const hi = Math.max(1, ...leafVals)
  const label = (k?: string) => fields.find((f) => f.key === k)?.label ?? k ?? ''
  const fieldOpts = fields.map((f) => ({ label: f.label, value: f.key }))
  const valueOpts = [{ label: en ? '(row count)' : '(số dòng)', value: '' }, ...fields.filter((f) => f.numeric).map((f) => ({ label: f.label, value: f.key }))]
  return (
    <div className={cx('flex flex-col gap-3 font-sans text-fg', className)}>
      {!readOnly && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3 rounded-lg border border-stroke-2 bg-surface-2 p-3" role="group" aria-label={en ? 'Pivot settings' : 'Cấu hình pivot'}>
          <label className="flex flex-col gap-1 text-200 font-semibold">{en ? 'Rows' : 'Hàng'}<BongSelect size="small" multiple value={cfg.rows} options={fieldOpts} onChange={(rows: any[]) => rows.length && setCfg({ rows })} aria-label={en ? 'Rows' : 'Hàng'} /></label>
          <label className="flex flex-col gap-1 text-200 font-semibold">{en ? 'Columns' : 'Cột'}<BongSelect size="small" clearable value={cfg.column ?? null} options={fieldOpts.filter((f) => !cfg.rows.includes(f.value as any))} onChange={(column: any) => setCfg({ column: column ?? undefined })} aria-label={en ? 'Columns' : 'Cột'} /></label>
          <label className="flex flex-col gap-1 text-200 font-semibold">{en ? 'Value' : 'Giá trị'}<BongSelect size="small" value={cfg.value ?? ''} options={valueOpts} onChange={(v: any) => setCfg({ value: v || undefined, aggregate: v ? (cfg.aggregate === 'count' ? 'sum' : cfg.aggregate) : 'count' })} aria-label={en ? 'Value' : 'Giá trị'} /></label>
          <label className="flex flex-col gap-1 text-200 font-semibold">{en ? 'Aggregate' : 'Phép tổng hợp'}<BongSelect size="small" value={cfg.aggregate} disabled={!cfg.value} options={(Object.keys(AGG) as Aggregate[]).map((a) => ({ label: AGG[a], value: a }))} onChange={(aggregate: Aggregate) => setCfg({ aggregate })} aria-label={en ? 'Aggregate' : 'Phép tổng hợp'} /></label>
        </div>
      )}
      <div className="flex items-center gap-2 text-200 text-fg-3">
        <span>{AGG[cfg.aggregate]} {cfg.value ? label(cfg.value) : en ? 'of rows' : 'số dòng'} · {cfg.rows.map(label).join(' › ')}{cfg.column ? ` × ${label(cfg.column)}` : ''}</span>
        <span className="flex-1" />
        {cfg.rows.length > 1 && (
          <>
            <BongButton size="small" appearance="subtle" onClick={() => setCollapsed(new Set())}>{en ? 'Expand all' : 'Mở tất cả'}</BongButton>
            <BongButton size="small" appearance="subtle" onClick={() => setCollapsed(new Set(res.rows.filter((r) => !r.leaf).map((r) => r.key)))}>{en ? 'Collapse all' : 'Thu gọn'}</BongButton>
          </>
        )}
      </div>
      <div tabIndex={0} role="region" aria-label={en ? 'Pivot table' : 'Bảng pivot'} className="bong-scroll overflow-auto rounded-lg border border-stroke-2 focus-visible:outline-none focus-visible:ring-fluent" style={{ maxHeight }}>
        <table className="w-full border-collapse text-300">
          <thead className="sticky top-0 z-[1] bg-surface-2">
            <tr>
              <th scope="col" className="border-b border-stroke-2 px-3 py-2 text-start font-semibold">{cfg.rows.map(label).join(' › ')}</th>
              {cfg.column && res.columns.map((c) => <th key={c} scope="col" className="border-b border-stroke-2 px-3 py-2 text-end font-semibold whitespace-nowrap">{c}</th>)}
              <th scope="col" className="border-b border-s border-stroke-2 px-3 py-2 text-end font-semibold">{en ? 'Total' : 'Tổng'}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const isOpen = !collapsed.has(r.key)
              return (
                <tr key={r.key} className={cx('border-b border-stroke-3', !r.leaf && 'bg-surface-2 font-semibold')}>
                  <th scope="row" className="px-3 py-1.5 text-start font-[inherit]" style={{ paddingInlineStart: 12 + r.depth * 20 }}>
                    {r.leaf ? (
                      <span className="ps-5">{r.label}</span>
                    ) : (
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setCollapsed((s) => { const n = new Set(s); n.has(r.key) ? n.delete(r.key) : n.add(r.key); return n })}
                        className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 font-sans text-inherit [font-weight:inherit] focus-visible:ring-fluent"
                      >
                        <BongIcon name="chevron-right" size={14} className={cx('transition-transform', isOpen && 'rotate-90 rtl:rotate-90')} />
                        {r.label}
                      </button>
                    )}
                  </th>
                  {cfg.column &&
                    res.columns.map((c) => {
                      const v = r.values[c]
                      const t = heat && r.leaf && v !== null ? Math.max(0, v) / hi : 0
                      return (
                        <td key={c} className="px-3 py-1.5 text-end tabular-nums" style={t ? { background: `color-mix(in srgb, var(--bong-series-1) ${Math.round(t * 35)}%, transparent)` } : undefined}>
                          {fmt(v)}
                        </td>
                      )
                    })}
                  <td className="border-s border-stroke-2 px-3 py-1.5 text-end font-semibold tabular-nums">{fmt(r.total)}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="sticky bottom-0 bg-surface-3 font-semibold">
            <tr>
              <th scope="row" className="border-t-2 border-stroke px-3 py-2 text-start">{en ? 'Grand total' : 'Tổng cộng'}</th>
              {cfg.column && res.columns.map((c) => <td key={c} className="border-t-2 border-stroke px-3 py-2 text-end tabular-nums">{fmt(res.columnTotals[c])}</td>)}
              <td className="border-s border-t-2 border-stroke px-3 py-2 text-end tabular-nums">{fmt(res.grandTotal)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
