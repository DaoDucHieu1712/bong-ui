import { Fragment, useMemo, type ReactElement, type ReactNode } from 'react'
import {
  ContextMenu, ContextMenuCheckboxItem, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator, ContextMenuShortcut,
  ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { cn } from '@/lib/utils'
import { BongIcon } from './Icon'
import type { MenuItem } from './Menu'

export interface ContextMenuItemDef extends MenuItem {
  /** Menu con */
  children?: ContextMenuItemDef[]
}

export interface ContextMenuProps {
  /** Vùng bấm chuột phải (hoặc nhấn giữ trên cảm ứng, Shift + F10 / phím Menu khi focus) */
  children: ReactElement<any>
  items: ContextMenuItemDef[] | ((target: EventTarget | null) => ContextMenuItemDef[])
  onSelect?: (key: string, item: ContextMenuItemDef) => void
  disabled?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
}

/**
 * Menu chuột phải dùng chung cấu trúc item với BongMenu (key, label, icon, shortcut, danger, divider, header, checked)
 * + menu con (children). Nền shadcn ContextMenu (Base UI): ↑ ↓ di chuyển, → mở menu con, Esc đóng.
 */
export function BongContextMenu({ children, items, onSelect, disabled, onOpenChange, className }: ContextMenuProps) {
  const list = typeof items === 'function' ? items(null) : items
  const render = (arr: ContextMenuItemDef[]): ReactNode => {
    const hasIcons = arr.some((i) => i.icon)
    const groups: { header?: ContextMenuItemDef; items: ContextMenuItemDef[] }[] = [{ items: [] }]
    for (const it of arr) {
      if (it.header) groups.push({ header: it, items: [] })
      else groups[groups.length - 1].items.push(it)
    }
    const one = (it: ContextMenuItemDef) => {
      if (it.divider) return <ContextMenuSeparator key={it.key} />
      const body = (
        <>
          {hasIcons && <span className={cn('grid w-5 shrink-0 place-items-center', it.danger ? 'text-danger' : 'text-fg-2')}>{it.icon && <BongIcon name={it.icon} size={18} />}</span>}
          <span className="flex-1 truncate">{it.label}</span>
          {it.shortcut && <ContextMenuShortcut>{it.shortcut}</ContextMenuShortcut>}
        </>
      )
      if (it.children?.length)
        return (
          <ContextMenuSub key={it.key}>
            <ContextMenuSubTrigger disabled={it.disabled} className="min-h-8 gap-2 text-300">{body}</ContextMenuSubTrigger>
            <ContextMenuSubContent className="min-w-44 font-sans text-fg">{render(it.children)}</ContextMenuSubContent>
          </ContextMenuSub>
        )
      return it.checked !== undefined ? (
        <ContextMenuCheckboxItem key={it.key} checked={it.checked} disabled={it.disabled} onCheckedChange={() => onSelect?.(it.key, it)} className="min-h-8 gap-2 text-300">{body}</ContextMenuCheckboxItem>
      ) : (
        <ContextMenuItem key={it.key} disabled={it.disabled} variant={it.danger ? 'destructive' : 'default'} onClick={() => onSelect?.(it.key, it)} className="min-h-8 gap-2 text-300">{body}</ContextMenuItem>
      )
    }
    return groups
      .filter((g) => g.header || g.items.length)
      .map((g, gi) =>
        g.header ? (
          <ContextMenuGroup key={g.header.key}>
            <ContextMenuLabel className="px-2 pt-1.5 pb-0.5 text-200 font-semibold text-fg-3">{g.header.label}</ContextMenuLabel>
            {g.items.map(one)}
          </ContextMenuGroup>
        ) : (
          <Fragment key={'g' + gi}>{g.items.map(one)}</Fragment>
        ),
      )
  }
  const content = useMemo(() => render(list), [list])
  return (
    <ContextMenu onOpenChange={onOpenChange} disabled={disabled}>
      <ContextMenuTrigger
        render={children}
        onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
          // Bàn phím: Shift + F10 hoặc phím Menu mở menu tại vị trí phần tử
          if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') {
            e.preventDefault()
            const r = e.currentTarget.getBoundingClientRect()
            e.currentTarget.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 16, clientY: r.top + Math.min(r.height, 24), button: 2 }))
          }
        }}
      />
      <ContextMenuContent className={cn('min-w-44 max-w-75 font-sans text-fg', className)}>{content}</ContextMenuContent>
    </ContextMenu>
  )
}
