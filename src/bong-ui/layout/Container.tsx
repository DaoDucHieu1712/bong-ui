import type { ElementType, HTMLAttributes, ReactNode } from 'react'
import { cn } from '../components/tv'
import { definedStyle, spacePx, useResponsive, type Responsive, type SpaceValue } from './tokens'

export const CONTAINER_WIDTH = { sm: 640, md: 960, lg: 1280, xl: 1600, full: undefined } as const

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  /** Bề rộng tối đa của vùng nội dung */
  size?: keyof typeof CONTAINER_WIDTH
  /** Lề trái/phải; mặc định thu nhỏ trên màn hẹp */
  padding?: Responsive<SpaceValue>
  /** Căn giữa (mặc định true) */
  centered?: boolean
  as?: ElementType
  children?: ReactNode
}

/** Giới hạn bề rộng đọc + lề hai bên — dùng cho trang form, báo cáo, tài liệu */
export function BongContainer({ size = 'lg', padding = { base: 'l', md: 'xxl', lg: 'xxxl' }, centered = true, as: Tag = 'div', className, style, children, ...rest }: ContainerProps) {
  const p = spacePx(useResponsive(padding))
  return (
    <Tag className={cn('box-border w-full', centered && 'mx-auto', className)} style={definedStyle({ maxWidth: CONTAINER_WIDTH[size], paddingInline: p, ...style })} {...rest}>
      {children}
    </Tag>
  )
}
