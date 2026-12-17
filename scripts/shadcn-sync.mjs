// Sinh src/components/ui/*.tsx từ mã nguồn shadcn (Base UI) đã vendor + style "fluent".
//   npm run ui:sync
// Cập nhật shadcn: thay vendor/shadcn/{ui,hooks,style-nova.css,shadcn-tailwind.css} bằng bản mới (ghi commit vào COMMIT), chạy lại lệnh này,
// rồi `git diff src/components/ui` để xem thay đổi. Giao diện Fluent nằm ở registry/style-fluent.css.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const VENDOR = 'vendor/shadcn'
const OUT = 'src/components/ui'
const COMMIT = readFileSync(join(VENDOR, 'COMMIT'), 'utf8').trim().slice(0, 7)

// ───── 1. Bảng ánh xạ cn-* → class: nova làm nền, fluent ghi đè
const parseStyle = (css) => Object.fromEntries([...css.matchAll(/\.(cn-[\w-]+)\s*\{\s*@apply\s+([^;]+);\s*\}/g)].map((m) => [m[1], m[2].trim().replace(/\s+/g, ' ')]))
const nova = parseStyle(readFileSync(join(VENDOR, 'style-nova.css'), 'utf8'))
const fluent = parseStyle(readFileSync('registry/style-fluent.css', 'utf8'))
const STYLE = { ...nova, ...fluent }

// ───── 2. Biến đổi chung theo Fluent (áp cho mọi class, kể cả class viết thẳng trong tsx)
const FLUENT_TRANSFORMS = {
  // focus: Fluent dùng viền 2px rõ nét thay vòng mờ 3px
  'focus-visible:ring-3': '', 'focus-visible:ring-[3px]': '', 'focus-visible:ring-ring/50': 'focus-visible:ring-fluent',
  'focus-visible:border-ring': '', 'focus-visible:outline-1': '', 'focus-visible:outline-ring': '', 'focus-visible:after:border-ring': '',
  'data-focus-visible:ring-3': '', 'data-focus-visible:ring-ring/50': 'data-focus-visible:ring-fluent', 'data-focus-visible:border-ring': '',
  'aria-invalid:ring-3': '', 'aria-invalid:ring-destructive/20': '', 'dark:aria-invalid:ring-destructive/40': '', 'dark:aria-invalid:border-destructive/50': 'dark:aria-invalid:border-destructive',
  'focus-visible:ring-destructive/20': '', 'dark:focus-visible:ring-destructive/40': '',
  // nền input trong suốt ở theme tối → Fluent dùng nền đặc
  'dark:bg-input/30': '', 'dark:hover:bg-input/50': '', 'dark:disabled:bg-input/80': '', 'disabled:bg-input/50': 'disabled:bg-muted',
  // bo góc: Fluent 4px cho control, 8px cho khung
  'rounded-xl': 'rounded-lg', 'rounded-lg': 'rounded-md', 'rounded-t-xl': 'rounded-t-lg', 'rounded-b-xl': 'rounded-b-lg',
  // bóng đổ Fluent
  'shadow-xs': 'shadow-2', 'shadow-sm': 'shadow-2', 'shadow-md': 'shadow-16', 'shadow-lg': 'shadow-28',
  // nền mờ phía sau hộp thoại
  'bg-black/10': 'bg-scrim', 'bg-black/50': 'bg-scrim', 'supports-backdrop-filter:backdrop-blur-xs': '', 'supports-backdrop-filter:backdrop-blur-sm': '',
  // menu / popup “kính mờ” → nền đặc như Fluent
  'bg-popover/70': '', 'before:backdrop-blur-2xl': '', 'backdrop-blur-2xl': '',
  // chữ mờ 60% không đạt tương phản AA → màu chữ phụ của Fluent
  'text-foreground/60': 'text-fg-2', 'dark:data-active:bg-input/30': '',
  // mô tả trong Alert lỗi giảm 10% độ đậm → hụt tương phản ở theme tối
  '*:data-[slot=alert-description]:text-destructive/90': '*:data-[slot=alert-description]:text-destructive',
  // gạch chân tab đang chọn màu brand
  'after:bg-foreground': 'after:bg-primary',
}
// z-index: dùng thang lớp của BongUI để popup shadcn và popup BongUI chồng đúng thứ tự (menu mở được trong dialog…)
const Z_LAYER = { dialog: 'dialog', 'alert-dialog': 'dialog', sheet: 'dialog', drawer: 'dialog', tooltip: 'tooltip', toast: 'toast' }
const transformClasses = (str, file) =>
  str
    .split(/(\s+)/)
    .map((t) => {
      if (/^\s+$/.test(t)) return t
      if (t === 'z-50') return `z-[var(--bong-z-${Z_LAYER[file] ?? 'popover'})]`
      return t in FLUENT_TRANSFORMS ? FLUENT_TRANSFORMS[t] : t
    })
    .join('')

