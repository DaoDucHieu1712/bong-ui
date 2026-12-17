/**
 * Lọc HTML theo danh sách cho phép (allowlist) — dùng cho ô soạn thảo và khi hiển thị lại nội dung người dùng nhập.
 * Thẻ ngoài danh sách bị “bóc” (giữ chữ bên trong); script/style/iframe… bị bỏ hẳn; chỉ giữ href an toàn trên <a>.
 * Vẫn PHẢI lọc lại ở server (vd. HtmlSanitizer cho .NET) — client không đáng tin.
 */
const ALLOWED = new Set(['P', 'BR', 'STRONG', 'EM', 'U', 'S', 'UL', 'OL', 'LI', 'A', 'BLOCKQUOTE', 'H3', 'H4', 'CODE', 'PRE'])
const RENAME: Record<string, string> = { B: 'STRONG', I: 'EM', STRIKE: 'S', DEL: 'S', H1: 'H3', H2: 'H3', H5: 'H4', H6: 'H4', DIV: 'P' }
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'MATH', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT', 'LINK', 'META', 'TITLE', 'HEAD'])
const SAFE_URL = /^(https?:|mailto:|tel:)/i

export function safeHref(href: string | null | undefined): string | null {
  if (!href) return null
  const h = href.trim().replace(/[\u0000-\u001f\u007f\s]+/g, '')
  return SAFE_URL.test(h) ? href.trim() : null
}

export function sanitizeHtml(html: string): string {
  if (typeof document === 'undefined') return html.replace(/<[^>]*>/g, '')
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const out = document.createElement('div')
  const walk = (src: Node, dst: Node) => {
    src.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) return void dst.appendChild(document.createTextNode(n.textContent ?? ''))
      if (n.nodeType !== Node.ELEMENT_NODE) return
      const el = n as Element
      const tag = RENAME[el.tagName] ?? el.tagName
      if (DROP.has(tag)) return
      if (!ALLOWED.has(tag)) return walk(el, dst) // bóc thẻ, giữ nội dung
      const c = document.createElement(tag)
      if (tag === 'A') {
        const href = safeHref(el.getAttribute('href'))
        if (!href) return walk(el, dst)
        c.setAttribute('href', href)
        c.setAttribute('target', '_blank')
        c.setAttribute('rel', 'noopener noreferrer nofollow')
      }
      walk(el, c)
      dst.appendChild(c)
    })
  }
  walk(doc.body, out)
  return out.innerHTML
}

/** Văn bản thuần (độ dài, tìm kiếm, thông báo) */
export function htmlToText(html: string): string {
  if (typeof document === 'undefined') return html.replace(/<[^>]*>/g, '')
  const d = new DOMParser().parseFromString(html, 'text/html')
  d.querySelectorAll('br').forEach((b) => b.replaceWith('\n'))
  d.querySelectorAll('p,li,h3,h4,blockquote').forEach((b) => b.append('\n'))
  return (d.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim()
}
