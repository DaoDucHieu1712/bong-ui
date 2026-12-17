import type { ReactNode } from 'react'
import { BongButton } from './Button'
import { BongMenu, type MenuItem } from './Menu'
import { useT } from '../provider/BongProvider'
import { cn } from './tv'

export interface SplitButtonProps {
  children: ReactNode
  /** Hành động chính */
  onClick: () => void
  /** Các hành động thay thế trong menu */
  items: MenuItem[]
  onSelect: (key: string, item: MenuItem) => void
  appearance?: 'primary' | 'secondary'
  size?: 'small' | 'medium' | 'large'
  icon?: string
  disabled?: boolean
  loading?: boolean
  /** Nhãn cho nút mở menu (mặc định “Tuỳ chọn khác”) */
  menuLabel?: string
  className?: string
}

/** Nút tách: bấm phần chính để làm hành động mặc định, mũi tên mở các lựa chọn khác (vd. Lưu ▾ Lưu & đóng / Lưu bản sao) */
export function BongSplitButton({ children, onClick, items, onSelect, appearance = 'secondary', size = 'medium', icon, disabled, loading, menuLabel, className }: SplitButtonProps) {
  const tr = useT()
  return (
    <span role="group" className={cn('inline-flex', className)}>
      <BongButton appearance={appearance} size={size} icon={icon} disabled={disabled} loading={loading} onClick={onClick} className="rounded-e-none">
        {children}
      </BongButton>
      <BongMenu items={items} onSelect={onSelect} placement="bottom-end">
        <BongButton
          appearance={appearance}
          size={size}
          icon="chevron-down"
          disabled={disabled || loading}
          aria-label={menuLabel ?? (tr('moreOptions') as string)}
          className={cn('-ms-px rounded-s-none', appearance === 'primary' ? 'border-s border-s-[color-mix(in_srgb,var(--bong-fg-on-brand)_40%,transparent)]' : '')}
        />
      </BongMenu>
    </span>
  )
}
