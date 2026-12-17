"""Kiểm tra hệ layout: AppShell (thu gọn / drawer / điện thoại), SplitPane (kéo, phím, thu gọn), Toolbar (roving), Grid, breakpoint."""
import asyncio, os, sys
from playwright.async_api import async_playwright
from browser import launch, NAME as BROWSER

URL = os.environ.get('BONG_URL', 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '../../dist/index.html')))
res = []


def ok(name, cond, info=''):
    res.append((name, bool(cond)))
    print(('PASS' if cond else 'FAIL'), name, info)


async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        await pg.add_init_script('localStorage.clear()')

        async def go(key):
            await pg.goto(URL + '#/' + key)
            await pg.wait_for_timeout(600)

        # ── AppShell
        await go('appshell')
        ex = pg.locator('#appshell-outlook')
        frame = ex.locator('[data-testid=shell-frame]')
        nav = frame.locator('nav[aria-label="Điều hướng chính"]')
        toggle = frame.get_by_role('button', name='Ẩn / hiện điều hướng')
        w = (await nav.bounding_box())['width']
        ok('nav rộng 260', abs(w - 260) < 2, f'{w}')
        await toggle.click()
        await pg.wait_for_timeout(400)
        w = (await nav.bounding_box())['width']
        ok('☰ thu gọn nav còn 48', abs(w - 48) < 2 and await toggle.get_attribute('aria-expanded') == 'false', f'{w}')
        ok('nav thu gọn: mục chỉ icon có aria-label', await nav.get_by_role('button', name='Hộp thư rủi ro (12)').count() == 1)
        ok('trạng thái điều khiển được (onNavCollapsedChange)', 'navCollapsed: true' in await ex.inner_text())
        await toggle.click()
        await pg.wait_for_timeout(300)

        await ex.get_by_text('Hẹp (600)').click()
        await pg.wait_for_timeout(600)
        ok('khung hẹp: nav ẩn, thành drawer', await nav.count() == 0)
        await toggle.click()
        await pg.wait_for_timeout(400)
        drawer = frame.locator('nav[aria-label="Điều hướng chính"]')
        ok('drawer mở', await drawer.count() == 1 and await toggle.get_attribute('aria-expanded') == 'true')
        ok('focus nằm trong drawer', await pg.evaluate("() => !!document.activeElement.closest('nav')"))
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(300)
        ok('Esc đóng drawer + trả focus nút ☰', await drawer.count() == 0 and await toggle.evaluate('e => e === document.activeElement'))
        await toggle.click()
        await pg.wait_for_timeout(300)
        await drawer.get_by_role('button', name='Giao cho tôi').click()
        await pg.wait_for_timeout(300)
        ok('chọn mục → drawer tự đóng', await drawer.count() == 0)

        await ex.get_by_text('Điện thoại (380)').click()
        await pg.wait_for_timeout(600)
        ok('điện thoại: không SplitPane', await frame.locator('[role=separator][aria-label="Đổi bề rộng danh sách"]').count() == 0)
        await frame.get_by_role('option').nth(2).click()
        await pg.wait_for_timeout(300)
        back = frame.get_by_role('button', name='Quay lại')
        ok('chọn mục → màn chi tiết có nút quay lại', await back.count() == 1)
        await back.click()
        await pg.wait_for_timeout(300)
        ok('quay lại danh sách', await frame.get_by_role('option').count() > 5)
        await ex.get_by_text('Rộng', exact=True).click()
        await pg.wait_for_timeout(600)
        sep = frame.get_by_role('separator', name='Đổi bề rộng danh sách')
        before = int(await sep.get_attribute('aria-valuenow'))
        await sep.focus()
        await pg.keyboard.press('ArrowRight')
        ok('SplitPane trong shell: phím →', int(await sep.get_attribute('aria-valuenow')) == before + 16)
        # danh sách: ↓ chọn mục kế
        await frame.get_by_role('option').first.click()
        await pg.keyboard.press('ArrowDown')
        await pg.wait_for_timeout(150)
        ok('danh sách ↓ đổi khung đọc', await frame.get_by_role('option').nth(1).get_attribute('aria-selected') == 'true')

        # ── SplitPane: kéo, giới hạn, thu gọn
        await go('splitpane')
        sp = pg.locator('#split-basic')
        sep = sp.get_by_role('separator')
        box = await sep.bounding_box()
        x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        await pg.mouse.move(x, y)
        await pg.mouse.down()
        await pg.mouse.move(x + 100, y, steps=6)
        await pg.mouse.up()
        await pg.wait_for_timeout(150)
        v = int(await sep.get_attribute('aria-valuenow'))
        ok('kéo +100px', 375 <= v <= 385, f'{v}')
        ok('giá trị điều khiển hiển thị', f'{v}' in await sp.inner_text())
        await pg.mouse.move(x + 100, y)
        await pg.mouse.down()
        await pg.mouse.move(x + 2000, y, steps=4)
        await pg.mouse.up()
        v = int(await sep.get_attribute('aria-valuenow'))
        total = (await sp.locator('[data-bong-split]').bounding_box())['width']
        ok('không vượt quá (vùng kia ≥ minFlexible 160)', total - v - 1 >= 159, f'{v} / {total}')
        await sep.dblclick()
        await pg.wait_for_timeout(150)
        ok('bấm đúp thu gọn về 0', await sep.get_attribute('aria-valuenow') == '0')
        await sep.focus()
        await pg.keyboard.press('Enter')
        ok('Enter mở lại', int(await sep.get_attribute('aria-valuenow')) > 0)
        await pg.keyboard.press('Home')
        ok('Home về min 200', await sep.get_attribute('aria-valuenow') == '200')

        # ── Toolbar roving tabindex
        await go('toolbar')
        tb = pg.get_by_role('toolbar', name='Lệnh rủi ro')
        tabbable = await tb.locator('button[tabindex="0"]').count()
        ok('chỉ 1 nút trong thứ tự Tab', tabbable == 1, f'{tabbable}')
        await tb.get_by_role('button', name='Mới').focus()
        await pg.keyboard.press('ArrowRight')
        ok('→ sang Xoá', await pg.evaluate('document.activeElement.innerText.trim()') == 'Xoá')
        for _ in range(3):
            await pg.keyboard.press('ArrowRight')
        ok('bỏ qua nút disabled', await pg.evaluate('document.activeElement.innerText.trim()') == 'Xuất')
        await pg.keyboard.press('End')
        ok('End → nút cuối', await pg.evaluate("document.activeElement.getAttribute('aria-label')") == 'Thao tác khác')
        await pg.keyboard.press('ArrowRight')
        ok('→ ở cuối quay vòng về đầu', await pg.evaluate('document.activeElement.innerText.trim()') == 'Mới')
        await pg.keyboard.press('Tab')
        ok('Tab ra khỏi toolbar', not await pg.evaluate("() => !!document.activeElement.closest('[role=toolbar]')"))

        # ── Grid tự chia cột
        await go('grid')
        g = pg.locator('[data-testid=kpi-grid]')
        cols = lambda: g.evaluate("e => getComputedStyle(e).gridTemplateColumns.split(' ').length")
        c1 = await cols()
        await pg.locator('input[type=range]').first.fill('400')
        await pg.wait_for_timeout(200)
        c2 = await cols()
        ok('minItemWidth lớn → ít cột hơn', c1 > c2 >= 1, f'{c1} → {c2}')
        gap = await g.evaluate('e => getComputedStyle(e).rowGap')
        ok('gap token áp dụng (m = 12px)', gap == '12px', gap)

        # ── Stack playground
        await go('stack')
        st = pg.locator('[data-testid=stack-playground]')
        await pg.locator('[data-main]').get_by_text('vertical', exact=True).click()
        await pg.wait_for_timeout(150)
        ok('Stack đổi hướng', await st.evaluate('e => getComputedStyle(e).flexDirection') == 'column')
        await pg.locator('[data-main] label').filter(has_text='divider').first.click()
        await pg.wait_for_timeout(150)
        ok('divider chèn giữa phần tử', await st.locator('[role=separator]').count() == 2)

        # ── Breakpoint responsive (thu hẹp cửa sổ)
        await pg.set_viewport_size({'width': 800, 'height': 900})
        await go('layout-system')
        box = pg.locator('[data-main] span', has_text='useBreakpoint()').filter(has_text='useBreakpoint()').first.locator('xpath=..')
        txt = (await box.inner_text()).strip().split('\n')
        ok('useBreakpoint = sm ở 800px', txt[-1].strip() == 'sm', str(txt))
        await go('grid')
        form = pg.locator('section section').filter(has=pg.get_by_role('heading', name='Responsive — form 1 / 2 / 3 cột')).locator('[data-bong-grid]')
        n = await form.evaluate("e => getComputedStyle(e).gridTemplateColumns.split(' ').length")
        ok('form 1 cột ở sm', n == 1, f'{n}')

        ok('no page errors', not errs, str(errs[:3]))
        await b.close()


asyncio.run(main())
print(sum(1 for r in res if r[1]), '/', len(res))
sys.exit(0 if all(r[1] for r in res) else 1)
