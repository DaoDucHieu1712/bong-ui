import { useT } from '../provider/BongProvider'
import { cx } from '../hooks'

export interface SpinnerProps {
  size?: 'tiny' | 'extra-small' | 'small' | 'medium' | 'large' | 'huge'
  label?: string
  labelPosition?: 'after' | 'below'
  inverted?: boolean
  className?: string
}
const PX = { tiny: 16, 'extra-small': 20, small: 24, medium: 32, large: 40, huge: 56 } as const

export function BongSpinner({ size = 'medium', label, labelPosition = 'after', inverted, className }: SpinnerProps) {
  const tr = useT()
  const px = PX[size]
  const t = px <= 20 ? 2 : px <= 32 ? 3 : 4
  return (
    <span role="progressbar" aria-label={label || tr('loadingShort')} className={cx('inline-flex items-center gap-2', labelPosition === 'below' && 'flex-col', className)}>
      <span
        className={cx('box-border animate-spin rounded-full border-solid', inverted ? 'border-white/35 border-t-white' : 'border-stroke-2 border-t-brand')}
        style={{ width: px, height: px, borderWidth: t, animationDuration: '1s' }}
      />
      {label && <span className={cx('text-300', inverted ? 'text-fg-inverted' : 'text-fg')}>{label}</span>}
    </span>
  )
}
