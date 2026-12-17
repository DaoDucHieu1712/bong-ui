// Dựng gói npm @bong/ui vào dist-lib/: JS (ESM, giữ module) + .d.ts + 2 bản CSS + theme cho app dùng Tailwind
import { execSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const run = (c) => execSync(c, { stdio: 'inherit' })
run('npx vite build -c vite.lib.config.ts --logLevel warn')
run('npx tsc -p tsconfig.lib.json')
// .d.ts còn giữ alias "@/…" → đổi sang đường dẫn tương đối để dự án dùng gói không cần cấu hình alias
{
  const { readdirSync, statSync, readFileSync: rf, writeFileSync: wf } = await import('node:fs')
  const { join, dirname, relative: rel } = await import('node:path')
  const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))
  for (const f of walk('dist-lib/types').filter((x) => x.endsWith('.d.ts'))) {
    const s = rf(f, 'utf8')
    const out = s.replace(/(["'])@\/([^"']+)\1/g, (_, q, p) => {
      let r = rel(dirname(f), join('dist-lib/types', p)).replace(/\\/g, '/')
      if (!r.startsWith('.')) r = './' + r
      return q + r + q
    })
    if (out !== s) wf(f, out)
  }
}
// vite tạo kèm chunk JS rỗng cho entry CSS → bỏ
for (const f of ['bong-ui.js', 'bong-ui-core.js', 'bong-ui.js.map', 'bong-ui-core.js.map', 'bong-ui/bong-ui.js', 'bong-ui/bong-ui-core.js']) try { execSync(`rm -f dist-lib/${f}`) } catch {}

mkdirSync('dist-lib/theme', { recursive: true })
for (const f of ['tokens.css', 'shadcn.css', 'shadcn-base.css']) copyFileSync(`src/bong-ui/styles/${f}`, `dist-lib/theme/${f}`)
// tailwind.css cho app tự chạy Tailwind v4: @import "@bong/ui/theme.css" + @source tới mã đã build
const tw = readFileSync('src/bong-ui/styles/tailwind.css', 'utf8').replace("@import './tokens.css';", "@import './theme/tokens.css';\n@source './';").replace("@import './shadcn.css';", "@import './theme/shadcn.css';")
writeFileSync('dist-lib/theme.css', tw)

const root = JSON.parse(readFileSync('package.json', 'utf8'))
const pkg = {
  name: '@bong/ui',
  version: process.env.BONG_VERSION ?? '0.1.0',
  description: root.description,
  license: root.license,
  type: 'module',
  sideEffects: ['*.css'],
  module: './bong-ui/index.js',
  types: './types/bong-ui/index.d.ts',
  exports: {
    '.': { types: './types/bong-ui/index.d.ts', import: './bong-ui/index.js' },
    './bong-ui.css': './bong-ui.css',
    './bong-ui-core.css': './bong-ui-core.css',
    './theme.css': './theme.css',
    './tokens.css': './theme/tokens.css',
    './package.json': './package.json',
  },
  peerDependencies: { react: '>=19.0.0', 'react-dom': '>=19.0.0' },
  dependencies: Object.fromEntries(['tailwind-merge', 'tailwind-variants', '@base-ui/react', 'class-variance-authority', 'clsx', 'tw-animate-css'].map((d) => [d, root.dependencies[d]])),
  files: ['**/*'],
}
writeFileSync('dist-lib/package.json', JSON.stringify(pkg, null, 2) + '\n')
writeFileSync(
  'dist-lib/README.md',
  `# @bong/ui

Bộ control React 19 phong cách Outlook / Fluent 2.

\`\`\`bash
npm i @bong/ui
\`\`\`

**App không dùng Tailwind** — nạp CSS dựng sẵn:

\`\`\`ts
import '@bong/ui/bong-ui.css'        // có reset (preflight)
// hoặc '@bong/ui/bong-ui-core.css'  // không reset, khi app đã có CSS nền riêng
import { BongProvider, BongButton } from '@bong/ui'
\`\`\`

**App dùng Tailwind v4** — chung một bản Tailwind, chỉ sinh class thực dùng:

\`\`\`css
@import 'tailwindcss';
@import '@bong/ui/theme.css';
\`\`\`
`,
)
console.log('✓ dist-lib sẵn sàng — cd dist-lib && npm pack')
