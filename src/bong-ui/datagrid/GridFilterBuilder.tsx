import type { ReactNode } from 'react'
import { BongButton } from '../components/Button'
import { BongCheckbox } from '../components/Checkbox'
import { BongDatePicker } from '../components/DateRangePicker'
import { BongInput } from '../components/Input'
import { BongSelect, type SelectOption } from '../components/Select'
import { BongSpinButton } from '../components/SpinButton'
import { BongTooltip } from '../components/Tooltip'
import { NO_VALUE_OPS, OPS_BY_KIND, RANGE_OPS, isActive, isGroup, safeRegex, type FilterCondition, type FilterGroup, type FilterKind, type FilterOp } from '../core/filtering'
import type { GridMessages } from '../core/i18n'
import { cx } from '../hooks'

export interface BuilderField { key: string; title: string; kind: FilterKind; options?: SelectOption[] }

const N_DAYS: FilterOp[] = ['lastNDays', 'nextNDays']
const opLabel = (t: GridMessages, o: FilterOp) => ((t as any)[`op_${o}`] ?? o) as string

/** Nhóm phép so sánh theo ý nghĩa (để dropdown dễ đọc) */
export function opOptions(t: GridMessages, kind: FilterKind, ops: FilterOp[]): SelectOption[] {
  const groupOf = (o: FilterOp): string | undefined => {
    if (kind !== 'date') return undefined
    if (['on', 'before', 'after', 'between', 'notBetween'].includes(o)) return t.opGroupSpecific
    if (['empty', 'notEmpty'].includes(o)) return t.opGroupOther
    return t.opGroupRelative
  }
  return ops.map((o) => ({ label: opLabel(t, o), value: o, group: groupOf(o) }))
}

/** Giá trị mặc định hợp lệ khi đổi phép so sánh */
export function switchOp(c: FilterCondition, op: FilterOp): FilterCondition {
  const next: FilterCondition = { ...c, op }
  if (N_DAYS.includes(op)) next.value = typeof c.value === 'number' && c.value >= 1 ? c.value : 7
  else if (N_DAYS.includes(c.op) || NO_VALUE_OPS.includes(op)) next.value = undefined
  if ((op === 'in' || op === 'notIn') !== (c.op === 'in' || c.op === 'notIn')) next.value = undefined
  if (!RANGE_OPS.includes(op)) delete next.value2
  return next
}

export interface FilterValueEditorProps {
  cond: FilterCondition
  kind: FilterKind
  options?: SelectOption[]
  t: GridMessages
  onChange: (patch: Partial<FilterCondition>) => void
}

/** Ô nhập giá trị theo kiểu cột + phép so sánh (dùng chung: bộ lọc nâng cao & menu lọc theo cột) */
export function FilterValueEditor({ cond: c, kind, options, t, onChange }: FilterValueEditorProps) {
  if (NO_VALUE_OPS.includes(c.op)) return <span className="flex h-6 items-center text-200 text-fg-4">—</span>
  const range = RANGE_OPS.includes(c.op)
  const date = 'min-w-0 flex-1 [&>button]:h-6 [&>button]:w-full [&>button]:min-w-0 [&>button]:text-200'
  if (N_DAYS.includes(c.op))
    return <BongSpinButton value={c.value ?? null} size="small" min={1} max={3650} suffix={t.days} aria-label={t.value} onChange={(v) => onChange({ value: v })} />
  if (kind === 'number')
    return (
      <div className="flex gap-1">
        <BongSpinButton value={c.value ?? null} size="small" precision={2} placeholder={range ? t.from : t.value} aria-label={t.value} onChange={(v) => onChange({ value: v })} />
        {range && <BongSpinButton value={c.value2 ?? null} size="small" precision={2} placeholder={t.to} aria-label={t.to} onChange={(v) => onChange({ value2: v })} />}
      </div>
    )
  if (kind === 'date')
    return (
      <div className="flex gap-1">
        <BongDatePicker value={c.value ?? null} onChange={(v) => onChange({ value: v })} className={date} />
        {range && <BongDatePicker value={c.value2 ?? null} onChange={(v) => onChange({ value2: v })} className={date} />}
      </div>
    )
  if ((c.op === 'in' || c.op === 'notIn') && options?.length)
    return <BongSelect value={Array.isArray(c.value) ? c.value : []} options={options} multiple searchable size="small" aria-label={t.value} onChange={(v) => onChange({ value: v })} />
  if (c.op === 'matches') {
    const bad = !!c.value && !safeRegex(c.value)
    return <BongInput value={c.value ?? ''} size="small" className="font-mono" invalid={bad} title={bad ? t.regexInvalid : undefined} placeholder={t.regexHint} aria-label={t.value} onChange={(v) => onChange({ value: v })} />
  }
  const list = c.op === 'in' || c.op === 'notIn'
  return <BongInput value={Array.isArray(c.value) ? c.value.join(', ') : (c.value ?? '')} size="small" clearable placeholder={list ? t.listHint : t.value} aria-label={t.value} onChange={(v) => onChange({ value: v })} />
}

export interface GridFilterBuilderProps {
  value: FilterGroup
  onChange: (g: FilterGroup) => void
  fields: BuilderField[]
  t: GridMessages
  depth?: number
  onRemove?: () => void
  onDuplicate?: () => void
  /** Dòng tóm tắt bên phải (vd. số dòng khớp) — chỉ ở nhóm gốc */
  summary?: ReactNode
  className?: string
}

