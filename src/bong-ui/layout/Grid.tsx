import type { CSSProperties, ElementType, HTMLAttributes, ReactNode, Ref } from 'react'
import { cn } from '../components/tv'
import { definedStyle, spacePx, useResponsive, type Responsive, type SpaceValue } from './tokens'

export interface GridProps extends HTMLAttributes<HTMLElement> {
  /** Số cột hoặc grid-template-columns; responsive: `{ base: 1, md: 2, lg: 4 }` */
  columns?: Responsive<number | string>
  /** Tự chia cột: mỗi ô rộng tối thiểu X px, tự xuống dòng (bỏ qua `columns`) */
  minItemWidth?: number
  gap?: Responsive<SpaceValue>
  rowGap?: Responsive<SpaceValue>
  columnGap?: Responsive<SpaceValue>
  align?: 'start' | 'center' | 'end' | 'stretch'
  /** Lấp chỗ trống khi các ô span khác nhau */
  dense?: boolean
  as?: ElementType
  ref?: Ref<HTMLElement>
  children?: ReactNode
}

const template = (c: number | string | undefined) => (c === undefined ? undefined : typeof c === 'number' ? `repeat(${c}, minmax(0, 1fr))` : c)

/** Lưới 2 chiều: số cột cố định / responsive / tự chia theo bề rộng tối thiểu */
export function BongGrid({ columns = 12, minItemWidth, gap = 'l', rowGap, columnGap, align, dense, as: Tag = 'div', className, style, children, ...rest }: GridProps) {
  const cols = useResponsive(columns)
  const g = spacePx(useResponsive(gap))
  const rg = spacePx(useResponsive(rowGap))
  const cg = spacePx(useResponsive(columnGap))
  const css: CSSProperties = {
    gridTemplateColumns: minItemWidth ? `repeat(auto-fill, minmax(min(100%, ${minItemWidth}px), 1fr))` : template(cols),
    gap: g,
    rowGap: rg,
    columnGap: cg,
    alignItems: align,
    gridAutoFlow: dense ? 'row dense' : undefined,
    ...style,
  }
  return (
    <Tag data-bong-grid="" className={cn('grid min-w-0 box-border', className)} style={definedStyle(css)} {...rest}>
      {children}
    </Tag>
  )
}

export interface GridItemProps extends HTMLAttributes<HTMLElement> {
  /** Số cột chiếm; 'full' = cả hàng; responsive */
  span?: Responsive<number | 'full'>
  rowSpan?: Responsive<number>
  /** Cột bắt đầu (1-based) */
  start?: Responsive<number>
  as?: ElementType
  children?: ReactNode
}

export function BongGridItem({ span, rowSpan, start, as: Tag = 'div', className, style, children, ...rest }: GridItemProps) {
  const s = useResponsive(span)
  const r = useResponsive(rowSpan)
  const st = useResponsive(start)
  const css: CSSProperties = {
    gridColumn: s === 'full' ? '1 / -1' : s ? `${st ? `${st} / ` : ''}span ${s}` : st ? `${st}` : undefined,
    gridRow: r ? `span ${r}` : undefined,
    ...style,
  }
  return (
    <Tag className={cn('min-w-0', className)} style={definedStyle(css)} {...rest}>
      {children}
    </Tag>
  )
}
