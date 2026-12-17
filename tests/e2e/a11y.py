"""Quét khả năng truy cập (axe-core, WCAG 2.1 A/AA) trên mọi trang docs, sáng + tối.
Lỗi mức serious / critical → FAIL. In ra phần tử vi phạm để sửa.
  python3 tests/e2e/a11y.py [--theme light|dark] [--browser …]"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
from browser import launch

HERE = os.path.dirname(os.path.abspath(__file__))
URL = os.environ.get('BONG_URL', 'file://' + os.path.abspath(os.path.join(HERE, '../../dist/index.html')))
AXE = open(os.path.join(HERE, '../../node_modules/axe-core/axe.min.js'), encoding='utf8').read()
KEYS = re.findall(r"^\s+key: '([a-z-]+)'", open(os.path.join(HERE, '../../src/docs/meta.ts'), encoding='utf8').read(), re.M)
THEMES = [sys.argv[sys.argv.index('--theme') + 1]] if '--theme' in sys.argv else ['light', 'dark']
# Bỏ qua có chủ đích (ghi rõ lý do):
DISABLED = [
    'region',  # trang docs có nội dung minh hoạ ngoài landmark — không áp dụng cho component
]


async def main():
    fails = 0
    async with async_playwright() as p:
        b = await launch(p)
        for theme in THEMES:
            pg = await b.new_page(viewport={'width': 1440, 'height': 900})
            await pg.add_init_script(f"localStorage.setItem('bong-docs-prefs', JSON.stringify({{theme: '{theme}'}}))")
            await pg.goto(URL)
            await pg.wait_for_timeout(300)
            for k in KEYS:
                await pg.evaluate(f"location.hash = '#/{k}'")
                await pg.wait_for_timeout(250)
                if not await pg.evaluate('!!window.axe'):
                    await pg.add_script_tag(content=AXE)
                r = await pg.evaluate(
                    """async (disabled) => {
                        // mẫu xem trước độ tương phản (ColorPicker) cố ý hiển thị cặp màu kém — không phải chữ nội dung
                        const res = await axe.run({ include: [[document.querySelector('main') ? 'main' : 'body']], exclude: [['[data-contrast-sample]']] }, {
                          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
                          rules: Object.fromEntries(disabled.map((r) => [r, { enabled: false }])),
                          resultTypes: ['violations'],
                        })
                        return res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
                          .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ').slice(-120) + ' — ' + (n.failureSummary || '').split('\\n').slice(1, 2).join(' ')) }))
                    }""",
                    DISABLED,
                )
                if r:
                    fails += 1
                    print(f'FAIL [{theme}] {k}')
                    for v in r:
                        print(f'   {v["impact"]:8} {v["id"]}: {v["help"]}')
                        for n in v['nodes']:
                            print('            ', n[:220])
            await pg.close()
        await b.close()
    total = len(KEYS) * len(THEMES)
    print(f'{total - fails} / {total} trang không có lỗi a11y nghiêm trọng')
    sys.exit(1 if fails else 0)


asyncio.run(main())
