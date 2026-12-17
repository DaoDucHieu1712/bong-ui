import { BongPortal, useT } from '../provider/BongProvider'
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react'
import { cx, useClickOutside, useEscape, useField, useFloating, useFocusTrap } from '../hooks'
import {
  buildMonthGrid, defaultPresets, formatDate, fromMonthIndex, isSameDay, startOfDay, toMonthIndex,
  type CalendarCell, type DateRange, type RangePreset,
} from '../core/dateRange'
import { BongIcon } from './Icon'
import { BongButton } from './Button'

export type { DateRange, RangePreset }

type Side = 'left' | 'right'
type PaneView = 'day' | 'month' | 'year'
/** Màn chọn năm: hiện 3 năm gần nhất tính đến năm đang xem */
const YEARS = 3
const CUSTOM = '__custom__'

export interface DateRangePickerHandle { open(): void; close(): void; apply(): void; cancel(): void }
export interface DateRangePickerProps {
  value?: DateRange
  onChange?: (value: DateRange, presetKey: string | null) => void
  presets?: RangePreset[]
  showPresets?: boolean
  /** range: 2 lịch; single: 1 lịch, chọn xong tự áp dụng */
  mode?: 'range' | 'single'
  /** Chỉ render panel (không ô input + popover) */
  inline?: boolean
  placeholder?: string
  disabled?: boolean
  minDate?: Date | null
  maxDate?: Date | null
  applyText?: string
  cancelText?: string
  emptyText?: string
  customLabel?: string
  /** Căn popover theo cạnh trái / phải ô input */
  align?: 'left' | 'right'
  format?: (d: Date) => string
  /** Trigger tuỳ biến */
  renderTrigger?: (api: { open: boolean; text: string; toggle: () => void }) => ReactNode
  /** Footer tuỳ biến (thay dòng tóm tắt) */
  renderFooter?: (draft: { start: Date | null; end: Date | null }) => ReactNode
  onOpen?: () => void
  onClose?: () => void
  onCancel?: () => void
  className?: string
  /** Viền lỗi (tự nhận khi nằm trong BongField có error) */
  invalid?: boolean
  triggerClassName?: string
  ref?: Ref<DateRangePickerHandle>
}

const navBtn = 'grid size-7 cursor-pointer place-items-center rounded border-0 bg-transparent p-0 text-fg-3 hover:bg-hover hover:text-fg active:bg-pressed focus-visible:ring-fluent'

