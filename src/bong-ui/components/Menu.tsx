import { Fragment, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactElement, type ReactNode, type Ref } from 'react'
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { cx, type Placement } from '../hooks'
import { BongIcon } from './Icon'
import { optionStyles, surfaceClass } from './styles'

export interface MenuItem {
  key: string
  label?: string
  icon?: string
  shortcut?: string
  disabled?: boolean
  danger?: boolean
  /** Đường kẻ phân cách */
  divider?: boolean
  /** Tiêu đề nhóm (không bấm được) */
  header?: boolean
  /** Item có dấu tích */
  checked?: boolean
}

export interface MenuTriggerApi {
  open: boolean
  toggle: () => void
  /** Thuộc tính của trigger (aria-haspopup, aria-expanded, ref, onClick, onKeyDown…) — spread toàn bộ lên nút */
  aria: Record<string, any>
}
export interface MenuHandle { open(focusFirst?: boolean): void; close(): void }

export interface MenuListProps {
  items: MenuItem[]
  onSelect: (key: string, item: MenuItem) => void
  onClose?: (refocus: boolean) => void
  /** item ban đầu được đánh dấu (bàn phím) */
  initialActive?: number
  id?: string
  width?: string
  style?: React.CSSProperties
  className?: string
  ref?: Ref<HTMLDivElement>
}

/** Danh sách menu tự định vị (context menu của DataGrid…). Menu thả xuống thông thường dùng BongMenu (nền shadcn). */
export function BongMenuList({ items, onSelect, onClose, initialActive = -1, id, width, style, className, ref }: MenuListProps) {
  const [active, setActive] = useState(initialActive)
  const el = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => el.current!, [])
  useEffect(() => el.current?.focus({ preventScroll: true }), [])
  const actionable = useMemo(() => items.map((it, i) => (!it.divider && !it.header && !it.disabled ? i : -1)).filter((i) => i >= 0), [items])
  const hasChecks = items.some((i) => i.checked !== undefined)
  const hasIcons = items.some((i) => i.icon)
  const move = (dir: 1 | -1) => {
    if (!actionable.length) return
    const p = actionable.indexOf(active)
    setActive(actionable[(p + dir + actionable.length) % actionable.length])
  }
  return (
    <div
      id={id}
      ref={el}
      role="menu"
      tabIndex={-1}
      style={{ ...style, width }}
      className={cx(surfaceClass, 'flex min-w-40 max-w-75 flex-col gap-px p-1 outline-none', className)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
        else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
        else if (e.key === 'Home') { e.preventDefault(); setActive(actionable[0]) }
        else if (e.key === 'End') { e.preventDefault(); setActive(actionable[actionable.length - 1]) }
        else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          const it = items[active]
          if (it && !it.disabled && !it.divider && !it.header) onSelect(it.key, it)
        } else if (e.key === 'Escape' || e.key === 'Tab') {
          e.stopPropagation()
          onClose?.(e.key === 'Escape')
        }
      }}
    >
      {items.map((it, i) =>
        it.divider ? (
          <div key={it.key} role="separator" className="-mx-1 my-1 h-px bg-stroke-2" />
        ) : it.header ? (
          <div key={it.key} className="px-2 pt-1.5 pb-0.5 text-200 font-semibold text-fg-3">{it.label}</div>
        ) : (
          <div
            key={it.key}
            role={it.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'}
            aria-checked={it.checked}
            aria-disabled={it.disabled || undefined}
            className={optionStyles({ active: active === i, disabled: !!it.disabled, className: cx('group/mi', it.danger && 'text-danger') })}
            onClick={() => !it.disabled && onSelect(it.key, it)}
            onMouseEnter={() => !it.disabled && setActive(i)}
          >
            {hasChecks && <span className="grid w-4 shrink-0 place-items-center">{it.checked && <BongIcon name="checkmark" size={16} strokeWidth={2} />}</span>}
            {hasIcons && (
              <span
                className={cx(
                  'grid w-5 shrink-0 place-items-center',
                  it.disabled ? 'text-fg-disabled' : it.danger ? 'text-danger' : cx('text-fg-2 group-hover/mi:text-brand-fg', active === i && 'text-brand-fg'),
                )}
              >
                {it.icon && <BongIcon name={it.icon} size={20} />}
              </span>
            )}
            <span className="flex-1 truncate">{it.label}</span>
            {it.shortcut && <span className="ps-3 text-200 text-fg-3">{it.shortcut}</span>}
          </div>
        ),
      )}
    </div>
  )
}

