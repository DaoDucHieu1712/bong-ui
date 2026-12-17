"""Provider / theme, biểu đồ, nghiệp vụ (ma trận rủi ro, pivot, gantt, kanban), wizard + nháp, bình luận, bảng lệnh, PeoplePicker, RichText…"""
import asyncio, os, sys
from playwright.async_api import async_playwright
from browser import launch

URL = os.environ.get('BONG_URL', 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '../../dist/index.html')))
res = []


def ok(name, cond, info=''):
    res.append((name, bool(cond)))
    print(('PASS' if cond else 'FAIL'), name, info)


async def main():
    async with async_playwright() as p:
        b = await launch(p)
        pg = await b.new_page(viewport={'width': 1400, 'height': 1000})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        await pg.goto(URL)
        await pg.evaluate('localStorage.clear()')  # xoá 1 lần lúc đầu (không dùng init script: nó chạy lại khi reload)
        await pg.reload()
        await pg.wait_for_timeout(400)

        async def go(k):
            await pg.evaluate(f"location.hash = '#/{k}'")
            await pg.wait_for_timeout(400)

        # ── Provider: theme / locale / density / dir qua bảng tuỳ chỉnh
        await pg.get_by_role('button', name='Tuỳ chỉnh giao diện').click()
        await pg.wait_for_timeout(300)
        drawer = pg.get_by_role('dialog', name='Tuỳ chỉnh giao diện')
        await drawer.get_by_role('radio', name='Tối').click()
        await pg.wait_for_timeout(150)
        ok('theme tối → data-bong-theme', await pg.evaluate("document.documentElement.dataset.bongTheme") == 'dark')
        bg = await pg.evaluate("getComputedStyle(document.body).getPropertyValue('--bong-bg').trim()")
        ok('token nền đổi theo theme', bg.lower() == '#292929', bg)
        await drawer.get_by_role('radio', name='English').click()
        await pg.wait_for_timeout(150)
        ok('locale en-US → lang', await pg.evaluate("document.documentElement.lang") == 'en-US')
        await drawer.get_by_role('radio', name='Gọn').click()
        await pg.wait_for_timeout(150)
        ok('density compact → --bong-h-md 28px', (await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bong-h-md').trim()")) == '28px')
        await drawer.get_by_role('radio', name='RTL').click()
        await pg.wait_for_timeout(150)
        ok('dir rtl', await pg.evaluate("document.documentElement.dir") == 'rtl')
        await pg.reload()
        await pg.wait_for_timeout(400)
        ok('tuỳ chỉnh được nhớ sau tải lại', await pg.evaluate("[document.documentElement.dataset.bongTheme, document.documentElement.lang, document.documentElement.dir].join()") == 'dark,en-US,rtl')
        await pg.evaluate("localStorage.removeItem('bong-docs-prefs')")
        await pg.reload()
        await pg.wait_for_timeout(400)
        ok('mặc định: sáng, vi-VN, ltr', await pg.evaluate("[document.documentElement.dataset.bongTheme, document.documentElement.lang, document.documentElement.dir].join()") == 'light,vi-VN,ltr')

        # ── Biểu đồ: bảng dữ liệu, chú giải, bàn phím
        await go('chart-bar')
        ex = pg.locator('#bar-demo')
        await ex.get_by_role('button', name='Bảng').first.click()
        await pg.wait_for_timeout(150)
        ok('nút Bảng → bảng dữ liệu', await ex.locator('table').count() >= 1)
        await ex.get_by_role('button', name='Biểu đồ').first.click()
        legend = ex.get_by_role('button', name='Nghiêm trọng')
        before = await ex.locator('svg path, svg rect').count()
        await legend.click()
        await pg.wait_for_timeout(150)
        ok('chú giải ẩn chuỗi (aria-pressed=false)', await legend.get_attribute('aria-pressed') == 'false' and await ex.locator('svg path, svg rect').count() < before)
        await legend.click()
        svg = ex.locator('svg[tabindex="0"]').first
        await svg.focus()
        await pg.keyboard.press('ArrowRight')
        await pg.wait_for_timeout(100)
        ok('← → hiện tooltip', await ex.locator('[data-chart-tooltip]').count() >= 1)

        # ── Ma trận rủi ro
        await go('risk-matrix')
        cell = pg.locator('#matrix-demo [role=grid] button[tabindex="0"]').first
        await cell.focus()
        await pg.keyboard.press('ArrowRight')
        await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(100)
        txt = await pg.locator('#matrix-demo [aria-live=polite]').inner_text()
        ok('ma trận: phím mũi tên + Enter lọc', 'Khả năng' in txt and 'ảnh hưởng' in txt, txt)

        # ── Pivot
        await go('pivot')
        t = pg.locator('#pivot-demo table')
        n1 = await t.locator('tbody tr').count()
        await t.locator('button[aria-expanded="true"]').first.click()
        n2 = await t.locator('tbody tr').count()
        ok('pivot thu gọn nhóm', n2 < n1, f'{n1} → {n2}')
        total = await t.locator('tfoot td').last.inner_text()
        ok('pivot có tổng cộng', 'tỷ' in total, total)

        # ── Gantt
        await go('gantt')
        late = await pg.locator('#gantt-demo button[aria-label*="trễ hạn"]').count()
        ok('gantt: việc quá hạn có nhãn "trễ hạn"', late >= 2, str(late))
        sl = await pg.locator('#gantt-demo .overflow-x-auto').first.evaluate('e => e.scrollLeft')
        ok('gantt cuộn tới hôm nay', sl > 0, str(sl))

        # ── Kanban bàn phím
        await go('kanban')
        card = pg.locator('#kanban-demo [data-card]').first
        cid = await card.get_attribute('data-card')
        await card.focus()
        for k in ['Space', 'ArrowRight', 'Space']:
            await pg.keyboard.press(k)
            await pg.wait_for_timeout(60)
        col = await pg.locator(f'#kanban-demo [data-card="{cid}"]').locator('xpath=ancestor::section[1]').get_attribute('aria-label')
        ok('kanban: Space ← → Space chuyển cột', col.startswith('Đánh giá'), col)
        wip = await pg.locator('#kanban-demo section[aria-label^="Đang xử lý"]').get_attribute('aria-label')
        ok('kanban: số thẻ / giới hạn WIP', '/3' in wip, wip)

        # ── Wizard + nháp
        await go('form-wizard')
        ex = pg.locator('#form-wizard')
        await ex.get_by_role('button', name='Tiếp tục').click()
        await pg.wait_for_timeout(200)
        ok('wizard: Tiếp tục kiểm tra bước 1', await ex.locator('[data-step-heading]').inner_text() == 'Bước 1/3: \nThông tin' or 'Thông tin' in await ex.locator('[data-step-heading]').inner_text())
        ok('wizard: chỉ báo lỗi bước hiện tại', await ex.locator('[role=alert]').count() >= 3)
        await ex.get_by_label('Tên rủi ro').fill('Gián đoạn hệ thống core banking')
        await pg.wait_for_timeout(1000)
        draft = await pg.evaluate("localStorage.getItem('bong-draft:docs-wizard')")
        ok('nháp tự lưu', draft and 'core banking' in draft)
        await ex.get_by_role('button', name='Tải lại form').click()
        await pg.wait_for_timeout(300)
        ok('nháp khôi phục khi mở lại', await ex.get_by_label('Tên rủi ro').input_value() == 'Gián đoạn hệ thống core banking')
        await ex.get_by_role('button', name='Bỏ nháp').click()
        await pg.wait_for_timeout(200)
        ok('bỏ nháp → xoá', await pg.evaluate("localStorage.getItem('bong-draft:docs-wizard')") is None and await ex.get_by_label('Tên rủi ro').input_value() == '')

        # ── Bình luận @mention
        await go('comments')
        ta = pg.locator('#comments-demo textarea').last
        await ta.click()
        await ta.type('Nhờ @cuong')
        await pg.wait_for_timeout(150)
        ok('@ gợi ý tìm không dấu', 'Lê Hoàng Cường' in ' '.join(await pg.locator('[role=option]').all_inner_texts()))
        await pg.keyboard.press('Enter')
        await ta.type('xem giúp')
        await pg.keyboard.press('Control+Enter')
        await pg.wait_for_timeout(200)
        ok('gửi: onAdd nhận id được nhắc', "['u3']" in await pg.locator('#comments-demo code').inner_text())

        # ── Lịch sử
        await go('audit-log')
        ok('lịch sử: giá trị cũ gạch / mới', await pg.locator('#audit-demo del').count() >= 3 and await pg.locator('#audit-demo ins').count() >= 3)
        await pg.locator('#audit-demo input').fill('hạn')
        await pg.wait_for_timeout(400)
        ok('lịch sử: tìm lọc mục', 0 < await pg.locator('#audit-demo ol > li').count() < 5)

        # ── Bảng lệnh Ctrl+K
        await go('command-palette')
        await pg.keyboard.press('Control+k')
        await pg.wait_for_timeout(150)
        await pg.keyboard.type('so dang')
        await pg.wait_for_timeout(100)
        ok('Ctrl+K + tìm không dấu', 'Sổ đăng ký' in await pg.locator('[role=option][aria-selected=true]').inner_text())
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(100)
        ok('Esc đóng bảng lệnh', await pg.locator('[role=dialog][aria-label="Bảng lệnh"]').count() == 0)

        # ── PeoplePicker
        await go('people-picker')
        inp = pg.locator('#people-demo input[role=combobox]').first
        await inp.click()
        await inp.type('cuong')
        await pg.wait_for_timeout(150)
        await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(100)
        ok('PeoplePicker chọn bằng bàn phím', 'u3' in await pg.locator('#people-demo code').inner_text())
        await pg.keyboard.press('Backspace')
        await pg.wait_for_timeout(100)
        ok('Backspace bỏ người cuối', 'u3' not in await pg.locator('#people-demo code').inner_text())

        # ── RichText: dán nội dung độc hại
        await go('richtext')
        ed = pg.locator('#richtext-demo [role=textbox]')
        await ed.click()
        await pg.evaluate("""() => { const dt = new DataTransfer(); dt.setData('text/html', '<p>X<script>alert(1)</script><b onclick=1>đậm</b><a href="javascript:x">l</a><img src=x onerror=alert(1)></p>');
          document.querySelector('#richtext-demo [role=textbox]').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) }""")
        await pg.wait_for_timeout(150)
        h = await ed.inner_html()
        ok('RichText lọc khi dán', all(x not in h for x in ['<script', 'onclick', 'javascript:', '<img']) and '<strong>đậm</strong>' in h)
        await ed.press('Control+a')
        await pg.locator('#richtext-demo [role=toolbar] button[aria-pressed]').first.click()
        ok('toolbar có aria-pressed', await pg.locator('#richtext-demo [role=toolbar] button[aria-pressed="true"]').count() >= 1)

        # ── Popover: Esc trả focus
        await go('popover')
        trig = pg.get_by_role('button', name='Hạn mức: 500.000.000 ₫')
        await trig.click()
        await pg.wait_for_timeout(150)
        ok('popover mở (aria-expanded)', await trig.get_attribute('aria-expanded') == 'true')
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(250)  # Base UI trả focus sau hiệu ứng đóng
        ok('Esc đóng + focus về nút', 'Hạn mức' in (await pg.evaluate('document.activeElement.textContent')))

        # ── Thông báo
        await go('notification-center')
        bell = pg.locator('#notif-demo button[aria-label^="Thông báo"]')
        ok('chuông đọc số chưa đọc', '3 chưa đọc' in await bell.get_attribute('aria-label'))
        await bell.click()
        await pg.get_by_role('button', name='Đánh dấu đã đọc hết').click()
        await pg.wait_for_timeout(100)
        ok('đánh dấu đã đọc hết', '0 chưa đọc' in await bell.get_attribute('aria-label'))

        ok('không có lỗi console', not errs, '; '.join(errs[:3]))
        await b.close()
    passed = sum(1 for _, c in res if c)
    print(f'{passed} / {len(res)}')
    sys.exit(0 if passed == len(res) else 1)


asyncio.run(main())
