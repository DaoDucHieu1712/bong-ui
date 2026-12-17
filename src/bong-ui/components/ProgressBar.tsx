import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export interface ProgressBarProps {
  /** 0..max; bỏ trống = indeterminate */
  value?: number | null
  max?: number
  thickness?: 'medium' | 'large'
  color?: 'brand' | 'success' | 'warning' | 'error'
  shape?: 'rounded' | 'square'
  label?: string
  showValue?: boolean
  className?: string
}
// class viết đầy đủ (Tailwind chỉ sinh class xuất hiện nguyên văn trong mã)
const BAR = {
  brand: '[&_[data-slot=progress-indicator]]:bg-brand',
  success: '[&_[data-slot=progress-indicator]]:bg-success',
  warning: '[&_[data-slot=progress-indicator]]:bg-orange',
  error: '[&_[data-slot=progress-indicator]]:bg-danger',
}

/** BongProgressBar = shadcn `Progress` (Base UI: role progressbar, aria-valuenow / text) + nhãn, % và trạng thái không xác định */
export function BongProgressBar({ value = null, max = 1, thickness = 'medium', color = 'brand', shape = 'rounded', label, showValue, className }: ProgressBarProps) {
  const pct = value === null ? null : Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={cn('flex flex-col gap-1 font-sans', className)}>
      {(label || showValue) && (
        <div className="flex justify-between text-200 text-fg-2">
          <span>{label}</span>
          {showValue && pct !== null && <span className="tabular-nums">{Math.round(pct)}%</span>}
        </div>
      )}
      <Progress
        value={pct}
        aria-label={label}
        className={cn(
          'gap-0',
          '[&_[data-slot=progress-track]]:bg-surface-4',
          thickness === 'large' ? '[&_[data-slot=progress-track]]:h-1' : '[&_[data-slot=progress-track]]:h-0.5',
          shape === 'square' && '[&_[data-slot=progress-track]]:rounded-none',
          pct === null ? '' : BAR[color],
          shape === 'rounded' && '[&_[data-slot=progress-indicator]]:rounded-full',
          '[&_[data-slot=progress-indicator]]:transition-[width] [&_[data-slot=progress-indicator]]:duration-300',
          // không xác định: vệt sáng chạy qua
          pct === null &&
            '[&_[data-slot=progress-indicator]]:w-1/3 [&_[data-slot=progress-indicator]]:animate-progress [&_[data-slot=progress-indicator]]:bg-linear-to-r [&_[data-slot=progress-indicator]]:from-transparent [&_[data-slot=progress-indicator]]:via-brand [&_[data-slot=progress-indicator]]:to-transparent',
        )}
      />
    </div>
  )
}
