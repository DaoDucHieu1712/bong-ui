import { describe, expect, it } from 'vitest'
import * as F from '../../src/bong-ui/core/inputFormat'

describe('số / tiền', () => {
  it('dấu phân tách vi-VN', () => expect(F.separators('vi-VN')).toEqual({ group: '.', decimal: ',' }))
  it('định dạng khi gõ', () => {
    expect(F.formatTyping('1234567')).toBe('1.234.567')
    expect(F.formatTyping('1.234,567', { decimals: 2 })).toBe('1.234,56')
    expect(F.formatTyping('12,', { decimals: 2 })).toBe('12,')
    expect(F.formatTyping('-0012')).toBe('-12')
    expect(F.formatTyping('-5', { allowNegative: false })).toBe('5')
  })
  it('đọc số, hậu tố k / tr / tỷ', () => {
    expect(F.parseNumber('12.500.000')).toBe(12_500_000)
    expect(F.parseNumber('5tr')).toBe(5_000_000)
    expect(F.parseNumber('1,5 tỷ')).toBe(1_500_000_000)
    expect(F.parseNumber('200k')).toBe(200_000)
    expect(F.parseNumber('12,5%')).toBe(12.5)
    expect(F.parseNumber('')).toBeNull()
    expect(F.parseNumber('abc')).toBeNaN()
  })
  it('giữ con trỏ sau khi chèn dấu nhóm', () => {
    expect(F.caretAfterFormat('1234', 4, '1.234')).toBe(5)
    expect(F.caretAfterFormat('1.2345', 3, '12.345')).toBe(2)
  })
  it('đọc số tiền dễ hiểu', () => {
    expect(F.readableVND(12_500_000_000)).toBe('12,5 tỷ')
    expect(F.readableVND(3_200_000)).toBe('3,2 triệu')
  })
})

describe('mặt nạ', () => {
  it('SĐT / CCCD / MST / biển số', () => {
    expect(F.applyMask('0912345678', F.MASKS.phoneVN)).toBe('0912 345 678')
    expect(F.applyMask('0912', F.MASKS.phoneVN)).toBe('0912')
    expect(F.applyMask('09123', F.MASKS.phoneVN)).toBe('0912 3')
    expect(F.unmask('091-234 5678xyz99', F.MASKS.phoneVN)).toBe('0912345678')
    expect(F.applyMask(F.unmask('0123456789123', F.MASKS.taxCode), F.MASKS.taxCode)).toBe('0123456789-123')
    expect(F.applyMask(F.unmask('30a12345', F.MASKS.plateVN), F.MASKS.plateVN)).toBe('30A-123.45')
    expect(F.maskSlots(F.MASKS.cccd)).toBe(12)
  })
  it('con trỏ theo số ký tự thô', () => {
    expect(F.caretForRaw('0912 345 678', F.MASKS.phoneVN, 5)).toBe(6)
    expect(F.caretForRaw('0912 345 678', F.MASKS.phoneVN, 4)).toBe(4)
  })
})

describe('giờ', () => {
  it('đọc nhiều kiểu gõ', () => {
    expect(['930', '9:30', '9h30', '0930', '21', '9pm', '9h', '12am', '7.5'].map(F.parseTime)).toEqual(['09:30', '09:30', '09:30', '09:30', '21:00', '21:00', '09:00', '00:00', '07:05'])
    expect(F.parseTime('25:00')).toBeNull()
    expect(F.parseTime('9:75')).toBeNull()
    expect(F.parseTime('abc')).toBeNull()
  })
})

describe('mật khẩu', () => {
  it('độ mạnh', () => {
    expect(F.passwordStrength('')).toBe(0)
    expect(F.passwordStrength('abc')).toBe(1)
    expect(F.passwordStrength('123456789')).toBe(1)
    expect(F.passwordStrength('Abcdefg1')).toBe(3)
    expect(F.passwordStrength('Abcdefg1!xyz')).toBe(4)
  })
})

describe('màu', () => {
  it('hex ⇄ hsv', () => {
    expect(F.normalizeHex('0F6')).toBe('#00ff66')
    expect(F.normalizeHex('xyz')).toBeNull()
    expect(F.hsvToHex(F.hexToHsv('#0f6cbd'))).toBe('#0f6cbd')
    expect(F.hexToHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 })
  })
  it('độ tương phản', () => {
    expect(F.contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
  })
})

describe('gõ tắt từng ký tự', () => {
  it('hậu tố dở / đủ', () => {
    expect(F.scaleSuffix('5t')).toEqual({ base: '5', suffix: 't', complete: false })
    expect(F.scaleSuffix('5tr')?.complete).toBe(true)
    expect(F.scaleSuffix('1,5tỷ')).toEqual({ base: '1,5', suffix: 'tỷ', complete: true })
    expect(F.scaleSuffix('200k')?.complete).toBe(true)
    expect(F.scaleSuffix('abc')).toBeNull()
  })
  it('con trỏ ở cuối giữ ở cuối; tính cả dấu thập phân', () => {
    expect(F.caretAfterFormat('2,', 2, '2,')).toBe(2)
    expect(F.caretAfterFormat('12,345', 3, '12,345')).toBe(3)
  })
})