export interface MenuProps {
  items: MenuItem[]
  placement?: Placement
  /** Giữ menu mở sau khi chọn (item checkable) */
  persist?: boolean
  width?: string
  onSelect?: (key: string, item: MenuItem) => void
  onOpenChange?: (open: boolean) => void
  /** Trigger: 1 element (vd. BongButton) hoặc render-prop nhận { open, toggle, aria } — spread `aria` lên nút */
  children: ReactNode | ((api: MenuTriggerApi) => ReactNode)
  ref?: Ref<MenuHandle>
}

const SIDE: Record<Placement, ['top' | 'bottom' | 'left' | 'right', 'start' | 'center' | 'end']> = {
  top: ['top', 'center'], 'top-start': ['top', 'start'], 'top-end': ['top', 'end'],
  bottom: ['bottom', 'center'], 'bottom-start': ['bottom', 'start'], 'bottom-end': ['bottom', 'end'],
  left: ['left', 'center'], right: ['right', 'center'],
}

/**
 * BongMenu = shadcn `DropdownMenu` (Base UI: ↑ ↓ Home End, gõ chữ để nhảy, Esc trả focus, typeahead) + danh sách items khai báo.
 * header mở một nhóm mới (Label + Group), divider = Separator, checked = CheckboxItem, danger = variant destructive.
 */
export function BongMenu({ items, placement = 'bottom-start', persist, width, onSelect, onOpenChange, children, ref }: MenuProps) {
  const [open, setOpenState] = useState(false)
  const setOpen = (v: boolean) => {
    setOpenState(v)
    onOpenChange?.(v)
  }
  useImperativeHandle(ref, () => ({ open: () => setOpen(true), close: () => setOpen(false) }))
  const [side, align] = SIDE[placement] ?? SIDE['bottom-start']
  const hasIcons = items.some((i) => i.icon)
  // tách nhóm theo header (Base UI yêu cầu Label nằm trong Group)
  const groups = useMemo(() => {
    const out: { header?: MenuItem; items: MenuItem[] }[] = [{ items: [] }]
    for (const it of items) {
      if (it.header) out.push({ header: it, items: [] })
      else out[out.length - 1].items.push(it)
    }
    return out.filter((g) => g.header || g.items.length)
  }, [items])
  const renderItem = (it: MenuItem) => {
    if (it.divider) return <DropdownMenuSeparator key={it.key} />
    const body = (
      <>
        {hasIcons && <span className={cn('grid w-5 shrink-0 place-items-center', it.danger ? 'text-danger' : 'text-fg-2')}>{it.icon && <BongIcon name={it.icon} size={20} />}</span>}
        <span className="flex-1 truncate">{it.label}</span>
        {it.shortcut && <DropdownMenuShortcut>{it.shortcut}</DropdownMenuShortcut>}
      </>
    )
    return it.checked !== undefined ? (
      <DropdownMenuCheckboxItem key={it.key} checked={it.checked} disabled={it.disabled} closeOnClick={!persist} onCheckedChange={() => onSelect?.(it.key, it)} className="min-h-8 gap-2 text-300">
        {body}
      </DropdownMenuCheckboxItem>
    ) : (
      <DropdownMenuItem key={it.key} disabled={it.disabled} variant={it.danger ? 'destructive' : 'default'} closeOnClick={!persist} onClick={() => onSelect?.(it.key, it)} className="min-h-8 gap-2 text-300">
        {body}
      </DropdownMenuItem>
    )
  }
  const api = (props: Record<string, any>): MenuTriggerApi => ({ open, toggle: () => setOpen(!open), aria: props })
  return (
    <DropdownMenu open={open} onOpenChange={(v) => setOpen(v)}>
      {typeof children === 'function' ? (
        <DropdownMenuTrigger render={(props) => children(api(props)) as ReactElement} />
      ) : (
        <DropdownMenuTrigger render={children as ReactElement} />
      )}
      <DropdownMenuContent side={side} align={align} style={{ width }} className={cn('w-auto min-w-40 max-w-75 font-sans text-fg')}>
        {groups.map((g, gi) =>
          g.header ? (
            <DropdownMenuGroup key={g.header.key}>
              <DropdownMenuLabel className="px-2 pt-1.5 pb-0.5 text-200 font-semibold text-fg-3">{g.header.label}</DropdownMenuLabel>
              {g.items.map(renderItem)}
            </DropdownMenuGroup>
          ) : (
            <Fragment key={'g' + gi}>{g.items.map(renderItem)}</Fragment>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
