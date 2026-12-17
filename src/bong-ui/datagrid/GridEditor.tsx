import { useEffect, useImperativeHandle, useRef, useState, type ComponentType, type Ref } from 'react'
import { BongDatePicker, type DateRangePickerHandle } from '../components/DateRangePicker'
import { BongInput } from '../components/Input'
import { BongSelect, type SelectHandle } from '../components/Select'
import { BongSpinButton } from '../components/SpinButton'
import { controlStyles } from '../components/styles'
import { toDate } from './cells'
import type { GridColumn, GridEditorProps, Row } from './types'

export type MoveDir = 'down' | 'right' | 'left' | 'up' | 'none'
export interface GridEditorHandle { commit(): void; value(): any; focus(): void }
export interface GridEditorComponentProps {
  column: GridColumn<any>
  row: Row
  value: any
  /** Ký tự gõ để bắt đầu sửa (thay giá trị cũ) */
  seed?: string
  error?: string
  mode?: 'cell' | 'row'
  autoFocus?: boolean
  onCommit: (v: any, move?: MoveDir) => void
  onCancel: () => void
  /** mode="row": cập nhật nháp mỗi lần đổi */
  onDraft?: (v: any) => void
  ref?: Ref<GridEditorHandle>
}

/** Suy ra kiểu editor: cố định | hàm theo dòng (Dynamic editor) | component */
export function editorKind(column: GridColumn<any>, row: Row): string {
  let ed: any = column.editor
  // hàm theo dòng (trả về chuỗi) khác component (React component nhận props)
  if (typeof ed === 'function' && ed.length === 1 && !ed.prototype?.isReactComponent && !(ed as any).$$typeof) {
    const r = ed(row)
    if (typeof r === 'string') ed = r
  }
  if (ed && typeof ed !== 'string') return 'custom'
  if (ed) return ed
  const c = column.cell
  if (c === 'number' || c === 'heat' || c === 'rating' || c === 'progress' || c === 'trend') return 'number'
  if (c === 'currency') return 'currency'
  if (c === 'percent') return 'percent'
  if (c === 'date' || c === 'datetime') return 'date'
  if (c === 'time') return 'time'
  if ((c === 'badge' || c === 'status' || c === 'tag') && column.cellOptions?.map) return 'select'
  if (column.editorOptions?.options) return 'select'
  return 'text'
}
const toTime = (v: any) => {
  if (!v) return ''
  if (typeof v === 'string') return v.slice(0, 5)
  const d = toDate(v)
  return d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : ''
}
const popupOpen = () => !!document.querySelector('[data-bong-popup]')

/**
 * Ô đang sửa. Enter: lưu + xuống · Tab: lưu + sang phải · Esc: huỷ.
 * mode="row": dùng trong sửa theo dòng — chỉ cập nhật nháp, Enter = lưu cả dòng.
 */
