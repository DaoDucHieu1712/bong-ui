"""So ảnh chụp từng trang docs với ảnh chuẩn (baseline).
  python3 tests/e2e/visual.py            # so với tests/e2e/baseline, ghi ảnh khác biệt vào tests/e2e/diff
  python3 tests/e2e/visual.py --update   # chụp lại baseline
Ngưỡng: BONG_VISUAL_MAX (mặc định 0.5%) pixel lệch > 40 mức xám."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
from browser import launch, NAME as BROWSER
from PIL import Image, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
URL = os.environ.get('BONG_URL', 'file://' + os.path.abspath(os.path.join(HERE, '../../dist/index.html')))
BASE, OUT, DIFF = (os.path.join(HERE, d + ('' if BROWSER == 'chromium' else '-' + BROWSER)) for d in ('baseline', 'actual', 'diff'))
MAX = float(os.environ.get('BONG_VISUAL_MAX', '0.5'))
KEYS = re.findall(r"^\s+key: '([a-z-]+)'", open(os.path.join(HERE, '../../src/docs/meta.ts'), encoding='utf8').read(), re.M)


async def shoot(outdir):
    os.makedirs(outdir, exist_ok=True)
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        await pg.add_init_script("localStorage.clear()")
        for k in KEYS:
            await pg.goto(URL + '#/' + k)
            await pg.add_style_tag(content='*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}')
            await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'{outdir}/{k}.png', full_page=True)
        await b.close()


def compare():
    os.makedirs(DIFF, exist_ok=True)
    bad = []
    for k in KEYS:
        if not os.path.exists(f'{BASE}/{k}.png'):
            bad.append((k, 'chưa có baseline — chạy --update'))
            continue
        a, b = Image.open(f'{BASE}/{k}.png').convert('L'), Image.open(f'{OUT}/{k}.png').convert('L')
        if a.size != b.size:
            bad.append((k, f'kích thước {a.size} ≠ {b.size}'))
            continue
        d = ImageChops.difference(a, b).point(lambda x: 255 if x > 40 else 0)
        pct = d.histogram()[255] / (a.width * a.height) * 100
        if pct > MAX:
            d.save(f'{DIFF}/{k}.png')
            bad.append((k, f'{pct:.2f}%'))
    for k, why in bad:
        print('FAIL', k, why)
    print(f'{len(KEYS) - len(bad)} / {len(KEYS)} trang khớp baseline')
    return not bad


if __name__ == '__main__':
    if '--update' in sys.argv:
        asyncio.run(shoot(BASE))
        print('Đã cập nhật', len(KEYS), 'ảnh baseline')
    else:
        asyncio.run(shoot(OUT))
        sys.exit(0 if compare() else 1)
