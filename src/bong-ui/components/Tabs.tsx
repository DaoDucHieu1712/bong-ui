import type { ReactNode } from 'react'
import { Tabs as UITabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { BongIcon } from './Icon'

export interface TabItem {
  key: string
  label: string
  icon?: string
  disabled?: boolean
  /** Số đếm nhỏ cạnh nhãn */
  count?: number
}
export interface TabsProps {
  value: string
  onChange?: (key: string) => void
  tabs: TabItem[]
  size?: 'small' | 'medium' | 'large'
  appearance?: 'transparent' | 'subtle'
  vertical?: boolean
  className?: string
  /** Nội dung panel đang chọn: node hoặc hàm (key) => node */
  children?: ReactNode | ((active: string) => ReactNode)
}
const SIZE = { small: 'h-8 px-1.5 text-200', medium: 'h-11 px-2.5 text-300', large: 'h-13 px-2.5 text-400' }

/** BongTabs = shadcn `Tabs` kiểu gạch chân (Base UI: ← → Home End, roving tabindex, liên kết tab ↔ panel) + icon, số đếm */
export function BongTabs({ value, onChange, tabs, size = 'medium', appearance = 'transparent', vertical, className, children }: TabsProps) {
  const panel = typeof children === 'function' ? children(value) : children
  return (
    <UITabs
      value={value}
      onValueChange={(v) => v !== value && onChange?.(String(v))}
      orientation={vertical ? 'vertical' : 'horizontal'}
      className={cn('gap-0 font-sans', vertical && 'flex-row', className)}
    >
      <TabsList variant="line" activateOnFocus className={cn('h-auto gap-0 p-0', vertical && 'items-stretch')}>
        {tabs.map((t) => (
          <TabsTrigger
            key={t.key}
            value={t.key}
            disabled={t.disabled}
            data-key={t.key}
            className={cn(
              'flex-none rounded-md border-0 font-sans text-fg-2 hover:text-fg data-active:text-fg disabled:text-fg-disabled disabled:opacity-100',
              // gạch chân brand dày 3px như Fluent, thụt vào 2 bên
              'group-data-horizontal/tabs:after:inset-x-2.5 group-data-horizontal/tabs:after:bottom-0 group-data-horizontal/tabs:after:h-[3px] after:rounded-sm',
              'group-data-vertical/tabs:after:inset-y-2 group-data-vertical/tabs:after:start-0 group-data-vertical/tabs:after:end-auto group-data-vertical/tabs:after:w-[3px]',
              'hover:after:bg-stroke-hover hover:after:opacity-100 data-active:after:bg-primary',
              appearance === 'subtle' && 'hover:bg-hover',
              SIZE[size],
            )}
          >
            {t.icon && <BongIcon name={t.icon} size={size === 'small' ? 16 : 20} />}
            {/* giữ chiều rộng không nhảy khi in đậm */}
            <span data-text={t.label} className="inline-flex flex-col after:invisible after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-text)]">
              {t.label}
            </span>
            {t.count !== undefined && (
              <span className={cn('min-w-4 rounded-full px-[5px] text-center text-200 leading-4 font-semibold', t.key === value ? 'bg-brand-subtle text-brand-fg' : 'bg-surface-4 text-fg-2')}>{t.count}</span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {panel != null && (
        <TabsContent value={value} className={cn('text-fg', vertical ? 'min-w-0 flex-1 ps-4' : 'pt-3')}>
          {panel}
        </TabsContent>
      )}
    </UITabs>
  )
}
