import userEvent from '@testing-library/user-event'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { BongCheckbox, BongInput, BongPagination, BongSelect, BongSpinButton, BongSwitch, BongTabs, cn, pageItems, toast, useToasts } from '../../src/bong-ui'

describe('tv / cn', () => {
  it('giữ token chữ tuỳ biến khi merge', () => {
    expect(cn('text-300 text-fg', 'text-brand')).toBe('text-300 text-brand')
    expect(cn('shadow-4', 'shadow-16')).toBe('shadow-16')
  })
})

describe('BongInput', () => {
  it('controlled + clearable', () => {
    function T() {
      const [v, setV] = useState('abc')
      return <BongInput value={v} onChange={setV} clearable aria-label="ô" />
    }
    render(<T />)
    const input = screen.getByLabelText('ô') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'xyz' } })
    expect(input.value).toBe('xyz')
    fireEvent.click(screen.getByRole('button', { name: /xoá/i }))
    expect(input.value).toBe('')
  })
})

describe('BongCheckbox / BongSwitch', () => {
  it('onChange nhận giá trị mới', () => {
    const cb = vi.fn()
    const sw = vi.fn()
    render(<><BongCheckbox checked={false} onChange={cb} label="Đồng ý" /><BongSwitch checked onChange={sw} label="Thông báo" /></>)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Đồng ý' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Thông báo' }))
    expect(cb.mock.calls[0][0]).toBe(true)
    expect(sw.mock.calls[0][0]).toBe(false)
  })
})

describe('BongTabs', () => {
  it('phím mũi tên chuyển tab', async () => {
    function T() {
      const [v, setV] = useState('a')
      return <BongTabs value={v} onChange={setV} tabs={[{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }]} />
    }
    render(<T />)
    const a = screen.getByRole('tab', { name: 'A' })
    a.focus()
    // Base UI chuyển focus + kích hoạt tab qua sự kiện bàn phím thật
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() => expect(screen.getByRole('tab', { name: 'B' }).getAttribute('aria-selected')).toBe('true'))
  })
})

describe('Pagination', () => {
  it('pageItems có dấu …', () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3])
    const items = pageItems(10, 20)
    expect(items[0]).toBe(1)
    expect(items.at(-1)).toBe(20)
    expect(items.filter((x) => typeof x !== 'number').length).toBe(2)
  })
  it('bấm trang gọi onChange', () => {
    const fn = vi.fn()
    render(<BongPagination page={1} pageSize={10} total={100} onChange={fn} />)
    fireEvent.click(screen.getByRole('button', { name: '2' }))
    expect(fn).toHaveBeenCalledWith(2, 10)
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }))
    expect(fn).toHaveBeenLastCalledWith(2, 10)
  })
})

describe('toast store', () => {
  it('show / dismiss', () => {
    let list: ReturnType<typeof useToasts> = []
    function T() {
      list = useToasts()
      return null
    }
    render(<T />)
    let id = 0
    act(() => { id = toast.success('Đã lưu', 'ok') as number })
    expect(list.length).toBe(1)
    act(() => toast.dismiss(id))
    expect(list.length).toBe(0)
  })
})

describe('BongSelect inlineLabel', () => {
  it('nhãn trong ô được đọc cùng giá trị', () => {
    render(<BongSelect inlineLabel="Cách thức" fit value="all" options={[{ label: 'Tất cả', value: 'all' }]} />)
    const cb = screen.getByRole('combobox')
    expect(cb.textContent).toContain('Cách thức:')
    expect(cb.textContent).toContain('Tất cả')
    const ids = cb.getAttribute('aria-labelledby')!.split(' ')
    expect(ids.map((i) => document.getElementById(i)?.textContent).join(' ')).toBe('Cách thức: Tất cả')
    expect(cb.className).toContain('w-auto')
  })
})

describe('BongSpinButton controls', () => {
  const Spin = (p: { controls: 'boxed' | 'split' }) => {
    const [v, setV] = useState<number | null>(1)
    return <BongSpinButton controls={p.controls} value={v} onChange={setV} min={0} max={2} aria-label="Số" />
  }
  it.each(['boxed', 'split'] as const)('%s: nút tăng/giảm và chặn min/max', (controls) => {
    render(<Spin controls={controls} />)
    const input = screen.getByRole('spinbutton')
    const up = screen.getByRole('button', { name: 'Tăng' })
    const down = screen.getByRole('button', { name: 'Giảm' })
    fireEvent.pointerDown(up, { button: 0 }); fireEvent.pointerUp(up)
    expect((input as HTMLInputElement).value).toBe('2')
    expect((up as HTMLButtonElement).disabled).toBe(true)
    fireEvent.keyDown(input, { key: 'Home' })
    expect((input as HTMLInputElement).value).toBe('0')
    expect((down as HTMLButtonElement).disabled).toBe(true)
  })
})
