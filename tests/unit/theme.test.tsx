import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BongDialog, BongInput, BongPagination, BongProvider, cn, validateSync } from '../../src/bong-ui'

describe('tailwind-merge', () => {
  it('nhận token mới (ctl, màu)', () => {
    expect(cn('h-ctl-md px-3', 'h-10')).toBe('px-3 h-10')
    expect(cn('min-h-ctl-md', 'min-h-12')).toBe('min-h-12')
    expect(cn('text-fg-on-brand', 'text-fg')).toBe('text-fg')
  })
})

describe('BongProvider', () => {
  it('mặc định tiếng Việt khi không có Provider', () => {
    render(<BongPagination page={2} pageSize={10} total={50} />)
    expect(screen.getByRole('navigation', { name: 'Phân trang' })).toBeTruthy()
  })
  it('đổi ngôn ngữ chuỗi giao diện + ghi đè từng chuỗi', () => {
    render(
      <BongProvider locale="en-US" messages={{ nextPage: 'Forward' }}>
        <BongPagination page={2} pageSize={10} total={50} />
        <BongInput value="x" clearable aria-label="ô" />
      </BongProvider>,
    )
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Forward' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Clear' })).toBeTruthy()
  })
  it('scope document: gắn theme / mật độ / hướng chữ lên <html>, gỡ khi unmount', () => {
    const { unmount } = render(<BongProvider theme="dark" density="compact" dir="rtl" locale="en-US"><span /></BongProvider>)
    const html = document.documentElement
    expect([html.dataset.bongTheme, html.dataset.bongDensity, html.dir, html.lang]).toEqual(['dark', 'compact', 'rtl', 'en-US'])
    unmount()
    expect(html.dataset.bongTheme).toBeUndefined()
  })
  it('scope local: popup gắn vào vùng Provider để nhận theme', () => {
    const { container } = render(
      <BongProvider scope="local" theme="dark">
        <BongDialog open title="Xem trước"><p>Nội dung</p></BongDialog>
      </BongProvider>,
    )
    const zone = container.querySelector('[data-bong-theme="dark"]')!
    expect(zone).toBeTruthy()
    expect(zone.querySelector('[data-bong-portal] [role=dialog]')).toBeTruthy()
    expect(document.documentElement.dataset.bongTheme).toBeUndefined()
  })
  it('thông báo quy tắc theo ngôn ngữ', () => {
    expect(validateSync('', [{ type: 'required' }], {}, 'Email', 'en-US')).toBe('Email is required')
    expect(validateSync('x', [{ type: 'email' }], {}, 'Email', 'vi-VN')).toBe('Email không hợp lệ')
  })
})
