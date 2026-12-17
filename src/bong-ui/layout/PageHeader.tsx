import { useT } from '../provider/BongProvider'
import type { ReactNode } from 'react'
import { BongButton } from '../components/Button'
import { cn } from '../components/tv'

export interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  /** Thường là <BongBreadcrumb /> */
  breadcrumb?: ReactNode
  /** Nút thao tác chính bên phải */
  actions?: ReactNode
  /** Badge / trạng thái cạnh tiêu đề */
  meta?: ReactNode
  /** Tabs bên dưới tiêu đề */
  tabs?: ReactNode
  /** Hiện nút quay lại */
  onBack?: () => void
  backLabel?: string
  /** Cấp heading (h1 cho trang, h2 cho vùng con) */
  level?: 1 | 2 | 3
  /** Dính đầu vùng cuộn */
  sticky?: boolean
  /** Kẻ dưới (mặc định có khi không có tabs) */
  bordered?: boolean
  className?: string
  children?: ReactNode
}

const TITLE = { 1: 'text-600 leading-8', 2: 'text-500 leading-7', 3: 'text-400 leading-6' }

/** Đầu trang: breadcrumb · (quay lại) tiêu đề + badge · thao tác · mô tả · tabs */
export function BongPageHeader({ title, description, breadcrumb, actions, meta, tabs, onBack, backLabel: backLabelProp, level = 1, sticky, bordered, className, children }: PageHeaderProps) {
  const tr = useT()
  const backLabel = backLabelProp ?? tr('back')
  const H = `h${level}` as 'h1' | 'h2' | 'h3'
  return (
    <div
      className={cn(
        'box-border flex flex-col gap-2 bg-surface px-6 pt-4',
        tabs ? 'pb-0' : 'pb-4',
        (bordered ?? !tabs) && 'border-b border-stroke-2',
        sticky && 'sticky top-0 z-[5]',
        className,
      )}
    >
      {breadcrumb}
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        {onBack && <BongButton appearance="subtle" icon="chevron-left" aria-label={backLabel} onClick={onBack} className="-ms-2 mt-px" />}
        {/* tiêu đề giữ ≥ 240px; thiếu chỗ thì khối thao tác xuống dòng thay vì bóp tiêu đề */}
        <div className="flex min-w-0 flex-[1_1_240px] flex-wrap items-center gap-x-2.5 gap-y-1">
          <H className={cn('m-0 min-w-0 font-semibold break-words', TITLE[level])}>{title}</H>
          {meta}
        </div>
        {actions && <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {description && <p className="m-0 max-w-[75ch] text-300 leading-5 text-fg-2">{description}</p>}
      {children}
      {tabs && <div className="-mx-2">{tabs}</div>}
    </div>
  )
}
