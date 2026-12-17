import { BongButton, type ButtonProps } from './Button'
import { cn } from './tv'

export interface ToggleButtonProps extends Omit<ButtonProps, 'onChange'> {
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
  /** Icon khi đang bật (vd. 'star' đặc) */
  pressedIcon?: string
}

/** Nút bật / tắt (aria-pressed): ghim, đánh dấu sao, bật chế độ xem… */
export function BongToggleButton({ pressed, onPressedChange, pressedIcon, icon, appearance = 'secondary', className, onClick, ...rest }: ToggleButtonProps) {
  return (
    <BongButton
      {...rest}
      aria-pressed={pressed}
      appearance={appearance}
      icon={pressed && pressedIcon ? pressedIcon : icon}
      onClick={(e) => (onClick?.(e), onPressedChange(!pressed))}
      className={cn(
        pressed && appearance !== 'primary' && 'border-brand bg-brand-subtle text-brand-fg enabled:hover:bg-brand-subtle-2',
        pressed && appearance === 'primary' && 'bg-brand-pressed',
        className,
      )}
    />
  )
}
