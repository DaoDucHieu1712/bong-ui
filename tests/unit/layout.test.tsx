import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BongGrid, BongGridItem, BongSplitPane, BongStack, BongToolbar, breakpointOf, definedStyle, resolveResponsive, spacePx } from '../../src/bong-ui'

describe('token bố cục', () => {
  it('breakpointOf', () => {
    expect([320, 640, 1023, 1024, 1366, 2000].map(breakpointOf)).toEqual(['base', 'sm', 'sm', 'md', 'lg', 'xl'])
  })
  it('resolveResponsive lấy mốc gần nhất ≤ hiện tại', () => {
    const v = { base: 1, md: 3 }
    expect(resolveResponsive(v, 'base')).toBe(1)
    expect(resolveResponsive(v, 'sm')).toBe(1)
    expect(resolveResponsive(v, 'xl')).toBe(3)
    expect(resolveResponsive(5, 'lg')).toBe(5)
    expect(resolveResponsive({ lg: 'x' }, 'md')).toBeUndefined()
  })
  it('spacePx + definedStyle', () => {
    expect([spacePx('s'), spacePx('xxl'), spacePx(7), spacePx(undefined)]).toEqual([8, 24, 7, undefined])
    expect(definedStyle({ gap: 8, rowGap: undefined })).toEqual({ gap: 8 })
  })
})

describe('Stack / Grid', () => {
  it('Stack: hướng, gap token, divider', () => {
    const { container } = render(<BongStack direction="horizontal" gap="l" divider><span>a</span><span>b</span><span>c</span></BongStack>)
    const el = container.firstElementChild as HTMLElement
    expect(el.style.flexDirection).toBe('row')
    expect(el.style.gap).toBe('16px')
    expect(el.querySelectorAll('[role=separator]').length).toBe(2)
  })
  it('Grid: gap không bị rowGap rỗng xoá; minItemWidth; span', () => {
    const { container } = render(<BongGrid columns={3} gap="m"><BongGridItem span={2}>x</BongGridItem><BongGridItem span="full">y</BongGridItem></BongGrid>)
    const g = container.firstElementChild as HTMLElement
    expect(g.style.gap).toBe('12px')
    expect(g.style.gridTemplateColumns).toMatch(/^repeat\(3, minmax\(0(px)?, 1fr\)\)$/)
    expect((g.children[0] as HTMLElement).style.gridColumn).toBe('span 2')
    expect((g.children[1] as HTMLElement).style.gridColumn).toBe('1 / -1')
    const { container: c2 } = render(<BongGrid minItemWidth={200} />)
    expect((c2.firstElementChild as HTMLElement).style.gridTemplateColumns).toContain('auto-fill')
  })
})

describe('SplitPane bàn phím', () => {
  it('← → Shift Home Enter', () => {
    render(<BongSplitPane defaultSize={300} min={100} collapsible><div>a</div><div>b</div></BongSplitPane>)
    const sep = screen.getByRole('separator')
    expect(sep.getAttribute('aria-valuenow')).toBe('300')
    fireEvent.keyDown(sep, { key: 'ArrowRight' })
    expect(sep.getAttribute('aria-valuenow')).toBe('316')
    fireEvent.keyDown(sep, { key: 'ArrowLeft', shiftKey: true })
    expect(sep.getAttribute('aria-valuenow')).toBe('252')
    fireEvent.keyDown(sep, { key: 'Home' })
    expect(sep.getAttribute('aria-valuenow')).toBe('100')
    fireEvent.keyDown(sep, { key: 'Enter' })
    expect(sep.getAttribute('aria-valuenow')).toBe('0')
    fireEvent.keyDown(sep, { key: 'Enter' })
    expect(sep.getAttribute('aria-valuenow')).toBe('100')
  })
})

describe('Toolbar', () => {
  it('role + nhãn', () => {
    render(<BongToolbar label="Lệnh"><button>A</button><button>B</button></BongToolbar>)
    expect(screen.getByRole('toolbar', { name: 'Lệnh' })).toBeTruthy()
  })
})