export function BongDateRangePicker({
  value = [null, null], onChange, presets = defaultPresets, showPresets = true, mode = 'range', inline = false,
  placeholder: placeholderProp, disabled, minDate = null, maxDate = null, applyText: applyProp, cancelText: cancelProp,
  emptyText: emptyProp, customLabel: customProp, align = 'left', format = formatDate,
  renderTrigger, renderFooter, onOpen, onClose, onCancel, className, triggerClassName, ref, invalid,
}: DateRangePickerProps) {
  const tr = useT()
  const placeholder = placeholderProp ?? tr('dateRangePlaceholder')
  const applyText = applyProp ?? tr('apply')
  const cancelText = cancelProp ?? tr('cancel')
  const emptyText = emptyProp ?? tr('dateEmpty')
  const customLabel = customProp ?? tr('custom')
  const today = useMemo(() => startOfDay(new Date()), [])
  const [isOpen, setOpen] = useState(false)
  const [start, setStart] = useState<Date | null>(null)
  const [end, setEnd] = useState<Date | null>(null)
  const [hover, setHover] = useState<Date | null>(null)
  const [leftIdx, setLeftIdx] = useState(toMonthIndex(today))
  const [rightIdx, setRightIdx] = useState(toMonthIndex(today) + 1)
  const [forceCustom, setForceCustom] = useState(false)
  const [panes, setPanes] = useState<Record<Side, { view: PaneView; year: number }>>({ left: { view: 'day', year: today.getFullYear() }, right: { view: 'day', year: today.getFullYear() } })
  const root = useRef<HTMLDivElement>(null)
  /** Popover gắn vào portal → không bị cắt bởi khung cha có overflow: hidden (Card, Dialog, ô bảng) */
  const pop = useRef<HTMLDivElement>(null)

  const setLeft = (i: number) => {
    setLeftIdx(i)
    setRightIdx((r) => (r <= i ? i + 1 : r))
  }
  const setRight = (i: number) => {
    setRightIdx(i)
    setLeftIdx((l) => (l >= i ? i - 1 : l))
  }
  const navigateTo = (s: Date, e: Date | null) => {
    const l = toMonthIndex(s)
    setLeftIdx(l)
    setRightIdx(Math.max(e ? toMonthIndex(e) : l + 1, l + 1))
  }
  const resetPanes = () => setPanes((p) => ({ left: { ...p.left, view: 'day' }, right: { ...p.right, view: 'day' } }))
  const syncFromModel = () => {
    const [s, e] = value ?? [null, null]
    setStart(s ? startOfDay(s) : null)
    setEnd(e ? startOfDay(e) : null)
    setHover(null)
    setForceCustom(false)
    resetPanes()
    navigateTo(s ? startOfDay(s) : today, e ? startOfDay(e) : null)
  }
  useEffect(() => {
    if (inline) syncFromModel()
  }, [inline, value?.[0]?.getTime(), value?.[1]?.getTime()])

  const paneIdx = (side: Side) => (side === 'left' ? leftIdx : rightIdx)
  const setPane = (side: Side, patch: Partial<{ view: PaneView; year: number }>) => setPanes((p) => ({ ...p, [side]: { ...p[side], ...patch } }))
  const openView = (side: Side, v: 'month' | 'year') => {
    const p = panes[side]
    setPane(side, { year: p.view === 'day' ? fromMonthIndex(paneIdx(side)).year : p.year, view: p.view === v ? 'day' : v })
  }
  const nav = (side: Side, dir: -1 | 1, big: boolean) => {
    const p = panes[side]
    if (p.view === 'day') {
      const i = paneIdx(side) + dir * (big ? 12 : 1)
      side === 'left' ? setLeft(i) : setRight(i)
    } else setPane(side, { year: p.year + dir * (p.view === 'month' ? (big ? 10 : 1) : big ? YEARS * 3 : YEARS) })
  }
  const isDisabled = (d: Date) => (!!minDate && d < startOfDay(minDate)) || (!!maxDate && d > startOfDay(maxDate))
  const monthDisabled = (y: number, m: number) => (!!minDate && new Date(y, m + 1, 0) < startOfDay(minDate)) || (!!maxDate && new Date(y, m, 1) > startOfDay(maxDate))
  const yearDisabled = (y: number) => (!!minDate && y < minDate.getFullYear()) || (!!maxDate && y > maxDate.getFullYear())

  // khoảng đang hiển thị (gồm preview khi hover chọn ngày kết thúc)
  let vs = start
  let ve = end
  if (vs && !ve && hover) ve = hover
  if (vs && ve && ve < vs) [vs, ve] = [ve, vs]

  const activePreset = (() => {
    if (forceCustom) return CUSTOM
    if (!start || !end) return start ? CUSTOM : null
    const hit = presets.find((p) => {
      const [ps, pe] = p.range(today)
      return isSameDay(ps, start) && isSameDay(pe, end)
    })
    return hit ? hit.key : CUSTOM
  })()

  const open = () => {
    if (disabled || isOpen) return
    syncFromModel()
    setOpen(true)
    onOpen?.()
  }
  const close = () => {
    if (!isOpen) return
    setOpen(false)
    onClose?.()
  }
  const apply = (s = start, e = end) => {
    if (!s) return
    const v: DateRange = [s, e ?? s]
    onChange?.(v, activePreset === CUSTOM ? null : activePreset)
    if (!inline) close()
  }
  const cancel = () => {
    onCancel?.()
    inline ? syncFromModel() : close()
  }
  useImperativeHandle(ref, () => ({ open, close, apply: () => apply(), cancel }))
  useClickOutside([root, pop], close, isOpen)
  // mở → focus vào panel (preset đang chọn), giữ focus bên trong, đóng → trả focus về nút
  useFocusTrap(pop, isOpen && !inline)
  const { style: popStyle } = useFloating(root, pop, isOpen && !inline, { placement: align === 'right' ? 'bottom-end' : 'bottom-start' })
  useEscape(isOpen, close)

  const onDay = (c: CalendarCell) => {
    if (!c.inMonth || isDisabled(c.date)) return
    const d = c.date
    setForceCustom(true)
    setHover(null)
    if (mode === 'single') {
      setStart(d)
      setEnd(d)
      apply(d, d)
      return
    }
    if (!start || end) {
      setStart(d)
      setEnd(null)
    } else if (d < start) {
      setEnd(start)
      setStart(d)
    } else setEnd(d)
  }

  const display = (() => {
    const [s, e] = value ?? [null, null]
    if (!s) return ''
    return e && !isSameDay(s, e) ? `${format(s)} - ${format(e)}` : format(s)
  })()
  const summary = !start ? emptyText : !end ? `${format(start)} – …` : isSameDay(start, end) ? format(start) : `${format(start)} – ${format(end)}`
  const toggle = () => (isOpen ? close() : open())

  const sides: Side[] = mode === 'single' ? ['left'] : ['left', 'right']

  function dayClass(c: CalendarCell, i: number) {
    if (!c.inMonth) return { cell: 'text-fg-disabled cursor-default', num: '' }
    const d = c.date
    const isS = isSameDay(d, vs)
    const isE = isSameDay(d, ve)
    const inR = !!vs && !!ve && d > vs && d < ve
    const span = !!vs && !!ve && !isSameDay(vs, ve)
    const col = i % 7
    const rowStart = col === 0 || d.getDate() === 1
    const rowEnd = col === 6 || isSameDay(d, new Date(d.getFullYear(), d.getMonth() + 1, 0))
    const dis = isDisabled(d)
    // ngày đang hover (chưa chốt) — viền nét đứt, không tô đặc
    const isHover = !!hover && !!start && !end && isSameDay(d, hover) && !isSameDay(d, start)
    const isToday = isSameDay(d, today) && !isS && !isE
    return {
      cell: cx(
        'group/day',
        dis ? 'cursor-not-allowed text-fg-disabled line-through' : 'cursor-pointer',
        inR && cx('bg-brand-subtle', rowStart && 'rounded-s', rowEnd && 'rounded-e'),
        isS && span && !rowEnd && 'bg-linear-to-r from-transparent from-50% to-brand-subtle to-50%',
        isE && span && !rowStart && 'bg-linear-to-l from-transparent from-50% to-brand-subtle to-50%',
      ),
      num: cx(
        isHover
          ? 'bg-surface text-brand-fg font-semibold outline-1 outline-dashed -outline-offset-1 outline-brand'
          : isS || isE
          ? 'bg-brand text-fg-on-brand font-semibold group-hover/day:bg-brand-hover'
          : !dis && (inR ? 'group-hover/day:bg-brand-subtle-2' : 'group-hover/day:bg-hover'),
        isToday && !isHover && "text-brand-fg font-semibold before:content-[''] before:absolute before:inset-x-1 before:inset-y-0.5 before:rounded-full before:border-[1.5px] before:border-brand",
      ),
    }
  }

  const panel = (
    <div
      role="dialog"
      aria-label={placeholder}
      data-bong-popup={inline ? undefined : ''}
      className={cx(
        'flex overflow-hidden rounded-lg bg-surface',
        inline ? 'shadow-2' : 'z-[var(--bong-z-popover)] shadow-16 animate-pop-in font-sans text-300 text-fg antialiased',
      )}
      ref={inline ? undefined : pop}
      style={inline ? undefined : popStyle}
    >
      {showPresets && mode === 'range' && (
        <aside className="flex min-w-39 flex-col gap-0.5 border-e border-stroke-2 bg-surface-2 px-2 py-3 whitespace-nowrap">
          {[...presets.map((p) => ({ key: p.key, label: p.labelKey ? tr(p.labelKey as any) : p.label, on: () => {
            const [s, e] = p.range(today)
            setForceCustom(false)
            setStart(startOfDay(s))
            setEnd(startOfDay(e))
            setHover(null)
            resetPanes()
            navigateTo(startOfDay(s), startOfDay(e))
          } })), { key: CUSTOM, label: customLabel, on: () => { setForceCustom(true); setStart(null); setEnd(null); setHover(null); resetPanes() } }].map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={activePreset === p.key}
              data-autofocus={activePreset === p.key || undefined}
              onClick={p.on}
              className={cx(
                'relative h-8 cursor-pointer rounded border-0 px-3 text-start text-300 text-fg focus-visible:ring-fluent',
                activePreset === p.key
                  ? "bg-surface font-semibold shadow-[0_0_2px_rgba(0,0,0,.12),0_1px_2px_rgba(0,0,0,.1)] before:content-[''] before:absolute before:start-0 before:inset-y-2 before:w-[3px] before:rounded-sm before:bg-brand"
                  : 'bg-transparent hover:bg-hover active:bg-pressed',
              )}
            >
              {p.label}
            </button>
          ))}
        </aside>
      )}
      <div className="flex flex-col">
        <div className="flex px-2 pt-3 pb-1" onMouseLeave={() => setHover(null)}>
          {sides.map((side, si) => {
            const idx = paneIdx(side)
            const { year, month } = fromMonthIndex(idx)
            const pane = panes[side]
            const pageStart = pane.year - (YEARS - 1)
            const cells = buildMonthGrid(year, month, 1)
            const pick = 'h-10 self-center cursor-pointer rounded border border-transparent p-0 text-300 whitespace-nowrap focus-visible:ring-fluent disabled:cursor-not-allowed disabled:text-fg-disabled'
            return (
              <section key={side} className={cx('px-3', si > 0 && 'border-s border-stroke-2')}>
                <header className="mb-1 grid h-8 grid-cols-[64px_1fr_64px] items-center">
                  <div className="flex gap-0.5">
                    {(side === 'left' || pane.view !== 'day') && (
                      <>
                        <button type="button" className={navBtn} title={tr('navPrevFast')} aria-label={tr('navPrevFast')} onClick={() => nav('left', -1, true)}><BongIcon name="chevron-double-left" size={16} /></button>
                        <button type="button" className={navBtn} title={tr('navPrev')} aria-label={tr('navPrev')} onClick={() => nav('left', -1, false)}><BongIcon name="chevron-left" size={16} /></button>
                      </>
                    )}
                  </div>
                  <div className="flex justify-center">
                    {pane.view === 'year' ? (
                      <span className="px-1.5 font-semibold">{pageStart} – {pane.year}</span>
                    ) : (
                      <>
                        <button type="button" onClick={() => openView(side, 'month')} className={cx('h-7 cursor-pointer rounded border-0 px-1.5 text-300 font-semibold focus-visible:ring-fluent', pane.view === 'month' ? 'bg-brand-subtle text-brand-fg' : 'bg-transparent text-fg hover:bg-hover')}>
                          {tr('monthShort', month + 1)}
                        </button>
                        <button type="button" onClick={() => openView(side, 'year')} className="h-7 cursor-pointer rounded border-0 bg-transparent px-1.5 text-300 font-semibold text-fg hover:bg-hover focus-visible:ring-fluent">
                          {pane.view === 'month' ? pane.year : year}
                        </button>
                      </>
                    )}
                  </div>
                  <div className="flex justify-end gap-0.5">
                    {(side === 'right' || mode === 'single' || pane.view !== 'day') && (
                      <>
                        <button type="button" className={navBtn} title={tr('navNext')} aria-label={tr('navNext')} onClick={() => nav(side, 1, false)}><BongIcon name="chevron-right" size={16} /></button>
                        <button type="button" className={navBtn} title={tr('navNextFast')} aria-label={tr('navNextFast')} onClick={() => nav(side, 1, true)}><BongIcon name="chevron-double-right" size={16} /></button>
                      </>
                    )}
                  </div>
                </header>
                {pane.view !== 'day' ? (
                  <div className={cx('box-border grid h-[236px] w-[252px] gap-1.5 py-2', pane.view === 'month' ? 'grid-cols-4 grid-rows-3' : 'grid-cols-1 grid-rows-3')}>
                    {pane.view === 'month'
                      ? Array.from({ length: 12 }, (_, m) => {
                          const sel = pane.year === year && m === month
                          return (
                            <button key={m} type="button" disabled={monthDisabled(pane.year, m)} onClick={() => { setLeftOrRight(side, pane.year * 12 + m); setPane(side, { view: 'day' }) }}
                              className={cx(pick, sel ? 'bg-brand font-semibold text-fg-on-brand hover:bg-brand-hover' : cx('bg-transparent enabled:hover:bg-hover enabled:active:bg-pressed', pane.year === today.getFullYear() && m === today.getMonth() ? 'font-semibold text-brand-fg' : 'text-fg'))}>
                              {tr('monthShort', m + 1)}
                            </button>
                          )
                        })
                      : Array.from({ length: YEARS }, (_, k) => pane.year - k).map((y) => {
                          const ago = today.getFullYear() - y
                          const hint = ago === 0 ? tr('yearThis') : ago === 1 ? tr('yearPrev') : ago > 1 ? tr('yearsAgo', ago) : ago === -1 ? tr('yearNext') : tr('yearsLater', -ago)
                          return (
                            <button key={y} type="button" disabled={yearDisabled(y)} onClick={() => setPane(side, { year: y, view: 'month' })} aria-pressed={y === year}
                              className={cx(pick, 'flex h-full w-full items-center justify-between px-4 text-400', y === year ? 'bg-brand font-semibold text-fg-on-brand hover:bg-brand-hover' : cx('bg-transparent enabled:hover:bg-hover enabled:active:bg-pressed', ago === 0 ? 'font-semibold text-brand-fg' : 'text-fg'))}>
                              <span>{y}</span>
                              <span className={cx('text-200 font-normal', y === year ? 'text-fg-on-brand/80' : 'text-fg-3')}>{hint}</span>
                            </button>
                          )
                        })}
                  </div>
                ) : (
                  <div className="grid grid-cols-[repeat(7,36px)] gap-y-0.5">
                    {tr('weekdays').split(',').map((w) => <div key={w} className="grid h-8 place-items-center text-200 text-fg-3">{w}</div>)}
                    {cells.map((c, i) => {
                      const k = dayClass(c, i)
                      return (
                        <div key={c.key} aria-disabled={!c.inMonth || isDisabled(c.date) || undefined} className={cx('relative grid h-8 place-items-center select-none', k.cell)} onClick={() => onDay(c)} onMouseEnter={() => start && !end && c.inMonth && !isDisabled(c.date) && setHover(c.date)}>
                          <span className={cx('relative z-[1] grid size-full place-items-center rounded text-[13px] tabular-nums', k.num)}>{c.date.getDate()}</span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          })}
        </div>
        {mode === 'range' && (
          <footer className="flex items-center justify-between gap-4 px-5 pt-3 pb-4">
            {renderFooter ? renderFooter({ start, end }) : <span className={cx('text-[13px] tabular-nums', start ? 'text-fg-3' : 'text-fg-disabled')}>{summary}</span>}
            <div className="ms-auto flex gap-2">
              <BongButton onClick={cancel}>{cancelText}</BongButton>
              <BongButton appearance="primary" disabled={!start} onClick={() => apply()}>{applyText}</BongButton>
            </div>
          </footer>
        )}
      </div>
    </div>
  )

  function setLeftOrRight(side: Side, i: number) {
    side === 'left' ? setLeft(i) : setRight(i)
  }

  const field = useField()
  const isInvalid = !!invalid || !!field?.invalid
  return (
    <div ref={root} className={cx('relative inline-block font-sans text-300 text-fg antialiased', className)}>
      {!inline &&
        (renderTrigger ? (
          renderTrigger({ open: isOpen, text: display, toggle })
        ) : (
          <button
            type="button"
            id={field?.id}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            aria-invalid={isInvalid || undefined}
            aria-describedby={field?.describedBy}
            onClick={toggle}
            className={cx(
              'relative inline-flex h-ctl-md min-w-60 cursor-pointer items-center gap-2 rounded border bg-surface ps-3 pe-2.5 text-start text-300 text-inherit transition-colors duration-100',
              isInvalid ? 'border-danger after:bg-danger' : 'border-stroke border-b-fg-3 enabled:hover:border-stroke-hover enabled:hover:border-b-fg after:bg-brand',
              "after:content-[''] after:absolute after:-inset-x-px after:-bottom-px after:h-0.5 after:rounded-b after:scale-x-0 after:transition-transform after:duration-200 after:ease-decel",
              'focus-visible:outline-none focus-visible:after:scale-x-100',
              isOpen && 'after:scale-x-100',
              'disabled:cursor-not-allowed disabled:border-stroke-2 disabled:bg-surface-2 disabled:text-fg-disabled',
              triggerClassName,
            )}
          >
            <span className={cx('flex-1 whitespace-nowrap', !display && 'text-fg-4')}>{display || placeholder}</span>
            <BongIcon name="calendar" size={18} className="text-fg-3" />
          </button>
        ))}
      {inline ? panel : isOpen && <BongPortal>{panel}</BongPortal>}
    </div>
  )
}

export interface DatePickerProps {
  value?: Date | null
  onChange?: (value: Date | null) => void
  placeholder?: string
  disabled?: boolean
  minDate?: Date | null
  maxDate?: Date | null
  inline?: boolean
  align?: 'left' | 'right'
  format?: (d: Date) => string
  className?: string
}

/** Chọn 1 ngày — dùng chung lõi lịch với BongDateRangePicker */
export function BongDatePicker({ value = null, onChange, placeholder, ...rest }: DatePickerProps) {
  const tr = useT()
  return <BongDateRangePicker mode="single" value={[value, value]} placeholder={placeholder ?? tr('datePlaceholder')} triggerClassName="min-w-40" onChange={(v) => onChange?.(v[0])} {...rest} />
}