export function GridEditor({ column, row, value, seed, error, mode = 'cell', autoFocus = true, onCommit, onCancel, onDraft, ref }: GridEditorComponentProps) {
  const kind = editorKind(column, row)
  const eo = column.editorOptions ?? {}
  const ratio = kind === 'percent' && column.cellOptions?.ratio !== false
  const initial = () => {
    if (seed !== undefined) {
      if (['number', 'currency', 'percent'].includes(kind)) {
        const n = Number(seed)
        return Number.isNaN(n) ? null : n
      }
      return seed
    }
    if (kind === 'date') return toDate(value)
    if (kind === 'time') return toTime(value)
    if (ratio && typeof value === 'number') return +(value * 100).toFixed(4)
    return value
  }
  // ref = giá trị đồng bộ (đọc ngay trong cùng sự kiện phím), state = để vẽ lại
  const draftRef = useRef<any>(undefined)
  const [draft, setDraftState] = useState<any>(() => (draftRef.current = initial()))
  const out = (d = draftRef.current) => (ratio && typeof d === 'number' ? d / 100 : d === '' && kind !== 'text' ? null : d)
  const setDraft = (v: any) => {
    draftRef.current = v
    setDraftState(v)
    if (mode === 'row') onDraft?.(out(v))
  }
  const commitNow = (v: any) => {
    setDraft(v)
    if (mode === 'cell') onCommit(out(v), 'none')
  }
  const root = useRef<HTMLDivElement>(null)
  const sel = useRef<SelectHandle>(null)
  const date = useRef<DateRangePickerHandle>(null)
  const focus = () => {
    const input = root.current?.querySelector<HTMLInputElement>('input') ?? root.current?.querySelector<HTMLElement>('[tabindex="0"]')
    input?.focus()
    if (input instanceof HTMLInputElement && input.type !== 'time') {
      if (seed === undefined) input.select()
      else input.setSelectionRange(input.value.length, input.value.length)
    }
  }
  useImperativeHandle(ref, () => ({ commit: () => onCommit(out(), 'none'), value: () => out(), focus }))
  useEffect(() => {
    if (!autoFocus) return
    focus()
    if (mode === 'cell' && kind === 'date') date.current?.open()
  }, [])

  const s = controlStyles({ size: 'small', invalid: !!error })
  const Custom = kind === 'custom' ? (column.editor as ComponentType<GridEditorProps>) : null
  const options = eo.options ?? Object.entries(column.cellOptions?.map ?? {}).map(([v, st]) => ({ label: st.label ?? v, value: v }))
  return (
    <div
      ref={root}
      className="relative w-full [&>span]:w-full [&>span]:bg-surface"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (popupOpen() && kind !== 'text') return
          e.preventDefault()
          e.stopPropagation()
          onCancel()
        } else if (e.key === 'Enter' && !(['select', 'combobox', 'date'].includes(kind) && popupOpen())) {
          e.preventDefault()
          e.stopPropagation()
          onCommit(out(), e.shiftKey ? 'none' : 'down')
        } else if (e.key === 'Tab' && mode === 'cell') {
          e.preventDefault()
          e.stopPropagation()
          onCommit(out(), e.shiftKey ? 'left' : 'right')
        }
      }}
    >
      {kind === 'text' && <BongInput value={draft ?? ''} size="small" placeholder={eo.placeholder} invalid={!!error} onChange={setDraft} />}
      {(kind === 'number' || kind === 'currency' || kind === 'percent') && (
        <BongSpinButton
          value={draft}
          size="small"
          step={eo.step ?? (kind === 'currency' ? 1000 : 1)}
          precision={eo.precision ?? (kind === 'percent' ? 1 : 0)}
          suffix={kind === 'currency' ? '₫' : kind === 'percent' ? '%' : undefined}
          invalid={!!error}
          onChange={setDraft}
        />
      )}
      {(kind === 'select' || kind === 'combobox') && (
        <BongSelect
          ref={sel}
          value={draft}
          options={options}
          size="small"
          searchable={kind === 'combobox'}
          leafOnly={eo.leafOnly}
          showPath={eo.showPath}
          invalid={!!error}
          defaultOpen={mode === 'cell' && autoFocus}
          onChange={commitNow}
        />
      )}
      {kind === 'date' && (
        <BongDatePicker value={draft} onChange={commitNow} className="w-full [&>button]:h-6 [&>button]:w-full [&>button]:min-w-0 [&>button]:px-1.5 [&>button]:text-200" />
      )}
      {kind === 'time' && (
        <span className={s.root()}>
          <input value={draft ?? ''} type="time" className={s.input()} onChange={(e) => setDraft(e.target.value)} />
        </span>
      )}
      {Custom && <Custom value={draft} row={row} column={column} onChange={setDraft} onCommit={(v, d) => (v !== undefined && setDraft(v), onCommit(out(v ?? draftRef.current), d ?? 'none'))} onCancel={onCancel} />}
      {error && mode === 'cell' && (
        <span role="alert" className="absolute start-0 top-[calc(100%+2px)] z-10 rounded bg-danger px-2 text-200 leading-[18px] whitespace-nowrap text-fg-on-brand shadow-4">{error}</span>
      )}
    </div>
  )
}