type LogicKey = 'and' | 'or' | 'nand' | 'nor'
const logicKey = (g: FilterGroup): LogicKey => (g.not ? (g.logic === 'and' ? 'nand' : 'nor') : g.logic)
const fromLogicKey = (k: LogicKey): Pick<FilterGroup, 'logic' | 'not'> => ({ logic: k === 'and' || k === 'nand' ? 'and' : 'or', not: k === 'nand' || k === 'nor' })
const clone = <X,>(x: X): X => (Array.isArray(x) ? (x.map(clone) as X) : x instanceof Date ? (new Date(x) as X) : x && typeof x === 'object' ? (Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clone(v)])) as X) : x)

function countAll(g: FilterGroup): [number, number] {
  return g.conditions.reduce<[number, number]>(
    ([on, all], c) => {
      if (isGroup(c)) {
        const [a, b] = countAll(c)
        return [on + a, all + b]
      }
      return [on + (isActive(c) ? 1 : 0), all + 1]
    },
    [0, 0],
  )
}

/** Trình dựng bộ lọc nâng cao: điều kiện + nhóm lồng nhau; mỗi nhóm chọn VÀ / HOẶC / KHÔNG… bằng dropdown */
export function GridFilterBuilder({ value, onChange, fields, t, depth = 0, onRemove, onDuplicate, summary, className }: GridFilterBuilderProps) {
  const fieldOf = (k: string) => fields.find((f) => f.key === k)
  const kindOf = (k: string): FilterKind => fieldOf(k)?.kind ?? 'text'
  const update = (patch: Partial<FilterGroup>) => onChange({ ...value, ...patch })
  const setItem = (i: number, v: FilterCondition | FilterGroup) => update({ conditions: value.conditions.map((c, k) => (k === i ? v : c)) })
  const removeItem = (i: number) => update({ conditions: value.conditions.filter((_, k) => k !== i) })
  const dupItem = (i: number) => update({ conditions: [...value.conditions.slice(0, i + 1), clone(value.conditions[i]), ...value.conditions.slice(i + 1)] })
  const first = (): FilterCondition => ({ field: fields[0].key, op: OPS_BY_KIND[fields[0].kind][0] })
  const logicOptions: SelectOption[] = (['and', 'or', 'nand', 'nor'] as const).map((k) => ({ label: (t as any)[`logic_${k}`], value: k }))
  const [on, all] = countAll(value)
  return (
    <div className={cx('flex flex-col gap-2 rounded-lg border', depth ? 'border-stroke-2 bg-surface-2 p-3' : 'border-transparent p-0', className)}>
      <div className="flex items-center gap-2">
        <div className="w-80 max-w-full">
          <BongSelect value={logicKey(value)} options={logicOptions} size="small" aria-label={t.matchAll} onChange={(k: LogicKey) => update(fromLogicKey(k))} />
        </div>
        {all > 0 && <span className="text-200 text-fg-3">{t.conditionsOn.replace('{0}', String(on)).replace('{1}', String(all))}</span>}
        <span className="flex-1" />
        {depth === 0 && summary}
        {depth > 0 && (
          <>
            <BongTooltip content={t.duplicate}><BongButton size="small" appearance="subtle" icon="copy" aria-label={t.duplicate} onClick={onDuplicate} /></BongTooltip>
            <BongTooltip content={t.removeGroup}><BongButton size="small" appearance="subtle" icon="delete" aria-label={t.removeGroup} onClick={onRemove} /></BongTooltip>
          </>
        )}
      </div>
      {value.conditions.map((c, i) => (
        <div key={i} className={cx('flex items-start gap-2 border-s-2 ps-3', value.not ? 'border-danger/60' : 'border-stroke-2')}>
          {isGroup(c) ? (
            <GridFilterBuilder className="flex-1" value={c} fields={fields} t={t} depth={depth + 1} onChange={(v) => setItem(i, v)} onRemove={() => removeItem(i)} onDuplicate={() => dupItem(i)} />
          ) : (
            <>
              <BongTooltip content={t.enableCondition}>
                <span className="flex h-6 items-center">
                  <BongCheckbox className="py-0" checked={!c.disabled} aria-label={t.enableCondition} onChange={(v: boolean) => setItem(i, { ...c, disabled: !v || undefined })} />
                </span>
              </BongTooltip>
              <div className={cx('grid flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)] gap-2', c.disabled && 'opacity-50')}>
                <BongSelect value={c.field} options={fields.map((f) => ({ label: f.title, value: f.key }))} size="small" searchable aria-label={t.field} onChange={(k) => setItem(i, { field: k, op: OPS_BY_KIND[kindOf(k)][0], disabled: c.disabled })} />
                <BongSelect value={c.op} options={opOptions(t, kindOf(c.field), OPS_BY_KIND[kindOf(c.field)])} size="small" aria-label={t.operator} onChange={(op: FilterOp) => setItem(i, switchOp(c, op))} />
                <FilterValueEditor cond={c} kind={kindOf(c.field)} options={fieldOf(c.field)?.options} t={t} onChange={(p) => setItem(i, { ...c, ...p })} />
              </div>
              <BongTooltip content={t.duplicate}><BongButton size="small" appearance="subtle" icon="copy" aria-label={t.duplicate} onClick={() => dupItem(i)} /></BongTooltip>
              <BongTooltip content={t.removeCondition}><BongButton size="small" appearance="subtle" icon="dismiss" aria-label={t.removeCondition} onClick={() => removeItem(i)} /></BongTooltip>
            </>
          )}
        </div>
      ))}
      <div className="flex gap-2">
        <BongButton size="small" appearance="transparent" icon="add" onClick={() => update({ conditions: [...value.conditions, first()] })}>{t.addCondition}</BongButton>
        <BongButton size="small" appearance="transparent" icon="folder" onClick={() => update({ conditions: [...value.conditions, { logic: value.logic === 'and' ? 'or' : 'and', conditions: [first()] }] })}>{t.addGroup}</BongButton>
      </div>
    </div>
  )
}
