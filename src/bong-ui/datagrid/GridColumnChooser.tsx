import { BongPortal } from '../provider/BongProvider'
import { useState } from 'react'
import { BongButton } from '../components/Button'
import { BongCheckbox } from '../components/Checkbox'
import { BongIcon } from '../components/Icon'
import { BongInput } from '../components/Input'
import { BongSortable } from '../components/Sortable'
import { BongTooltip } from '../components/Tooltip'
import { surfaceClass } from '../components/styles'
import { norm } from '../core/filtering'
import type { GridMessages } from '../core/i18n'
import { cx } from '../hooks'
import { usePlacedPanel } from './popover'

export interface ChooserCol {
  key: string
  title: string
  visible: boolean
  pinned?: 'left' | 'right'
  hideable: boolean
  children?: { key: string; title: string; visible: boolean; hideable: boolean }[]
}
export interface GridColumnChooserProps {
  x: number
  y: number
  columns: ChooserCol[]
  t: GridMessages
  onToggle: (key: string, visible: boolean) => void
  onReorder: (keys: string[]) => void
  onPin: (key: string, side: 'left' | 'right' | null) => void
  onShowAll: () => void
  onReset: () => void
  onClose: () => void
}

/** Chọn cột: ẩn/hiện, kéo thả đổi thứ tự (Alt + ↑↓), ghim trái / phải */
export function GridColumnChooser({ x, y, columns, t, onToggle, onReorder, onPin, onShowAll, onReset, onClose }: GridColumnChooserProps) {
  const { el, style } = usePlacedPanel(x, y, onClose)
  const [q, setQ] = useState('')
  const filtering = !!q.trim()
  const hit = (s: string) => norm(s).includes(norm(q))
  const match = (c: ChooserCol) => !filtering || hit(c.title) || c.children?.some((x) => hit(x.title))
  const pinBtn = (item: ChooserCol, side: 'left' | 'right') => (
    <BongTooltip content={item.pinned === side ? t.unpin : side === 'left' ? t.pinLeft : t.pinRight}>
      <button
        type="button"
        aria-label={side === 'left' ? t.pinLeft : t.pinRight}
        aria-pressed={item.pinned === side}
        onClick={() => onPin(item.key, item.pinned === side ? null : side)}
        className={cx('grid size-6 cursor-pointer place-items-center rounded border-0 bg-transparent', item.pinned === side ? 'text-brand-fg' : 'text-fg-4 opacity-0 group-hover/col:opacity-100 hover:bg-pressed focus-visible:opacity-100')}
      >
        <BongIcon name="pin" size={14} className={side === 'right' ? '-scale-x-100' : ''} />
      </button>
    </BongTooltip>
  )
  return <BongPortal>{
    <div ref={el} role="dialog" aria-label={t.chooseColumns} style={style} className={cx(surfaceClass, 'fixed z-[1150] flex w-80 flex-col gap-2 p-3')} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onClose())}>
      <div className="text-300 font-semibold">{t.chooseColumns}</div>
      <BongInput value={q} onChange={setQ} size="small" icon="search" placeholder={t.search} clearable />
      <div className="scrollbar-thin -mx-1 max-h-80 overflow-y-auto px-1">
        <BongSortable
          items={columns}
          itemKey="key"
          handle
          showHandle
          gap={1}
          disabled={filtering}
          onChange={(v) => onReorder(v.map((c) => c.key))}
          renderItem={(item) =>
            match(item) ? (
              <div className="group/col flex flex-col rounded pe-1 hover:bg-hover">
                <div className="flex h-8 items-center gap-1">
                  <BongCheckbox className="min-w-0 flex-1 py-0 [&>span:last-child]:truncate" checked={item.visible} disabled={!item.hideable} label={item.title} onChange={(v) => onToggle(item.key, !!v)} />
                  {pinBtn(item, 'left')}
                  {pinBtn(item, 'right')}
                </div>
                {item.children && (
                  <div className="flex flex-col ps-6 pb-1">
                    {item.children
                      .filter((ch) => !filtering || hit(ch.title) || hit(item.title))
                      .map((ch) => <BongCheckbox key={ch.key} className="py-0.5" checked={ch.visible} disabled={!ch.hideable} label={ch.title} onChange={(v) => onToggle(ch.key, !!v)} />)}
                  </div>
                )}
              </div>
            ) : null
          }
        />
      </div>
      <div className="flex justify-between gap-2 border-t border-stroke-2 pt-2">
        <BongButton size="small" appearance="subtle" icon="refresh" onClick={onReset}>{t.resetColumns}</BongButton>
        <BongButton size="small" appearance="subtle" icon="eye" onClick={onShowAll}>{t.showAll}</BongButton>
      </div>
    </div>}</BongPortal>
}
