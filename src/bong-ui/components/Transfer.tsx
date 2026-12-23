import { useId, useMemo, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { fold } from '../collab/text'
import { useT } from '../provider/BongProvider'
import { BongButton } from './Button'
import { BongCheckbox } from './Checkbox'
import { BongSearchBox } from './SearchBox'

export interface TransferItem {
  key: string
  label: string
  description?: string
  disabled?: boolean
}

export interface TransferProps {
  items: TransferItem[]
  /** Khoá các mục ở danh sách bên phải */
  value: string[]
  onChange: (value: string[]) => void
  titles?: [ReactNode, ReactNode]
  /** Ô tìm trong mỗi danh sách (không dấu). Mặc định true */
  searchable?: boolean
  /** Hiện nút chuyển tất cả. Mặc định true */
  showMoveAll?: boolean
  /** Chiều cao danh sách. Mặc định 280 */
  height?: number
  renderItem?: (item: TransferItem) => ReactNode
  /** Nội dung khi danh sách trống */
  emptyText?: ReactNode
  disabled?: boolean
  className?: string
}

/**
 * Hai danh sách, chuyển mục qua lại: phân quyền, chọn cột hiển thị, chọn thành viên.
 * Nhấp đúp một mục để chuyển ngay; danh sách bên phải giữ thứ tự gốc.
 */
export function BongTransfer({ items, value, onChange, titles, searchable = true, showMoveAll = true, height = 280, renderItem, emptyText, disabled, className }: TransferProps) {
  const t = useT()
  const uid = useId()
  const right = useMemo(() => new Set(value), [value])
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [q, setQ] = useState<[string, string]>(['', ''])

  const lists = [items.filter((i) => !right.has(i.key)), items.filter((i) => right.has(i.key))] as const
  const move = (keys: string[], toRight: boolean) => {
    if (!keys.length) return
    const set = new Set(value)
    keys.forEach((k) => (toRight ? set.add(k) : set.delete(k)))
    onChange(items.filter((i) => set.has(i.key)).map((i) => i.key))
    setChecked((c) => new Set([...c].filter((k) => !keys.includes(k))))
  }
  const visible = (side: 0 | 1) => lists[side].filter((i) => !q[side] || fold(i.label + ' ' + (i.description ?? '')).includes(fold(q[side])))
  const checkedIn = (side: 0 | 1) => lists[side].filter((i) => checked.has(i.key) && !i.disabled).map((i) => i.key)

  const panel = (side: 0 | 1) => {
    const vis = visible(side)
    const selectable = vis.filter((i) => !i.disabled)
    const nSel = selectable.filter((i) => checked.has(i.key)).length
    const all = selectable.length > 0 && nSel === selectable.length
    const title = titles?.[side] ?? (side ? t('transferTarget') : t('transferSource'))
    const titleId = `${uid}-${side}`
    return (
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-stroke-2 bg-surface">
        <div className="flex items-center gap-2 border-b border-stroke-2 bg-surface-2 px-3 py-2">
          <BongCheckbox
            aria-label={`${t('selectAll')} — ${typeof title === 'string' ? title : ''}`}
            checked={all}
            indeterminate={nSel > 0 && !all}
            disabled={disabled || !selectable.length}
            onChange={() => setChecked((c) => {
              const n = new Set(c)
              selectable.forEach((i) => (all ? n.delete(i.key) : n.add(i.key)))
              return n
            })}
          />
          <span id={titleId} className="flex-1 truncate text-300 font-semibold">{title}</span>
          <span className="text-200 text-fg-3 tabular-nums">{nSel ? t('itemsSelected', nSel, lists[side].length) : t('itemsCount', lists[side].length)}</span>
        </div>
        {searchable && (
          <div className="border-b border-stroke-3 p-2">
            <BongSearchBox size="small" value={q[side]} onChange={(v) => setQ((o) => (side ? [o[0], v] : [v, o[1]]))} aria-label={`${t('search')} — ${typeof title === 'string' ? title : ''}`} debounce={0} disabled={disabled} />
          </div>
        )}
        <ul aria-labelledby={titleId} className="bong-scroll m-0 list-none overflow-y-auto p-1" style={{ height }}>
          {vis.length === 0 && <li className="grid h-full place-items-center text-300 text-fg-3">{emptyText ?? t('noData')}</li>}
          {vis.map((it) => (
            <li
              key={it.key}
              onDoubleClick={() => !it.disabled && !disabled && move([it.key], !side)}
              className={cn('flex items-start gap-2 rounded px-2 py-1.5 text-300', it.disabled ? 'text-fg-disabled' : 'hover:bg-hover')}
            >
              <BongCheckbox
                checked={checked.has(it.key)}
                disabled={disabled || it.disabled}
                onChange={(_, on) => setChecked((c) => { const n = new Set(c); on ? n.add(it.key) : n.delete(it.key); return n })}
                label={renderItem ? renderItem(it) : (
                  <span className="flex flex-col">
                    <span>{it.label}</span>
                    {it.description && <span className="text-200 text-fg-3">{it.description}</span>}
                  </span>
                )}
              />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className={cn('flex items-stretch gap-3', className)}>
      {panel(0)}
      <div className="flex shrink-0 flex-col justify-center gap-2">
        {showMoveAll && <BongButton size="small" icon="chevron-double-right" aria-label={t('moveAllRight')} title={t('moveAllRight')} disabled={disabled || !lists[0].some((i) => !i.disabled)} onClick={() => move(lists[0].filter((i) => !i.disabled).map((i) => i.key), true)} />}
        <BongButton size="small" appearance="primary" icon="chevron-right" aria-label={t('moveRight')} title={t('moveRight')} disabled={disabled || !checkedIn(0).length} onClick={() => move(checkedIn(0), true)} />
        <BongButton size="small" appearance="primary" icon="chevron-left" aria-label={t('moveLeft')} title={t('moveLeft')} disabled={disabled || !checkedIn(1).length} onClick={() => move(checkedIn(1), false)} />
        {showMoveAll && <BongButton size="small" icon="chevron-double-left" aria-label={t('moveAllLeft')} title={t('moveAllLeft')} disabled={disabled || !lists[1].some((i) => !i.disabled)} onClick={() => move(lists[1].filter((i) => !i.disabled).map((i) => i.key), false)} />}
      </div>
      {panel(1)}
    </div>
  )
}
