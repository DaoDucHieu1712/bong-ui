// Dựng registry shadcn "@bong" → public/r/*.json (dùng: npx shadcn add @bong/<tên>)
//   npm run registry:build
// Mỗi file trong src/components/ui thành 1 item (registry:ui); phụ thuộc tự suy từ import.
// Thêm: utils (cn mở rộng), portal, fluent-theme (token + cầu nối biến shadcn), và bong-ui (toàn bộ bộ component BongUI).
import { execSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const ver = (d) => (pkg.dependencies[d] ? `${d}@${pkg.dependencies[d]}` : d)
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))

function depsOf(files) {
  const npm = new Set()
  const reg = new Set()
  for (const f of files) {
    const src = readFileSync(f, 'utf8')
    // chỉ câu lệnh import / export … from thật (không lấy chuỗi trong mã)
    for (const [, m] of src.matchAll(/^\s*(?:import|export)\b[^'";]*?\bfrom\s+['"]([^'"]+)['"]/gm)) {
      if (m.startsWith('@/components/ui/')) reg.add('@bong/' + basename(m))
      else if (m === '@/lib/utils') reg.add('@bong/utils')
      else if (m === '@/lib/portal') reg.add('@bong/portal')
      else if (m.startsWith('@/hooks/')) reg.add('@bong/' + basename(m))
      else if (/^(@[a-z0-9-]+\/)?[a-z0-9][a-z0-9._-]*(\/.*)?$/.test(m) && !/^react(-dom)?(\/|$)/.test(m)) npm.add(m.startsWith('@') ? m.split('/').slice(0, 2).join('/') : m.split('/')[0])
    }
  }
  return { dependencies: [...npm].sort().map(ver), registryDependencies: [...reg].sort() }
}

const items = []
const UI = 'src/components/ui'
for (const f of readdirSync(UI).filter((x) => x.endsWith('.tsx'))) {
  const name = basename(f, '.tsx')
  const file = join(UI, f)
  const d = depsOf([file])
  d.registryDependencies = d.registryDependencies.filter((r) => r !== '@bong/' + name)
  if (!d.registryDependencies.includes('@bong/fluent-theme')) d.registryDependencies.push('@bong/fluent-theme')
  items.push({ name, type: 'registry:ui', title: name, description: `shadcn/ui ${name} (Base UI) — style Fluent của BongUI`, ...d, files: [{ path: file, type: 'registry:ui' }] })
}
for (const h of readdirSync('src/hooks')) items.push({ name: basename(h, '.ts'), type: 'registry:hook', files: [{ path: join('src/hooks', h), type: 'registry:hook' }] })
items.push({ name: 'utils', type: 'registry:lib', title: 'cn()', description: 'cn() với tailwind-merge biết token của BongUI (text-300, shadow-16, h-ctl-md…)', dependencies: [ver('clsx'), ver('tailwind-merge')], files: [{ path: 'src/lib/utils.ts', type: 'registry:lib' }] })
items.push({ name: 'portal', type: 'registry:lib', title: 'Portal container', description: 'Context nơi gắn popup (BongProvider scope="local")', files: [{ path: 'src/lib/portal.ts', type: 'registry:lib' }] })

// Giao diện Fluent: token --bong-*, @theme Tailwind, biến chuẩn shadcn trỏ về token, CSS dùng chung của shadcn
const STY = 'src/bong-ui/styles'
items.push({
  name: 'fluent-theme',
  type: 'registry:style',
  title: 'Fluent theme',
  description: 'Token Fluent 2 (sáng / tối / tương phản cao / mật độ gọn) + biến shadcn. Thêm vào CSS gốc: @import "./bong-ui/styles/tailwind.css";',
  dependencies: [ver('tw-animate-css')],
  registryDependencies: ['@bong/utils', '@bong/portal'],
  files: readdirSync(STY).map((f) => ({ path: join(STY, f), type: 'registry:file', target: `src/bong-ui/styles/${f}` })),
})

// Toàn bộ BongUI (DataGrid, BongForm, biểu đồ, nghiệp vụ…) — giữ nguyên cây thư mục để import tương đối còn đúng
const kit = walk('src/bong-ui').filter((f) => /\.(ts|tsx)$/.test(f))
const kd = depsOf(kit)
items.push({
  name: 'bong-ui',
  type: 'registry:block',
  title: 'BongUI',
  description: 'Bộ component nghiệp vụ trên nền shadcn: DataGrid, BongForm (wizard, nháp), biểu đồ, ma trận rủi ro, pivot, Gantt, Kanban, bình luận…',
  dependencies: kd.dependencies,
  registryDependencies: [...new Set([...kd.registryDependencies, '@bong/fluent-theme'])].sort(),
  files: kit.map((f) => ({ path: f, type: 'registry:file', target: relative('.', f) })),
})

writeFileSync(
  'registry.json',
  JSON.stringify({ $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'bong', homepage: 'https://github.com/DaoDucHieu1712', items }, null, 2) + '\n',
)
execSync('npx shadcn@4.24.1 build registry.json -o public/r', { stdio: 'inherit' })
console.log(`✓ ${items.length} item → public/r/`)
