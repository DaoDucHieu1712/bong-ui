import { useT } from '../provider/BongProvider'
import { memo } from 'react'
import { BongAvatar } from '../components/Avatar'
import { BongBadge } from '../components/Badge'
import { BongButton } from '../components/Button'
import { BongIcon } from '../components/Icon'
import { BongMenu, type MenuItem } from '../components/Menu'
import { BongTag } from '../components/Tag'
import { BongTooltip } from '../components/Tooltip'
import { code128, sanitizeCellHtml } from '../core/utils'
import { cx } from '../hooks'
import { formatValue, getRegisteredCell, heatColor, optionLabel } from './cells'
import type { GridColumn, Row, RowKey } from './types'

export interface GridCellProps {
  column: GridColumn<any>
  row: Row
  value: any
  rowKey: RowKey
  depth: number
  /** checkbox / switch bấm được */
  interactive?: boolean
  locale?: string
  onToggle?: (v: boolean) => void
  onAction?: (key: string) => void
}

const CHECK = <svg viewBox="0 0 12 12" className="size-3"><path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
const stop = (e: React.SyntheticEvent) => e.stopPropagation()

/** Ô hiển thị — chọn renderer theo column.render / component / registerCell / cell */
export const GridCell = memo(function GridCell({ column, row, value, rowKey, depth, interactive, locale = 'vi-VN', onToggle, onAction }: GridCellProps) {
  const tr = useT()
  const o = column.cellOptions ?? {}
  const type = column.cell ?? 'text'
  // 1. tuỳ biến
  if (column.render) return <>{column.render({ row, value, column, rowKey, depth })}</>
  if (column.component) {
    const C = column.component
    return <C row={row} value={value} column={column} rowKey={rowKey} depth={depth} />
  }
  const Registered = getRegisteredCell(column.cell)
  if (Registered) return <Registered row={row} value={value} column={column} />

  // 2. actions (không phụ thuộc value)
  if (type === 'actions') {
    const items: MenuItem[] = typeof o.items === 'function' ? o.items(row) : (o.items ?? [])
    return (
      <span className="inline-flex items-center" onClick={stop} onMouseDown={stop}>
        {(o.inline ?? []).map((a) => (
          <BongTooltip key={a.key} content={a.label}>
            <BongButton appearance="subtle" size="small" icon={a.icon} aria-label={a.label} className={a.danger ? 'enabled:hover:text-danger' : ''} onClick={() => onAction?.(a.key)} />
          </BongTooltip>
        ))}
        {items.length > 0 && (
          <BongMenu items={items} placement="bottom-end" onSelect={(k) => onAction?.(k)}>
            {({ toggle, aria }) => <BongButton appearance="subtle" size="small" icon="more" aria-label={tr('actions')} {...aria} onClick={toggle} />}
          </BongMenu>
        )}
      </span>
    )
  }
  // 3. checkbox / switch
  if (type === 'checkbox')
    return (
      <span
        role="checkbox"
        aria-checked={!!value}
        aria-label={column.title}
        className={cx('inline-grid size-4 place-items-center rounded-sm border align-middle text-fg-on-brand', value ? 'border-brand bg-brand' : 'border-stroke-accessible bg-surface', interactive && 'cursor-pointer')}
        onClick={(e) => (e.stopPropagation(), interactive && onToggle?.(!value))}
      >
        {value ? CHECK : null}
      </span>
    )
  if (type === 'switch')
    return (
      <span
        role="switch"
        aria-checked={!!value}
        aria-label={column.title}
        className={cx('relative inline-block h-4 w-8 rounded-full border align-middle', value ? 'border-transparent bg-brand' : 'border-stroke-accessible bg-surface', interactive && 'cursor-pointer')}
        onClick={(e) => (e.stopPropagation(), interactive && onToggle?.(!value))}
      >
        <i className={cx('absolute start-0.5 top-0.5 size-2.5 rounded-full transition-transform duration-200 ease-decel', value ? 'translate-x-4 bg-fg-on-brand rtl:-translate-x-4' : 'bg-fg-3')} />
      </span>
    )
  // 4. rỗng
  if (value == null || value === '' || (Array.isArray(value) && !value.length)) return <span className="text-fg-disabled">—</span>

  const text = () => {
    if (column.format) return column.format(value, row)
    const opts = column.editorOptions?.options
    if (opts && type === 'text') {
      const show = (v: any) => optionLabel(opts, v, column.editorOptions?.showPath) ?? String(v)
      return Array.isArray(value) ? value.map(show).join(', ') : show(value)
    }
    return formatValue(value, type, o, locale)
  }
  const style = o.map?.[String(value)] ?? {}

  // 5. kiểu có sẵn
  switch (type) {
    case 'number':
    case 'currency':
    case 'percent':
      return <span className={cx('tabular-nums', o.negativeRed && Number(value) < 0 && 'text-danger')}>{text()}</span>
    case 'badge':
      return <BongBadge appearance={style.appearance ?? 'tint'} shape="rounded" color={(style.color as any) ?? 'informative'} icon={style.icon}>{style.label ?? value}</BongBadge>
    case 'status':
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <i className="size-2 shrink-0 rounded-full" style={{ background: style.color ?? 'var(--bong-fg-4)' }} />
          {style.label ?? value}
        </span>
      )
    case 'tag':
      return <BongTag size="extra-small" icon={style.icon}>{style.label ?? value}</BongTag>
    case 'tags': {
      const max = o.max ?? 3
      const arr = value as string[]
      return (
        <span className="inline-flex items-center gap-1">
          {arr.slice(0, max).map((t) => <BongTag key={t} size="extra-small">{t}</BongTag>)}
          {arr.length > max && (
            <BongTooltip content={arr.slice(max).join(', ')}>
              <span className="cursor-default px-1 text-200 text-fg-3">+{arr.length - max}</span>
            </BongTooltip>
          )}
        </span>
      )
    }
    case 'user': {
      const name = value && typeof value === 'object' ? value.name : value
      return (
        <span className="inline-flex max-w-full items-center gap-2">
          <BongAvatar name={name} src={value && typeof value === 'object' ? value.src : undefined} size={o.avatarSize ?? 24} />
          {o.showName !== false && <span className="min-w-0 truncate">{name}</span>}
        </span>
      )
    }
    case 'link':
      return (
        <a
          className="bong-link min-w-0 truncate"
          href={o.href ? o.href(row) : '#'}
          target={o.target}
          onMouseDown={stop}
          onClick={(e) => {
            e.stopPropagation()
            if (!o.href) e.preventDefault()
            onAction?.('link')
          }}
        >
          {text()}
        </a>
      )
    case 'progress': {
      const max = o.max ?? 1
      const min = o.min ?? 0
      const pct = Math.max(0, Math.min(100, ((Number(value) - min) / (max - min)) * 100))
      return (
        <span className="inline-flex w-full items-center gap-2">
          <span className="h-1 min-w-10 flex-1 overflow-hidden rounded-sm bg-surface-4">
            <span className={cx('block h-full rounded-sm', pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-orange' : 'bg-brand')} style={{ width: `${pct}%` }} />
          </span>
          <span className="w-9 text-end text-200 tabular-nums text-fg-2">{Math.round(pct)}%</span>
        </span>
      )
    }
    case 'boolean':
      return (
        <span className={cx('inline-grid place-items-center', value ? 'text-success' : 'text-fg-disabled')}>
          <BongIcon name={value ? 'checkmark' : 'subtract'} size={16} strokeWidth={2} />
        </span>
      )
    case 'rating': {
      const max = o.max ?? 5
      return (
        <span className="inline-flex gap-px" aria-label={`${value}/${max}`}>
          {Array.from({ length: max }, (_, i) => (
            <svg key={i} viewBox="0 0 24 24" className={cx('size-3.5', i + 1 <= Number(value) ? 'fill-marigold' : 'fill-pressed')}>
              <path d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" />
            </svg>
          ))}
        </span>
      )
    }
    case 'icon':
      return <BongIcon name={String(value)} size={18} className="text-fg-2" />
    case 'heat':
      return <span className="inline-grid h-[22px] min-w-8 place-items-center rounded px-1.5 text-200 font-semibold tabular-nums" style={heatColor(Number(value), o.scale)}>{text()}</span>
    case 'trend': {
      const delta = o.deltaKey ? Number(row[o.deltaKey]) : Number(value)
      const good = o.invert ? delta < 0 : delta > 0
      return (
        <span className={cx('inline-flex items-center gap-0.5 font-semibold', good ? 'text-success' : delta === 0 ? 'text-fg-3' : 'text-danger')}>
          <BongIcon name={delta > 0 ? 'arrow-up' : delta < 0 ? 'arrow-down' : 'subtract'} size={14} strokeWidth={2} />
          <span className="tabular-nums">{formatValue(o.deltaKey ? value : Math.abs(delta), 'number', o, locale)}</span>
        </span>
      )
    }
    case 'sparkline': {
      const arr: number[] = Array.isArray(value) ? value : []
      if (arr.length < 2) return null
      const w = 72
      const h = 20
      const mn = Math.min(...arr)
      const mx = Math.max(...arr)
      const pts = arr.map((v, i) => [(i / (arr.length - 1)) * w, h - 2 - ((v - mn) / (mx - mn || 1)) * (h - 4)])
      const up = arr[arr.length - 1] >= arr[0]
      const c = up ? 'var(--bong-danger)' : 'var(--bong-success)'
      const last = pts[pts.length - 1]
      return (
        <svg className="block" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx={last[0]} cy={last[1]} r="2" fill={c} />
        </svg>
      )
    }
    case 'image':
      return (
        <BongTooltip placement="right" content={<img src={String(value)} alt="" className="block max-h-48 max-w-48 rounded" />}>
          <img src={String(value)} alt="" loading="lazy" className={cx('block bg-surface-3 object-cover', o.rounded ? 'rounded-full' : 'rounded')} style={{ width: o.width ?? 28, height: o.height ?? 28 }} />
        </BongTooltip>
      )
    case 'barcode': {
      const bc = code128(String(value))
      if (!bc) return <span>{String(value)}</span>
      const hh = o.height ?? 22
      return (
        <span className="inline-flex flex-col items-center leading-none">
          <svg viewBox={`0 0 ${bc.width} 30`} height={hh} width={(bc.width * hh) / 30} preserveAspectRatio="none" aria-label={tr('barcode', String(value))}>
            {bc.bars.map((b, i) => <rect key={i} x={b.x} y="0" width={b.w} height="30" fill="currentColor" />)}
          </svg>
          {o.showText !== false && <span className="mt-px font-mono text-[10px] tracking-wider text-fg-2">{value}</span>}
        </span>
      )
    }
    case 'html':
      return <span className="min-w-0 truncate [&_a]:text-brand-fg [&_a]:underline [&_mark]:rounded-sm [&_mark]:bg-highlight [&_mark]:text-fg" dangerouslySetInnerHTML={{ __html: sanitizeCellHtml(String(value)) }} />
    default:
      return <span className={cx('min-w-0', column.wrap ? 'whitespace-normal' : 'truncate')}>{text()}</span>
  }
})
