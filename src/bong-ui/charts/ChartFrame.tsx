import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { BongButton } from '../components/Button'
import { cx } from '../hooks'
import { useBong } from '../provider/BongProvider'

export interface ChartSeries { key: string; name: string; values: (number | null)[]; color?: string }
export interface ChartTooltip { x: number; y: number; title: ReactNode; rows: { color?: string; name: ReactNode; value: ReactNode }[] }

/** Đo bề rộng khung (ResizeObserver) — biểu đồ vẽ lại theo bề rộng thật */
export function useWidth<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T>(null)
  const [w, setW] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    setW(el.clientWidth || fallback)
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setW(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

export interface ChartFrameProps {
  title?: ReactNode
  description?: ReactNode
  /** Mô tả ngắn cho trình đọc màn hình (tóm tắt xu hướng) */
  summary: string
  legend?: { key: string; name: string; color: string; hidden?: boolean; value?: ReactNode }[]
  onToggle?: (key: string) => void
  /** Bảng dữ liệu thay thế (a11y, in ấn, người mù màu) */
  table: { columns: string[]; rows: (string | number)[][] }
  tooltip?: ChartTooltip | null
  height: number
  className?: string
  children: (width: number) => ReactNode
  actions?: ReactNode
}

/** Khung chung của mọi biểu đồ: tiêu đề, chú giải (bấm để ẩn chuỗi, màu không đổi), tooltip, nút xem dạng bảng */
export function ChartFrame({ title, description, summary, legend, onToggle, table, tooltip, height, className, children, actions }: ChartFrameProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const [ref, width] = useWidth<HTMLDivElement>()
  const [asTable, setAsTable] = useState(false)
  const id = useId()
  return (
    <figure className={cx('m-0 flex flex-col gap-2 font-sans text-fg', className)} aria-labelledby={title ? `${id}-t` : undefined}>
      {
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            {title && <div id={`${id}-t`} className="text-400 font-semibold">{title}</div>}
            {description && <div className="text-200 text-fg-3">{description}</div>}
          </div>
          {actions}
          <BongButton size="small" appearance="subtle" icon={asTable ? 'data-bar' : 'layout-stack'} aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>
            {asTable ? (en ? 'Chart' : 'Biểu đồ') : en ? 'Table' : 'Bảng'}
          </BongButton>
        </div>
      }
      {legend && legend.length > 1 && !asTable && (
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-200" aria-label={en ? 'Legend' : 'Chú giải'}>
          {legend.map((l) => (
            <li key={l.key}>
              <button
                type="button"
                aria-pressed={!l.hidden}
                disabled={!onToggle}
                onClick={() => onToggle?.(l.key)}
                className={cx('inline-flex cursor-pointer items-center gap-1.5 rounded border-0 bg-transparent px-1 py-0.5 font-sans text-200 text-fg-2 enabled:hover:bg-hover disabled:cursor-default focus-visible:ring-fluent', l.hidden && 'text-fg-4 line-through')}
              >
                <span aria-hidden className="size-2.5 rounded-sm" style={{ background: l.hidden ? 'var(--bong-stroke-2)' : l.color }} />
                {l.name}
                {l.value !== undefined && <span className="font-semibold text-fg tabular-nums">{l.value}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {asTable ? (
        <div tabIndex={0} className="bong-scroll overflow-auto rounded border border-stroke-2 focus-visible:outline-none focus-visible:ring-fluent" style={{ maxHeight: height + 40 }}>
          <table className="w-full border-collapse text-300">
            <caption className="sr-only">{summary}</caption>
            <thead className="sticky top-0 bg-surface-2">
              <tr>{table.columns.map((c, i) => <th key={i} scope="col" className={cx('border-b border-stroke-2 px-3 py-1.5 font-semibold', i ? 'text-end' : 'text-start')}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-b border-stroke-3 last:border-0">
                  {r.map((v, j) => (j === 0 ? <th key={j} scope="row" className="px-3 py-1 text-start font-normal">{v}</th> : <td key={j} className="px-3 py-1 text-end tabular-nums">{v}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={ref} className="relative w-full" style={{ height }}>
          <span className="sr-only">{summary}</span>
          {children(width)}
          {tooltip && (
            <div
              role="status"
              data-chart-tooltip
              className="pointer-events-none absolute z-10 min-w-36 rounded-md bg-surface px-3 py-2 text-200 shadow-16"
              style={{ left: Math.min(Math.max(0, tooltip.x + 12), Math.max(0, width - 180)), top: Math.max(0, tooltip.y - 8) }}
            >
              <div className="mb-1 font-semibold">{tooltip.title}</div>
              {tooltip.rows.map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  {r.color && <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: r.color }} />}
                  <span className="flex-1 text-fg-2">{r.name}</span>
                  <span className="font-semibold tabular-nums">{r.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </figure>
  )
}

/** Trạng thái ẩn / hiện chuỗi (màu giữ theo chuỗi, không tô lại) */
export function useHidden() {
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const toggle = (k: string) => setHidden((h) => {
    const n = new Set(h)
    n.has(k) ? n.delete(k) : n.add(k)
    return n
  })
  return [hidden, toggle] as const
}
