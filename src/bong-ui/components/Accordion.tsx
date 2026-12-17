import type { ReactNode } from 'react'
import { Accordion as UIAccordion, AccordionContent, AccordionItem as UIAccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { cn } from '@/lib/utils'
import { useControllable } from '../hooks'
import { BongIcon } from './Icon'

export interface AccordionItem {
  key: string
  title: ReactNode
  icon?: string
  disabled?: boolean
  /** Nội dung panel */
  content?: ReactNode
}
export interface AccordionProps {
  items: AccordionItem[]
  /** Danh sách key đang mở */
  value?: string[]
  defaultValue?: string[]
  onChange?: (keys: string[]) => void
  multiple?: boolean
  collapsible?: boolean
  size?: 'small' | 'medium' | 'large'
  expandIconPosition?: 'start' | 'end'
  className?: string
}
const SIZE = { small: 'min-h-8 text-200', medium: 'min-h-11 text-300', large: 'min-h-13 text-400' }

/** BongAccordion = shadcn `Accordion` (Base UI: aria-expanded, ↑ ↓ Home End giữa các tiêu đề) + mũi tên đầu dòng kiểu Fluent */
export function BongAccordion({ items, value, defaultValue = [], onChange, multiple, collapsible = true, size = 'medium', expandIconPosition = 'start', className }: AccordionProps) {
  const [open, setOpen] = useControllable(value, defaultValue, onChange)
  return (
    <UIAccordion
      value={open}
      multiple={!!multiple}
      onValueChange={(next) => {
        const keys = (next as string[]) ?? []
        if (!collapsible && keys.length === 0) return
        setOpen(keys)
      }}
      className={cn('font-sans text-fg', className)}
    >
      {items.map((it) => {
        const on = open.includes(it.key)
        return (
          <UIAccordionItem key={it.key} value={it.key} disabled={it.disabled} className="border-b-0 not-first:border-t not-first:border-stroke-3">
            <AccordionTrigger
              className={cn(
                'items-center gap-2.5 rounded-md px-2.5 py-0 font-sans font-normal text-inherit hover:bg-hover hover:no-underline **:data-[slot=accordion-trigger-icon]:hidden',
                'aria-disabled:opacity-100 aria-disabled:text-fg-disabled',
                SIZE[size],
                expandIconPosition === 'end' ? 'flex-row-reverse justify-between' : 'justify-start',
              )}
            >
              <BongIcon name="chevron-right" size={16} className={cn('text-fg-3 transition-transform duration-200 ease-decel rtl:rotate-180', on && 'rotate-90 rtl:rotate-90')} />
              {it.icon && <BongIcon name={it.icon} size={20} />}
              <span className={cn(on && 'font-semibold', expandIconPosition === 'end' && 'flex-1')}>{it.title}</span>
            </AccordionTrigger>
            <AccordionContent className="ps-9 pe-3 pt-1 pb-3 text-300 text-fg-2">{it.content}</AccordionContent>
          </UIAccordionItem>
        )
      })}
    </UIAccordion>
  )
}