// ───── 3. Icon: IconPlaceholder (lucide/tabler/…) → bộ icon Fluent của BongUI
const ICON_MAP = {
  ArrowDownIcon: 'arrow-down', CheckIcon: 'checkmark', ChevronDownIcon: 'chevron-down', ChevronLeftIcon: 'chevron-left', ChevronRightIcon: 'chevron-right',
  ChevronUpIcon: 'chevron-up', CircleCheckIcon: 'success', CopyIcon: 'copy', InfoIcon: 'info', Loader2Icon: 'spinner', MinusIcon: 'subtract',
  MoreHorizontalIcon: 'more', OctagonXIcon: 'error', PanelLeftIcon: 'panel-left', SearchIcon: 'search', TriangleAlertIcon: 'warning', XIcon: 'dismiss',
}

// ───── 4. Chọn file: chỉ những component không cần thư viện ngoài (recharts, cmdk, sonner… để sau)
const ALLOWED = /^(react|react-dom|@base-ui\/react(\/.*)?|class-variance-authority|cn|@\/registry\/bases\/base\/.*|@\/app\/\(create\)\/components\/icon-placeholder)$/
const SKIP = new Set(['sidebar', 'direction', 'attachment', 'bubble', 'marker', 'message', 'trace', 'code-block']) // sidebar cần thêm hook / provider riêng của app

