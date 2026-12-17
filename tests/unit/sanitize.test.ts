import { describe, expect, it } from 'vitest'
import { htmlToText, safeHref, sanitizeHtml } from '../../src/bong-ui/core/sanitize'
import { diffObjects, diffWords, mentionIds, mentionQuery, parseMentions, plainText } from '../../src/bong-ui/collab/text'
import { commandScore } from '../../src/bong-ui/components/CommandPalette'

describe('sanitizeHtml', () => {
  it('bỏ script / handler / javascript:', () => {
    const out = sanitizeHtml('<p onclick="x()">Hi<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">bad</a><a href="https://a.vn">ok</a></p>')
    expect(out).not.toMatch(/script|onerror|onclick|javascript|<img/i)
    expect(out).toContain('bad')
    expect(out).toContain('<a href="https://a.vn" target="_blank" rel="noopener noreferrer nofollow">ok</a>')
  })
  it('đổi b/i/div, bóc span, bỏ style', () => {
    expect(sanitizeHtml('<div><b>a</b> <i>b</i> <span style="color:red">c</span></div>')).toBe('<p><strong>a</strong> <em>b</em> c</p>')
    expect(sanitizeHtml('<style>p{}</style><iframe src="x"></iframe>z')).toBe('z')
  })
  it('href có ký tự ẩn', () => {
    expect(safeHref('java\tscript:alert(1)')).toBeNull()
    expect(safeHref(' mailto:a@b.vn')).toBe('mailto:a@b.vn')
  })
  it('htmlToText', () => expect(htmlToText('<p>a</p><ul><li>b</li></ul>')).toBe('a\nb'))
})

describe('mention', () => {
  const t = 'Nhờ @[Lê Hoàng Cường](u3) và @[An](u1), cc @[An](u1)'
  it('parse / ids / plain', () => {
    expect(mentionIds(t)).toEqual(['u3', 'u1'])
    expect(plainText(t)).toBe('Nhờ @Lê Hoàng Cường và @An, cc @An')
    expect(parseMentions(t).filter((p) => p.type === 'mention')).toHaveLength(3)
  })
  it('query trước con trỏ', () => {
    expect(mentionQuery('hi @cườ', 7)).toEqual({ start: 3, query: 'cườ' })
    expect(mentionQuery('email a@b', 9)).toBeNull()
  })
})

describe('diff', () => {
  it('diffObjects bỏ qua rỗng ≈ null, so Date theo giá trị', () => {
    const d = diffObjects({ a: '', b: new Date(2026, 0, 1), c: 1 }, { a: null, b: new Date(2026, 0, 1), c: 2 }, { c: 'C' })
    expect(d).toEqual([{ field: 'c', label: 'C', from: 1, to: 2 }])
  })
  it('diffWords', () => {
    const w = diffWords('ba khoản vay lớn', 'ba khoản vay rất lớn')
    expect(w.filter((x) => x.type === 'add').map((x) => x.text.trim())).toEqual(['rất'])
    expect(w.some((x) => x.type === 'del')).toBe(false)
  })
})

describe('commandScore', () => {
  it('không dấu, đầu từ > chứa > mờ', () => {
    expect(commandScore('Sổ đăng ký rủi ro', 'so dang')).toBe(100)
    expect(commandScore('Sổ đăng ký rủi ro', 'rui')).toBe(80)
    expect(commandScore('Sổ đăng ký rủi ro', 'sdk')).toBe(20)
    expect(commandScore('Sổ đăng ký rủi ro', 'xyz')).toBe(0)
  })
})
