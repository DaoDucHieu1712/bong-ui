import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { BongDescriptions, BongInlineEdit, BongKbd, BongQRCode, BongTimeline, BongTransfer, encodeQr, qrToSvg } from '../../src/bong-ui'

describe('QR', () => {
  it('chọn phiên bản theo độ dài và mức sửa lỗi', () => {
    expect(encodeQr('hello', { ecc: 'L', boostEcc: false }).version).toBe(1)
    expect(encodeQr('x'.repeat(100), { ecc: 'M' }).version).toBe(6)
    const q = encodeQr('https://example.com', { ecc: 'M' })
    expect(q.size).toBe(q.version * 4 + 17)
    expect(q.modules.length).toBe(q.size)
    // 3 ô định vị: góc trên trái là khung 7×7 tối viền
    expect(q.modules[0].slice(0, 7).every(Boolean)).toBe(true)
    expect(q.modules[1][1]).toBe(false)
    expect(q.modules[3][3]).toBe(true)
  })
  it('báo lỗi khi dữ liệu quá dài', () => {
    expect(() => encodeQr('x'.repeat(4000), { ecc: 'H' })).toThrow(RangeError)
  })
  it('SVG + component có nhãn', () => {
    expect(qrToSvg('abc')).toMatch(/^<svg[^>]+viewBox="0 0 29 29"/)
    render(<BongQRCode value="abc" />)
    expect(screen.getByRole('img', { name: 'Mã QR: abc' })).toBeTruthy()
  })
})

describe('InlineEdit', () => {
  it('sửa, kiểm tra, lưu và huỷ', async () => {
    const user = userEvent.setup()
    const save = vi.fn()
    function T() {
      const [v, setV] = useState('Cũ')
      return <BongInlineEdit label="Tên" value={v} validate={(x) => (x.length < 2 ? 'Quá ngắn' : null)} onSave={(x) => (save(x), setV(x))} />
    }
    render(<T />)
    await user.click(screen.getByRole('button', { name: /^Tên: Cũ/ }))
    const input = screen.getByRole('textbox', { name: 'Tên' })
    await user.clear(input)
    await user.type(input, 'A{Enter}')
    expect(screen.getByRole('alert').textContent).toContain('Quá ngắn')
    await user.type(input, 'nh{Enter}')
    await act(async () => {})
    expect(save).toHaveBeenCalledWith('Anh')
    expect(screen.getByRole('button', { name: /^Tên: Anh/ })).toBeTruthy()
    screen.getByRole('button', { name: /^Tên: Anh/ }).focus()
    await user.keyboard('{F2}')
    await user.type(screen.getByRole('textbox', { name: 'Tên' }), 'xyz{Escape}')
    expect(screen.getByRole('button', { name: /^Tên: Anh/ })).toBeTruthy()
  })
})

describe('Transfer', () => {
  it('chuyển mục đã chọn và nhấp đúp', async () => {
    const user = userEvent.setup()
    function T() {
      const [v, setV] = useState<string[]>([])
      return (
        <>
          <BongTransfer items={[{ key: 'a', label: 'Alpha' }, { key: 'b', label: 'Beta' }, { key: 'c', label: 'Gamma', disabled: true }]} value={v} onChange={setV} searchable={false} />
          <output>{v.join(',')}</output>
        </>
      )
    }
    const { container } = render(<T />)
    const right = screen.getByRole('button', { name: 'Chuyển mục đã chọn sang phải' })
    expect((right as HTMLButtonElement).disabled).toBe(true)
    await user.click(screen.getByRole('checkbox', { name: 'Alpha' }))
    await user.click(right)
    expect(container.querySelector('output')!.textContent).toBe('a')
    fireEvent.doubleClick(screen.getByRole('checkbox', { name: 'Beta' }).closest('li')!)
    expect(container.querySelector('output')!.textContent).toBe('a,b')
    await user.click(screen.getByRole('button', { name: 'Chuyển tất cả sang trái' }))
    expect(container.querySelector('output')!.textContent).toBe('')
  })
})

describe('hiển thị', () => {
  it('Descriptions dùng dl / dt / dd, giá trị rỗng là —', () => {
    const { container } = render(<BongDescriptions items={[{ label: 'Mã', value: 'X1' }, { label: 'Ghi chú', value: null }]} />)
    expect(container.querySelectorAll('dt').length).toBe(2)
    expect(container.querySelectorAll('dd')[1].textContent).toBe('—')
  })
  it('Timeline: ol + aria-current cho mốc đang diễn ra', () => {
    const { container } = render(<BongTimeline items={[{ title: 'A' }, { title: 'B', active: true }]} pending="C" />)
    expect(container.querySelector('ol')!.children.length).toBe(3)
    expect(container.querySelector('[aria-current=step]')!.textContent).toContain('B')
  })
  it('Kbd tách tổ hợp phím', () => {
    const { container } = render(<BongKbd keys="Ctrl+Shift+K" />)
    expect([...container.querySelectorAll('kbd')].map((k) => k.textContent)).toEqual(['Ctrl', 'Shift', 'K'])
  })
})
