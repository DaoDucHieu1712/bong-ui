import type { ReactNode } from 'react'
import { BongIcon } from './Icon'
import { cn } from './tv'

export interface EmptyStateProps {
  /** Tên icon hoặc node tuỳ ý (minh hoạ) */
  icon?: string | ReactNode
  title: ReactNode
  description?: ReactNode
  /** Nút hành động chính / phụ */
  actions?: ReactNode
  /** empty: chưa có dữ liệu · search: không có kết quả lọc · error: lỗi tải · permission: không có quyền */
  variant?: 'empty' | 'search' | 'error' | 'permission'
  size?: 'small' | 'medium' | 'large'
  className?: string
}
const ICON = { empty: 'folder', search: 'search', error: 'shield-error', permission: 'lock' }

/** Trạng thái trống: nói rõ vì sao trống và làm gì tiếp — dùng trong bảng, danh sách, trang */
export function BongEmptyState({ icon, title, description, actions, variant = 'empty', size = 'medium', className }: EmptyStateProps) {
  const ic = icon ?? ICON[variant]
  return (
    <div role={variant === 'error' ? 'alert' : 'status'} className={cn('flex flex-col items-center justify-center text-center font-sans text-fg', size === 'small' ? 'gap-1.5 p-4' : size === 'large' ? 'gap-3 p-12' : 'gap-2 p-8', className)}>
      <span
        aria-hidden
        className={cn(
          'grid place-items-center rounded-full',
          size === 'small' ? 'size-10' : size === 'large' ? 'size-20' : 'size-14',
          variant === 'error' ? 'bg-danger-bg text-danger' : variant === 'permission' ? 'bg-warning-bg text-warning' : 'bg-brand-subtle text-brand-fg',
        )}
      >
        {typeof ic === 'string' ? <BongIcon name={ic as any} size={size === 'small' ? 20 : size === 'large' ? 40 : 28} /> : ic}
      </span>
      <div className={cn('font-semibold', size === 'small' ? 'text-300' : size === 'large' ? 'text-600' : 'text-500')}>{title}</div>
      {description && <p className={cn('m-0 max-w-120 text-fg-3', size === 'small' ? 'text-200' : 'text-300')}>{description}</p>}
      {actions && <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  )
}
