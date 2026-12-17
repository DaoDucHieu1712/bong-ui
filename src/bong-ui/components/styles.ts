import type { VariantProps } from 'tailwind-variants'
import { tv } from './tv'

/**
 * Khung control dùng chung: Input / Textarea / SpinButton / Select / DatePicker…
 * Viền mảnh + vạch brand 2px trượt ra khi focus (đặc trưng Fluent 2).
 */
export const controlStyles = tv({
  slots: {
    root: [
      'group/control relative inline-flex items-center gap-0.5 box-border w-full min-w-0',
      'bg-surface border border-stroke border-b-stroke-accessible rounded font-sans text-fg',
      'transition-[border-color] duration-100 ease-fluent',
      'hover:border-stroke-hover hover:border-b-fg-2 focus-within:border-b-transparent',
      // vạch nhấn dưới đáy
      "after:content-[''] after:absolute after:-inset-x-px after:-bottom-px after:h-0.5 after:rounded-b after:bg-brand",
      'after:scale-x-0 after:transition-transform after:duration-200 after:ease-decel after:pointer-events-none',
      'focus-within:after:scale-x-100',
    ],
    input: [
      'flex-1 min-w-0 self-stretch px-0.5 border-0 outline-0 bg-transparent [font:inherit] text-inherit',
      'placeholder:text-fg-4 disabled:cursor-not-allowed disabled:text-fg-disabled disabled:placeholder:text-fg-disabled',
    ],
    slot: 'inline-flex items-center shrink-0 text-fg-3',
    btn: [
      'inline-grid place-items-center size-6 p-0 border-0 rounded bg-transparent text-fg-3 cursor-pointer shrink-0',
      'hover:bg-hover hover:text-fg focus-visible:ring-fluent',
    ],
  },
  variants: {
    size: {
      small: { root: 'min-h-ctl-sm px-1 text-200' },
      medium: { root: 'min-h-ctl-md px-2.5 text-300' },
      large: { root: 'min-h-ctl-lg px-3 text-400' },
    },
    appearance: {
      outline: {},
      underline: { root: 'rounded-none border-transparent border-b-stroke-accessible bg-transparent after:rounded-none' },
      filled: { root: 'border-transparent bg-surface-3 hover:border-transparent' },
    },
    open: { true: { root: 'after:scale-x-100' } },
    invalid: { true: { root: 'border-danger border-b-danger hover:border-danger hover:border-b-danger after:bg-danger' } },
    disabled: {
      true: {
        root: 'bg-transparent border-stroke-disabled hover:border-stroke-disabled text-fg-disabled cursor-not-allowed after:hidden',
        slot: 'text-fg-disabled',
      },
    },
    readonly: { true: { root: 'bg-surface-2' } },
  },
  defaultVariants: { size: 'medium', appearance: 'outline' },
})
export type ControlVariants = VariantProps<typeof controlStyles>

/** Popup surface dùng chung: listbox của Select / Menu / Popover */
export const surfaceClass =
  'box-border bg-surface rounded-lg shadow-16 font-sans text-300 text-fg z-[var(--bong-z-popover)] animate-pop-in'

/** Một dòng lựa chọn trong listbox / menu */
export const optionStyles = tv({
  base: 'flex items-center gap-2 min-h-ctl-md px-2 py-1.5 box-border rounded text-fg cursor-pointer select-none hover:bg-hover active:bg-pressed',
  variants: {
    active: { true: 'bg-hover' },
    disabled: { true: 'text-fg-disabled cursor-not-allowed bg-transparent hover:bg-transparent active:bg-transparent' },
  },
})
