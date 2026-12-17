import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { BongIcon } from '../components/Icon'
import { cx } from '../hooks'
import { useBong } from '../provider/BongProvider'
import { RISK_LEVELS, riskLevel, riskScore, riskStyle } from './logic'

export interface RiskPoint { id: string; likelihood: number; impact: number; title?: string }
export interface RiskMatrixProps {
  /** Rủi ro cần đặt lên ma trận */
  items: RiskPoint[]
  /** Ô đang chọn [khả năng, ảnh hưởng] — dùng để lọc danh sách bên cạnh */
  selected?: [number, number] | null
  onSelect?: (cell: [number, number] | null, items: RiskPoint[]) => void
  size?: number
  likelihoodLabels?: string[]
  impactLabels?: string[]
  /** Nội dung tuỳ biến trong ô (mặc định: số lượng) */
  renderCell?: (items: RiskPoint[], likelihood: number, impact: number) => ReactNode
  className?: string
  'aria-label'?: string
}

const L_VI = ['Hiếm khi', 'Ít khả năng', 'Có thể', 'Nhiều khả năng', 'Gần như chắc chắn']
const I_VI = ['Không đáng kể', 'Nhỏ', 'Trung bình', 'Lớn', 'Thảm hoạ']
const L_EN = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost certain']
const I_EN = ['Insignificant', 'Minor', 'Moderate', 'Major', 'Severe']

/** Ma trận rủi ro 5×5 (khả năng × ảnh hưởng): đếm rủi ro mỗi ô, bấm ô để lọc. Lưới ARIA, ← → ↑ ↓ */
export function BongRiskMatrix({ items, selected = null, onSelect, size = 5, likelihoodLabels, impactLabels, renderCell, className, 'aria-label': ariaLabel }: RiskMatrixProps) {
  const { locale } = useBong()
  const en = locale.startsWith('en')
  const LL = likelihoodLabels ?? (en ? L_EN : L_VI)
  const IL = impactLabels ?? (en ? I_EN : I_VI)
  const grid = useRef<HTMLDivElement>(null)
  const [focus, setFocus] = useState<[number, number]>(selected ?? [size, 1])
  const at = (l: number, i: number) => items.filter((r) => r.likelihood === l && r.impact === i)
  const move = (e: KeyboardEvent, l: number, i: number) => {
    const d: Record<string, [number, number]> = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] }
    let next: [number, number] | null = null
    if (d[e.key]) next = [Math.min(size, Math.max(1, l + d[e.key][0])), Math.min(size, Math.max(1, i + d[e.key][1] * (getComputedStyle(e.currentTarget).direction === 'rtl' ? -1 : 1)))]
    else if (e.key === 'Home') next = [l, 1]
    else if (e.key === 'End') next = [l, size]
    if (!next) return
    e.preventDefault()
    setFocus(next)
    grid.current?.querySelector<HTMLElement>(`[data-cell="${next[0]}-${next[1]}"]`)?.focus()
  }
  const rowsDesc = Array.from({ length: size }, (_, k) => size - k)
  return (
    <div className={cx('inline-flex flex-col gap-3 font-sans text-fg', className)}>
      <div className="flex">
        {/* nhãn trục khả năng (dọc) */}
        <div className="flex w-6 items-center justify-center">
          <span className="-rotate-90 text-200 font-semibold whitespace-nowrap text-fg-2">{en ? 'Likelihood' : 'Khả năng xảy ra'} ↑</span>
        </div>
        <div>
          <div ref={grid} role="grid" aria-label={ariaLabel ?? (en ? 'Risk matrix' : 'Ma trận rủi ro')} aria-rowcount={size} aria-colcount={size} className="grid gap-0.5" style={{ gridTemplateColumns: `auto repeat(${size}, minmax(64px, 1fr))` }}>
            {rowsDesc.map((l) => (
              <div key={l} role="row" className="contents">
                <div role="rowheader" className="flex items-center justify-end pe-2 text-200 text-fg-2">
                  <span className="text-end leading-4"><b className="me-1 tabular-nums">{l}</b>{LL[l - 1]}</span>
                </div>
                {Array.from({ length: size }, (_, k) => k + 1).map((i) => {
                  const list = at(l, i)
                  const score = riskScore(l, i)
                  const lv = riskLevel(score)
                  const on = !!selected && selected[0] === l && selected[1] === i
                  const tab = focus[0] === l && focus[1] === i
                  return (
                    <div key={i} role="gridcell" aria-selected={on}>
                      <button
                        type="button"
                        data-cell={`${l}-${i}`}
                        tabIndex={tab ? 0 : -1}
                        aria-pressed={on}
                        onKeyDown={(e) => move(e, l, i)}
                        onFocus={() => setFocus([l, i])}
                        onClick={() => onSelect?.(on ? null : [l, i], on ? items : list)}
                        style={riskStyle(score)}
                        className={cx(
                          'relative flex h-16 w-full cursor-pointer flex-col items-center justify-center rounded-md border-0 font-sans outline-none transition-[box-shadow,transform] focus-visible:ring-fluent',
                          on ? 'z-[1] shadow-[inset_0_0_0_3px_var(--bong-fg)]' : 'hover:shadow-[inset_0_0_0_2px_currentColor]',
                          selected && !on && 'opacity-55',
                        )}
                      >
                        {renderCell ? (
                          <>
                            {renderCell(list, l, i)}
                            <span className="sr-only">{`${en ? 'Likelihood' : 'Khả năng'} ${l}, ${en ? 'impact' : 'ảnh hưởng'} ${i}: ${en ? 'score' : 'điểm'} ${score}, ${en ? lv.en : lv.vi}, ${list.length} ${en ? 'risks' : 'rủi ro'}`}</span>
                          </>
                        ) : (
                          <>
                            <span className="text-500 leading-6 font-semibold tabular-nums">{list.length || ''}</span>
                            <span className="sr-only">{list.length ? '' : '0'} {en ? 'risks, score' : 'rủi ro, điểm'} </span>
                            <span className="text-[11px] tabular-nums">{score}</span>
                            <span className="sr-only">, {en ? 'likelihood' : 'khả năng'} {l} × {en ? 'impact' : 'ảnh hưởng'} {i}, {en ? lv.en : lv.vi}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>
            ))}
            <div role="row" className="contents">
              <div />
              {Array.from({ length: size }, (_, k) => (
                <div key={k} role="columnheader" className="px-1 pt-1 text-center text-200 leading-4 text-fg-2">
                  <b className="block tabular-nums">{k + 1}</b>
                  {IL[k]}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1 text-center text-200 font-semibold text-fg-2">{en ? 'Impact' : 'Mức độ ảnh hưởng'} →</div>
        </div>
      </div>
      {/* chú giải: biểu tượng + chữ, không chỉ dựa vào màu */}
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-200" aria-label={en ? 'Risk levels' : 'Mức rủi ro'}>
        {RISK_LEVELS.map((l, i) => (
          <li key={l.key} className="flex items-center gap-1.5">
            <span className="grid size-4 place-items-center rounded-sm" style={{ background: `var(--bong-risk-${l.level}-bg)`, color: `var(--bong-risk-${l.level}-fg)` }}>
              <BongIcon name={l.icon} size={11} strokeWidth={2.2} />
            </span>
            {en ? l.en : l.vi} <span className="text-fg-3">({l.min}–{RISK_LEVELS[i + 1] ? RISK_LEVELS[i + 1].min - 1 : 25})</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