mkdirSync(OUT, { recursive: true })
const made = []
const skipped = []
const unknown = new Set()
for (const f of readdirSync(join(VENDOR, 'ui')).filter((x) => x.endsWith('.tsx'))) {
  const name = basename(f, '.tsx')
  let src = readFileSync(join(VENDOR, 'ui', f), 'utf8')
  const ext = [...src.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]).filter((m) => !ALLOWED.test(m))
  if (ext.length || SKIP.has(name)) {
    skipped.push(`${name} (${ext.join(', ') || 'bỏ qua có chủ đích'})`)
    continue
  }
  // cn-* → class đã giải, rồi biến đổi Fluent trên các chuỗi class
  src = src.replace(/(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1/g, (whole, q, body) => {
    if (!/\bcn-[a-z0-9]/.test(body) && !Object.keys(FLUENT_TRANSFORMS).concat('z-50').some((k) => body.split(/\s+/).includes(k))) return whole
    const resolved = body.replace(/\bcn-[a-z0-9-]+/g, (tok) => {
      if (!(tok in STYLE)) unknown.add(tok)
      return STYLE[tok] ?? ''
    })
    return q + transformClasses(resolved, name).replace(/\s{2,}/g, ' ').trim() + q
  })
  // import
  src = src
    .replace(/from "cn"/g, 'from "@/lib/utils"')
    .replace(/@\/registry\/bases\/base\/ui\//g, '@/components/ui/')
    .replace(/@\/registry\/bases\/base\/lib\//g, '@/lib/')
    .replace(/@\/registry\/bases\/base\/hooks\//g, '@/hooks/')
  // icon
  const icons = new Set()
  src = src.replace(/<IconPlaceholder\s+([\s\S]*?)\/>/g, (_, attrs) => {
    const lucide = attrs.match(/lucide="(\w+)"/)?.[1]
    if (!lucide || !ICON_MAP[lucide]) throw new Error(`${name}: icon chưa ánh xạ ${lucide}`)
    icons.add(lucide)
    const rest = attrs.replace(/\s*(lucide|tabler|hugeicons|phosphor|remixicon)="[^"]*"/g, '').trim()
    return `<${lucide}${rest ? ' ' + rest : ''} />`
  })
  src = src.replace(/import \{ IconPlaceholder \} from "@\/app\/\(create\)\/components\/icon-placeholder"\n/, icons.size ? `import { ${[...icons].sort().join(', ')} } from "@/components/ui/icons"\n` : '')
  // BẢN VÁ BongUI: Portal không có thuộc tính → gắn vào container của BongProvider (scope="local"); mặc định vẫn là body
  let patchedPortal = false
  src = src.replace(/<((?:\w+Primitive\.)?\w*Portal)>/g, (m, tag) => {
    if (/^(Dialog|AlertDialog|Sheet|Drawer|Toast)Portal$/.test(tag) || /Primitive\.Portal$/.test(tag)) {
      patchedPortal = true
      return `<${tag} container={usePortalContainer()}>`
    }
    return m
  })
  if (patchedPortal) src = src.replace(/(import \{ cn \} from "@\/lib\/utils"\n)/, '$1import { usePortalContainer } from "@/lib/portal"\n')

  // import React thừa (component không dùng React.*) → bỏ, để noUnusedLocals không báo lỗi
  if (/^import \* as React from "react"\n/m.test(src) && !/\bReact\./.test(src.replace(/^import \* as React from "react"\n/m, ''))) src = src.replace(/^import \* as React from "react"\n/m, '')
  const header = `// Sinh từ shadcn/ui (Base UI) @${COMMIT} + style "fluent" bởi scripts/shadcn-sync.mjs — trong repo BongUI đừng sửa tay:\n// đổi giao diện ở registry/style-fluent.css rồi chạy \`npm run ui:sync\`. Trong dự án đã \`shadcn add\` thì file là của bạn, sửa thoải mái.\n`
  writeFileSync(join(OUT, f), header + src)
  made.push(name)
}

// ───── 5. Bảng icon dùng chung
const ICONS = readFileSync('src/bong-ui/components/icons.ts', 'utf8')
const pathOf = (k) => {
  if (k === 'spinner') return '<path d="M21 12a9 9 0 1 1-6.22-8.56"/>'
  const m = ICONS.match(new RegExp(`(?:'${k}'|\\b${k.replace(/-/g, '_')}):\\s*'([^']*)'`)) ?? ICONS.match(new RegExp(`\\s${k}:\\s*'([^']*)'`))
  if (!m) throw new Error('Thiếu icon ' + k)
  return m[1]
}
let icons = `// Sinh bởi scripts/shadcn-sync.mjs — icon nét mảnh kiểu Fluent (viewBox 24) thay cho lucide trong component shadcn.\nimport type { SVGProps } from "react"\n\nfunction make(name: string, body: string) {\n  // children bị bỏ: Base UI (render=) có thể truyền children vào icon, trùng với dangerouslySetInnerHTML
  function Icon({ className, children: _children, ...props }: SVGProps<SVGSVGElement>) {\n    return (\n      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: body }} {...props} />\n    )\n  }\n  Icon.displayName = name\n  return Icon\n}\n\n`
for (const [k, v] of Object.entries(ICON_MAP)) icons += `export const ${k} = make("${k}", ${JSON.stringify(pathOf(v))})\n`
writeFileSync(join(OUT, 'icons.tsx'), icons)

// ───── 6. CSS dùng chung của shadcn (custom variant data-open:, data-checked:…, keyframes accordion, no-scrollbar…)
writeFileSync('src/bong-ui/styles/shadcn-base.css', `/* Sao chép từ shadcn (packages/shadcn/src/tailwind.css) @${COMMIT} bởi scripts/shadcn-sync.mjs — MIT */\n` + readFileSync(join(VENDOR, 'shadcn-tailwind.css'), 'utf8'))

// ───── 7. hooks
mkdirSync('src/hooks', { recursive: true })
for (const f of readdirSync(join(VENDOR, 'hooks'))) writeFileSync(join('src/hooks', f), readFileSync(join(VENDOR, 'hooks', f), 'utf8'))

console.log(`✓ ${made.length} component: ${made.join(', ')}`)
console.log(`↷ bỏ qua ${skipped.length}: ${skipped.join('; ')}`)
if (unknown.size) console.log('⚠ lớp cn-* không có trong style (đã bỏ):', [...unknown].join(' '))
if (!existsSync('src/lib/utils.ts')) console.log('⚠ thiếu src/lib/utils.ts')
