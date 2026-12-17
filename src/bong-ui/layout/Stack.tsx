import { Children, Fragment, isValidElement, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import { BongDivider } from '../components/Divider'
import { cn } from '../components/tv'
import { definedStyle, spacePx, useResponsive, type Responsive, type SpaceValue } from './tokens'

type Align = 'start' | 'center' | 'end' | 'stretch' | 'baseline'
type Justify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'
const ALIGN: Record<Align, string> = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', baseline: 'baseline' }
const JUSTIFY: Record<Justify, string> = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between', around: 'space-around', evenly: 'space-evenly' }

export interface StackProps extends Omit<HTMLAttributes<HTMLElement>, 'dir'> {
  /** Hướng xếp; responsive: `{ base: 'vertical', md: 'horizontal' }` */
  direction?: Responsive<'vertical' | 'horizontal'>
  /** Khoảng cách giữa các phần tử (tên token hoặc px) */
  gap?: Responsive<SpaceValue>
  align?: Responsive<Align>
  justify?: Responsive<Justify>
  wrap?: boolean
  /** Lề trong (token hoặc px) */
  padding?: Responsive<SpaceValue>
  /** Chèn Divider giữa các phần tử */
  divider?: boolean
  /** Chiếm hết chỗ còn lại trong flex cha */
  grow?: boolean
  inline?: boolean
  as?: ElementType
  ref?: Ref<HTMLElement>
  children?: ReactNode
}

/** Xếp phần tử theo một chiều với khoảng cách theo token — nền móng của mọi bố cục */
export function BongStack({ direction = 'vertical', gap = 'm', align, justify, wrap, padding, divider, grow, inline, as: Tag = 'div', className, style, children, ...rest }: StackProps) {
  const dir = useResponsive(direction) ?? 'vertical'
  const g = spacePx(useResponsive(gap))
  const p = spacePx(useResponsive(padding))
  const a = useResponsive(align)
  const j = useResponsive(justify)
  const horizontal = dir === 'horizontal'
  const items = divider ? Children.toArray(children) : null
  const css: CSSProperties = {
    flexDirection: horizontal ? 'row' : 'column',
    gap: g,
    padding: p,
    alignItems: a ? ALIGN[a] : undefined,
    justifyContent: j ? JUSTIFY[j] : undefined,
    flexWrap: wrap ? 'wrap' : undefined,
    ...style,
  }
  return (
    <Tag data-bong-stack={dir} className={cn(inline ? 'inline-flex' : 'flex', 'min-w-0 box-border', grow && 'flex-1', className)} style={definedStyle(css)} {...rest}>
      {items
        ? items.map((c, i) => (
            <Fragment key={isValidElement(c) && c.key != null ? c.key : i}>
              {i > 0 && <BongDivider vertical={horizontal} className={horizontal ? 'self-stretch' : undefined} />}
              {c}
            </Fragment>
          ))
        : children}
    </Tag>
  )
}

/** Xếp ngang, căn giữa theo chiều dọc, tự xuống dòng — cho nhóm nút, tag, filter */
export function BongInline({ gap = 's', align = 'center', wrap = true, ...rest }: Omit<StackProps, 'direction'>) {
  return <BongStack direction="horizontal" gap={gap} align={align} wrap={wrap} {...rest} />
}

/** Đẩy các phần tử sau về cuối (flex-1) */
export function BongSpacer({ size }: { size?: SpaceValue }) {
  return size === undefined ? <span aria-hidden className="flex-1" /> : <span aria-hidden className="shrink-0" style={{ width: spacePx(size), height: spacePx(size) }} />
}
