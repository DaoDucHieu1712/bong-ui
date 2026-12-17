import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Button as UIButton } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { BongIcon } from './Icon'
import { BongSpinner } from './Spinner'

/**
 * BongButton = shadcn `Button` (src/components/ui/button.tsx, Base UI) + API quen thuộc của BongUI.
 * Giao diện nằm ở ui/button (style "fluent"); ở đây chỉ ánh xạ appearance / size và thêm icon, loading, block.
 */
const VARIANT = {
  secondary: { variant: 'outline', extra: '' },
  primary: { variant: 'default', extra: '' },
  outline: { variant: 'outline', extra: 'bg-transparent hover:bg-transparent hover:text-brand-fg active:bg-transparent active:text-brand-pressed' },
  subtle: { variant: 'ghost', extra: 'hover:text-brand-fg' },
  transparent: { variant: 'ghost', extra: 'text-fg-2 hover:bg-transparent hover:text-brand-fg active:bg-transparent active:text-brand-pressed' },
  danger: { variant: 'destructive', extra: '' },
} as const
const SIZE = { small: ['sm', 'icon-sm', 'min-w-16'], medium: ['default', 'icon', 'min-w-24'], large: ['lg', 'icon-lg', 'min-w-24'] } as const

/** Kiểu đã giải (cho phần tử không phải <button>, vd. <a> trông như nút) */
export function buttonClass(appearance: keyof typeof VARIANT = 'secondary', size: keyof typeof SIZE = 'medium', className?: string) {
  return cn(VARIANT[appearance].extra, SIZE[size][2], className)
}

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  appearance?: keyof typeof VARIANT
  size?: keyof typeof SIZE
  shape?: 'rounded' | 'circular' | 'square'
  icon?: string
  iconPosition?: 'before' | 'after'
  loading?: boolean
  block?: boolean
  children?: ReactNode
  ref?: Ref<HTMLButtonElement>
}

export function BongButton({
  appearance = 'secondary', size = 'medium', shape = 'rounded', icon, iconPosition = 'before',
  loading = false, block = false, disabled, type = 'button', className, children, ...rest
}: ButtonProps) {
  const iconOnly = !!icon && (children == null || children === false)
  const iconSize = size === 'small' ? 16 : size === 'large' ? 24 : 20
  const v = VARIANT[appearance] ?? VARIANT.secondary
  const [sz, iconSz, minW] = SIZE[size] ?? SIZE.medium
  return (
    <UIButton
      type={type}
      variant={v.variant}
      size={iconOnly ? iconSz : sz}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'font-sans',
        v.extra,
        !iconOnly && minW,
        shape === 'circular' && 'rounded-full',
        shape === 'square' && 'rounded-none',
        block && 'flex w-full',
        loading ? 'cursor-progress disabled:opacity-100' : 'disabled:cursor-not-allowed disabled:opacity-100 disabled:border-stroke-disabled disabled:bg-disabled disabled:text-fg-disabled',
        !loading && (appearance === 'subtle' || appearance === 'transparent') && 'disabled:border-transparent disabled:bg-transparent',
        className,
      )}
      {...(rest as object)}
    >
      {loading ? (
        <BongSpinner size="tiny" inverted={appearance === 'primary' || appearance === 'danger'} />
      ) : (
        icon && iconPosition === 'before' && <BongIcon name={icon} size={iconSize} />
      )}
      {!iconOnly && <span className="inline-flex items-center">{children}</span>}
      {icon && iconPosition === 'after' && !loading && <BongIcon name={icon} size={iconSize} />}
    </UIButton>
  )
}
