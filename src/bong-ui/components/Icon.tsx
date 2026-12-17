import type * as React from 'react'
import type { SVGProps } from 'react'
import { ICONS, type IconName } from './icons'

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName | (string & {})
  size?: number | string
  strokeWidth?: number
  /** Có label → role="img"; không → aria-hidden */
  label?: string
}

export function BongIcon({ name, size = 20, strokeWidth = 1.5, label, className, style, ...rest }: IconProps) {
  const px = typeof size === 'number' ? `${size}px` : size
  return (
    <svg
      // kích thước qua class size-(--bong-icon): không bị quy tắc [&_svg:not([class*='size-'])] của shadcn ghi đè,
      // nhưng vẫn nhường cho quy tắc cha cụ thể hơn ([&>svg]:size-3)
      className={`inline-block size-(--bong-icon) shrink-0 align-middle ${className ?? ''}`}
      style={{ '--bong-icon': px, ...style } as React.CSSProperties}
      viewBox="0 0 24 24"
      width={px}
      height={px}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: (ICONS as Record<string, string>)[name] ?? '' }}
      {...rest}
    />
  )
}
