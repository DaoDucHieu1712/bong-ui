import { useT } from '../provider/BongProvider'
import { cx } from '../hooks'

export interface SkeletonProps {
  shape?: 'rectangle' | 'circle' | 'text'
  width?: string
  height?: string
  /** Số dòng khi shape = text */
  lines?: number
  animation?: 'wave' | 'pulse'
  className?: string
}

export function BongSkeleton({ shape = 'rectangle', width = '100%', height = '16px', lines = 3, animation = 'wave', className }: SkeletonProps) {
  const tr = useT()
  const base = cx(
    'block rounded bg-surface-4',
    animation === 'wave' ? 'animate-skeleton-wave bg-[linear-gradient(90deg,var(--bong-bg-4)_0%,var(--bong-skeleton-shine)_50%,var(--bong-bg-4)_100%)] bg-size-[300%_100%]' : 'animate-skeleton-pulse',
  )
  if (shape === 'text')
    return (
      <div className={cx('flex flex-col gap-2', className)} role="status" aria-busy="true" aria-label={tr('loadingShort')}>
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className={base} style={{ width: i === lines - 1 && lines > 1 ? '60%' : width, height: 12 }} />
        ))}
      </div>
    )
  return <span role="status" aria-busy="true" aria-label={tr('loadingShort')} className={cx(base, shape === 'circle' && 'rounded-full', className)} style={{ width, height: shape === 'circle' ? width : height }} />
}
