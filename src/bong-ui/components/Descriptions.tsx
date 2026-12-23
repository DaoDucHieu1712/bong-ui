import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useT } from '../provider/BongProvider'
import { BongIcon } from './Icon'

export interface DescriptionItem {
  label: ReactNode
  value: ReactNode
  /** Số cột chiếm (mặc định 1). 'full' = cả hàng */
  span?: number | 'full'
  /** Nút sao chép (giá trị là chuỗi, hoặc truyền chuỗi cần sao chép) */
  copy?: boolean | string
  /** Ẩn khi value rỗng */
  hideEmpty?: boolean
}

export interface DescriptionsProps {
  items: DescriptionItem[]
  title?: ReactNode
  /** Nút / liên kết bên phải tiêu đề */
  extra?: ReactNode
  /** Số cột. Mặc định 3, tự giảm khi hẹp (container query) */
  columns?: 1 | 2 | 3 | 4
  /** horizontal: nhãn bên trái giá trị · vertical: nhãn phía trên */
  layout?: 'horizontal' | 'vertical'
  bordered?: boolean
  /** Chiều rộng cột nhãn khi layout horizontal */
  labelWidth?: number | string
  /** Ký hiệu cho giá trị rỗng. Mặc định “—” */
  empty?: ReactNode
  size?: 'small' | 'medium'
  className?: string
}

const isEmpty = (v: ReactNode) => v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)

function CopyBtn({ text }: { text: string }) {
  const t = useT()
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      aria-label={done ? t('copied') : `${t('copy')}: ${text}`}
      title={done ? t('copied') : t('copy')}
      onClick={() => navigator.clipboard?.writeText(text).then(() => (setDone(true), setTimeout(() => setDone(false), 1500)))}
      className="ms-1 inline-grid size-6 shrink-0 cursor-pointer place-items-center rounded border-0 bg-transparent align-middle text-fg-3 opacity-0 outline-none transition-opacity group-hover/desc:opacity-100 hover:bg-hover hover:text-fg focus-visible:opacity-100 focus-visible:ring-fluent data-[done]:opacity-100"
      data-done={done || undefined}
    >
      <BongIcon name={done ? 'checkmark' : 'copy'} size={14} />
    </button>
  )
}

/**
 * Danh sách nhãn – giá trị cho màn xem chi tiết (chỉ đọc). Dùng thẻ dl / dt / dd.
 * Tự giảm cột khi khung hẹp: 4 → 2 → 1.
 */
export function BongDescriptions({ items, title, extra, columns = 3, layout = 'horizontal', bordered, labelWidth = 140, empty = '—', size = 'medium', className }: DescriptionsProps) {
  const shown = items.filter((it) => !(it.hideEmpty && isEmpty(it.value)))
  const colCls = { 1: '', 2: '@md/desc:grid-cols-2', 3: '@md/desc:grid-cols-2 @3xl/desc:grid-cols-3', 4: '@md/desc:grid-cols-2 @4xl/desc:grid-cols-4' }[columns]
  const pad = size === 'small' ? 'py-1.5' : 'py-2.5'
  return (
    <section className={cn('@container/desc', className)}>
      {(title || extra) && (
        <div className="mb-2 flex items-center gap-2">
          {title && <h3 className="m-0 flex-1 text-400 font-semibold">{title}</h3>}
          {extra}
        </div>
      )}
      <dl className={cn('m-0 grid grid-cols-1', colCls, bordered ? 'overflow-hidden rounded-md border border-stroke-2' : 'gap-x-6')}>
        {shown.map((it, i) => {
          const span = it.span === 'full' ? columns : Math.min(it.span ?? 1, columns)
          // span chỉ áp ở mốc đủ cột (tránh tạo cột ngầm khi khung hẹp); 'full' luôn chiếm cả hàng
          const spanCls = it.span === 'full' || span >= columns ? 'col-[1/-1]' : span > 1 ? { 1: '', 2: '@md/desc:col-[span_var(--span)/span_var(--span)]', 3: '@3xl/desc:col-[span_var(--span)/span_var(--span)]', 4: '@4xl/desc:col-[span_var(--span)/span_var(--span)]' }[columns] : ''
          const copyText = typeof it.copy === 'string' ? it.copy : it.copy && typeof it.value === 'string' ? it.value : typeof it.value === 'number' && it.copy ? String(it.value) : null
          return (
            <div
              key={i}
              className={cn(
                'group/desc flex min-w-0 text-300',
                layout === 'vertical' ? 'flex-col gap-0.5' : 'gap-3',
                pad,
                bordered ? 'border-b border-e border-stroke-2 px-3 [&]:-mb-px [&]:-me-px' : 'border-b border-stroke-3',
                spanCls,
              )}
              style={span > 1 && span < columns ? ({ '--span': span } as React.CSSProperties) : undefined}
            >
              <dt
                className={cn('shrink-0 text-fg-3', layout === 'horizontal' && bordered && '-my-2.5 -ms-3 self-stretch bg-surface-2 px-3 py-2.5', layout === 'horizontal' && bordered && size === 'small' && '-my-1.5 py-1.5')}
                style={layout === 'horizontal' ? { width: labelWidth } : undefined}
              >
                {it.label}
              </dt>
              <dd className="m-0 min-w-0 flex-1 break-words text-fg">
                {isEmpty(it.value) ? <span className="text-fg-4">{empty}</span> : it.value}
                {copyText && !isEmpty(it.value) && <CopyBtn text={copyText} />}
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}
