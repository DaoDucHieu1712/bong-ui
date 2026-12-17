import { useT, BongPortal } from '../provider/BongProvider'
import { Fragment, useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { norm } from '../core/filtering'
import { cx, useFloating } from '../hooks'
import { BongIcon } from './Icon'
import { BongSpinner } from './Spinner'
import { optionStyles, surfaceClass } from './styles'

export interface ListItem { key: string; label: string; description?: string; icon?: string; disabled?: boolean; group?: string }

/** Tô đậm phần khớp (so khớp không dấu) */
export function highlightMatch(text: string, q: string): ReactNode {
  const query = norm(q.trim())
  if (!query) return text
  const i = norm(text).indexOf(query)
  if (i < 0) return text
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent font-semibold text-inherit">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  )
}

export interface ListboxPopupProps {
  id: string
  anchor: RefObject<HTMLElement | null>
  open: boolean
  items: ListItem[]
  active: number
  onActive: (i: number) => void
  onPick: (item: ListItem, i: number) => void
  /** Từ khoá để tô đậm */
  query?: string
  selectedKey?: string | null
  loading?: boolean
  loadingText?: string
  emptyText?: ReactNode
  /** Dòng thêm ở cuối (vd. “Thêm …”) */
  footer?: ReactNode
  maxHeight?: number
  matchWidth?: boolean
  ref?: RefObject<HTMLDivElement | null>
}

/** Danh sách nổi dùng chung cho Combobox / TimePicker / TagInput — focus luôn ở ô nhập (aria-activedescendant) */
export function BongListboxPopup({ id, anchor, open, items, active, onActive, onPick, query = '', selectedKey, loading, loadingText, emptyText, footer, maxHeight = 280, matchWidth = true, ref }: ListboxPopupProps) {
  const tr = useT()
  const own = useRef<HTMLDivElement>(null)
  const list = ref ?? own
  const { style } = useFloating(anchor, list, open, { placement: 'bottom-start', matchWidth })
  useEffect(() => {
    if (open && active >= 0) list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, list])
  if (!open) return null
  let lastGroup: string | undefined
  return <BongPortal>{
    <div
      id={id}
      ref={list}
      data-bong-popup=""
      role="listbox"
      aria-busy={loading || undefined}
      style={{ ...style, maxHeight }}
      onMouseDown={(e) => e.preventDefault()}
      className={cx(surfaceClass, 'bong-scroll flex flex-col gap-px overflow-y-auto p-1')}
    >
      {items.map((o, i) => {
        const head = o.group && o.group !== lastGroup
        lastGroup = o.group
        return (
          <Fragment key={o.key}>
            {head && <div role="presentation" className={cx('px-2 pt-2 pb-1 text-200 font-semibold text-fg-3', i > 0 && 'mt-1 border-t border-stroke-2')}>{o.group}</div>}
            <div
              id={`${id}-opt-${i}`}
              role="option"
              data-index={i}
              aria-selected={o.key === selectedKey}
              aria-disabled={o.disabled || undefined}
              className={optionStyles({ active: i === active, disabled: !!o.disabled })}
              onClick={() => !o.disabled && onPick(o, i)}
              onMouseEnter={() => !o.disabled && onActive(i)}
            >
              <span className="grid size-4 shrink-0 place-items-center">{o.key === selectedKey && <BongIcon name="checkmark" size={16} strokeWidth={2} />}</span>
              {o.icon && <BongIcon name={o.icon} size={16} className="text-fg-3" />}
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{highlightMatch(o.label, query)}</span>
                {o.description && <span className="truncate text-200 text-fg-3">{o.description}</span>}
              </span>
            </div>
          </Fragment>
        )
      })}
      {loading && (
        <div role="status" className="flex items-center gap-2 p-2 text-fg-3">
          <BongSpinner size="tiny" /> {loadingText ?? tr('loading')}
        </div>
      )}
      {!loading && !items.length && !footer && <div className="p-2 text-fg-3 italic">{emptyText ?? tr('noResults')}</div>}
      {footer}
    </div>}</BongPortal>
}
