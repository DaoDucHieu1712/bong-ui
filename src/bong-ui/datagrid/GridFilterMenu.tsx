import { BongPortal } from '../provider/BongProvider'
import { useMemo, useState } from 'react'
import { BongButton } from '../components/Button'
import { BongCheckbox } from '../components/Checkbox'
import { BongInput } from '../components/Input'
import { BongSelect } from '../components/Select'
import { surfaceClass } from '../components/styles'
import { OPS_BY_KIND, isActive, isGroup, norm, type FilterCondition, type FilterGroup, type FilterKind, type FilterOp } from '../core/filtering'
import type { GridMessages } from '../core/i18n'
import { cx } from '../hooks'
import { FilterValueEditor, opOptions as buildOpOptions, switchOp } from './GridFilterBuilder'
import { usePlacedPanel } from './popover'

export interface GridFilterMenuProps {
  x: number
  y: number
  field: string
  title: string
  kind: FilterKind
  /** Bộ lọc hiện tại của cột */
  model: FilterGroup | null
  /** Giá trị phân biệt (key dạng chuỗi) */
  distinct: { key: string; label: string; count: number }[]
  t: GridMessages
  onApply: (g: FilterGroup | null) => void
  onClose: () => void
}

/** Bộ lọc theo cột kiểu Excel: tab Điều kiện (2 điều kiện AND/OR) + tab Giá trị (tích chọn) */
export function GridFilterMenu({ x, y, field, title, kind, model, distinct, t, onApply, onClose }: GridFilterMenuProps) {
  const { el, style } = usePlacedPanel(x, y, onClose)
  // tab Giá trị đã lo phần “thuộc danh sách” → bỏ in/notIn khỏi tab Điều kiện
  const ops = OPS_BY_KIND[kind === 'set' ? 'text' : kind].filter((o) => o !== 'in' && o !== 'notIn')
  const init = () => {
    const def = ops[0]
    const st = {
      tab: (kind === 'set' || kind === 'boolean' ? 'values' : 'conditions') as 'conditions' | 'values',
      c1: { field, op: def } as FilterCondition,
      c2: { field, op: def } as FilterCondition,
      logic: 'and' as 'and' | 'or',
      checked: new Set(distinct.map((d) => d.key)),
    }
    if (model) {
      const conds = model.conditions.filter((c): c is FilterCondition => !isGroup(c))
      const inCond = conds.find((c) => c.op === 'in')
      if (inCond) {
        st.tab = 'values'
        st.checked = new Set((inCond.value as any[]).map(String))
      } else {
        st.logic = model.logic
        if (conds[0]) st.c1 = { ...conds[0] }
        if (conds[1]) st.c2 = { ...conds[1] }
      }
    }
    return st
  }
  const [s] = useState(init)
  const [tab, setTab] = useState(s.tab)
  const [conds, setConds] = useState([s.c1, s.c2])
  const [logic, setLogic] = useState(s.logic)
  const [checked, setChecked] = useState(s.checked)
  const [q, setQ] = useState('')
  const shown = useMemo(() => (q ? distinct.filter((d) => norm(d.label).includes(norm(q))) : distinct), [q, distinct])
  const allChecked = shown.length > 0 && shown.every((d) => checked.has(d.key))
  const someChecked = !allChecked && shown.some((d) => checked.has(d.key))
  const setCond = (i: number, patch: Partial<FilterCondition>) => setConds((cs) => cs.map((c, k) => (k === i ? { ...c, ...patch } : c)))
  const apply = () => {
    if (tab === 'values') {
      if (checked.size === distinct.length) return onApply(null)
      return onApply({ logic: 'and', conditions: [{ field, op: 'in', value: [...checked] }] })
    }
    const list = conds.filter((c) => isActive(c))
    onApply(list.length ? { logic, conditions: list.map((c) => ({ ...c, field })) } : null)
  }
  const opOptions = buildOpOptions(t, kind === 'set' ? 'text' : kind, ops)
  return <BongPortal>{
    <div
      ref={el}
      role="dialog"
      aria-label={`${t.filter}: ${title}`}
      style={style}
      className={cx(surfaceClass, 'fixed z-[1150] flex w-72 flex-col gap-3 p-3')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') (e.stopPropagation(), onClose())
        else if (e.key === 'Enter' && !document.querySelector('[data-bong-popup]')) (e.preventDefault(), apply())
      }}
    >
      <div className="text-300 font-semibold">{t.filter}: {title}</div>
      {kind !== 'boolean' && (
        <div className="flex rounded bg-surface-3 p-0.5 text-200">
          {(['conditions', 'values'] as const).map((tb) => (
            <button key={tb} type="button" onClick={() => setTab(tb)} className={cx('h-7 flex-1 cursor-pointer rounded border-0 font-sans transition-colors', tab === tb ? 'bg-surface font-semibold text-fg shadow-2' : 'bg-transparent text-fg-2 hover:text-fg')}>
              {tb === 'conditions' ? t.conditions : t.values}
            </button>
          ))}
        </div>
      )}
      {tab === 'conditions' ? (
        <div className="flex flex-col gap-2">
          {conds.map((c, i) => (
            <div key={i} className="contents">
              {i === 1 && (
                <BongSelect value={logic} size="small" aria-label={t.matchAll} options={[{ label: t.logic_and, value: 'and' }, { label: t.logic_or, value: 'or' }]} onChange={(l: 'and' | 'or') => setLogic(l)} />
              )}
              <BongSelect value={c.op} options={opOptions} size="small" aria-label={t.operator} onChange={(op: FilterOp) => setConds((cs) => cs.map((x, k) => (k === i ? switchOp(x, op) : x)))} />
              <FilterValueEditor cond={c} kind={kind === 'set' ? 'text' : kind} t={t} onChange={(p) => setCond(i, p)} />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <BongInput value={q} onChange={setQ} size="small" icon="search" placeholder={t.search} clearable />
          <div className="scrollbar-thin max-h-56 overflow-y-auto rounded border border-stroke-2 px-2 py-1">
            <BongCheckbox
              checked={allChecked}
              indeterminate={someChecked}
              label={t.selectAll}
              onChange={() => {
                const n = new Set(checked)
                shown.forEach((d) => (allChecked ? n.delete(d.key) : n.add(d.key)))
                setChecked(n)
              }}
            />
            {shown.map((d) => (
              <div key={d.key} className="flex items-center gap-2 text-300 hover:text-brand-fg">
                <BongCheckbox
                  className="min-w-0 flex-1 py-1 [&>span:last-child]:truncate"
                  checked={checked.has(d.key)}
                  label={d.label || t.empty}
                  onChange={() => {
                    const n = new Set(checked)
                    n.has(d.key) ? n.delete(d.key) : n.add(d.key)
                    setChecked(n)
                  }}
                />
                <span className="text-200 text-fg-3 tabular-nums">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex justify-end gap-2 border-t border-stroke-2 pt-3">
        <BongButton size="small" appearance="subtle" onClick={() => onApply(null)}>{t.clearFilter}</BongButton>
        <BongButton size="small" appearance="primary" onClick={apply}>{t.apply}</BongButton>
      </div>
    </div>}</BongPortal>
}
