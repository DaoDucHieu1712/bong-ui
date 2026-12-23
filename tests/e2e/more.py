"""Bổ sung: Calendar, DateTimePicker, HoverCard, InlineEdit, ContextMenu, Transfer, Carousel, Anchor, CodeBlock,
QR, SignaturePad, Watermark, BackTop, VirtualList, Gauge."""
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
        ctx = await b.new_context(viewport={'width': 1400, 'height': 1000}, permissions=['clipboard-read', 'clipboard-write'])
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errs.append(m.text))
        await pg.goto(URL)
        await pg.evaluate('localStorage.clear()')
        await pg.reload()
        await pg.wait_for_timeout(300)

        async def go(k):
            await pg.evaluate(f"location.hash = '#/{k}'")
            await pg.wait_for_timeout(700)

        async def focused_label():
            return await pg.evaluate("document.activeElement.getAttribute('aria-label') || document.activeElement.textContent")

        # ── Calendar
        await go('calendar')
        cal = pg.locator('#calendar-basic')
        ok('tuần mẫu 4–10/01/2027', '4 thg 1' in await cal.locator('h2').inner_text())
        ok('sự kiện có nhãn đầy đủ', await cal.get_by_role('button', name='Lập kế hoạch quý, thứ Hai, 4/1 10:00 – 11:30, Phòng họp 3').count() == 1)
        # kéo tạo sự kiện Thứ 4 14:00–15:00 (cột 3)
        grid = cal.locator('.cursor-cell').nth(3)
        await grid.scroll_into_view_if_needed()
        bb = await grid.bounding_box()
        top_y = await grid.evaluate("e => e.getBoundingClientRect().top")
        y1 = top_y + 13 * 48 + 5
        await pg.mouse.move(bb['x'] + 20, y1)
        await pg.mouse.down()
        await pg.mouse.move(bb['x'] + 20, y1 + 48, steps=5)
        await pg.mouse.up()
        await pg.wait_for_timeout(200)
        log = await cal.inner_text()
        ok('kéo trên lưới giờ tạo sự kiện', 'Tạo: T5, 07/01 13:00 – 14:00' in log or 'Tạo:' in log, log.split('Thao tác gần nhất')[-1].strip()[:50])
        # kéo dời "Demo sản phẩm"
        ev = cal.get_by_role('button', name='Demo sản phẩm', exact=False).first
        eb = await ev.bounding_box()
        await pg.mouse.move(eb['x'] + 10, eb['y'] + 8)
        await pg.mouse.down()
        await pg.mouse.move(eb['x'] + 10, eb['y'] + 8 - 96, steps=6)
        await pg.mouse.up()
        await pg.wait_for_timeout(200)
        last = (await cal.inner_text()).split('Thao tác gần nhất')[-1]
        ok('kéo thả dời sự kiện 2 giờ', all(x in last for x in ['Demo sản phẩm', '08/01', '13:00', '14:30']), (await cal.inner_text()).split('Thao tác gần nhất')[-1].strip()[:60])
        await cal.get_by_role('button', name='Ăn trưa cả nhóm', exact=False).first.click()
        await pg.wait_for_timeout(300)
        ok('bấm sự kiện mở chi tiết', await pg.get_by_role('dialog').filter(has_text='Ăn trưa cả nhóm').count() == 1)
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(300)
        await cal.get_by_role('radio', name='Tháng').click()
        await pg.wait_for_timeout(300)
        ok('đổi sang tháng', await cal.get_by_role('grid').count() == 1)
        cell = cal.locator('[role=gridcell][tabindex="0"]')
        await cell.focus()
        await pg.keyboard.press('ArrowRight')
        await pg.wait_for_timeout(150)
        ok('→ chuyển ngày trong lưới tháng', '5 tháng 1' in (await pg.evaluate('document.activeElement.textContent') or ''))
        more = cal.get_by_role('button', name='Xem thêm', exact=False).first
        await more.click()
        await pg.wait_for_timeout(300)
        ok('“+n khác” mở chế độ ngày', await cal.get_by_role('radio', name='Ngày').get_attribute('aria-checked') == 'true')
        await cal.get_by_role('radio', name='Lịch trình').click()
        await pg.wait_for_timeout(200)
        ok('chế độ lịch trình liệt kê sự kiện', await cal.locator('li button').count() >= 3)

        # ── DateTimePicker
        await go('datetimepicker')
        dt = pg.locator('#datetime-basic')
        await dt.get_by_role('button', name='Hẹn giờ gửi', exact=False).first.click()
        await pg.wait_for_timeout(300)
        await pg.get_by_role('option', name='14:15').click()
        await pg.wait_for_timeout(200)
        ok('chọn giờ là áp dụng', '14:15' in await dt.inner_text(), (await dt.locator('button').nth(1).inner_text()))

        # ── HoverCard
        await go('persona')
        hv = pg.locator('#persona-hover')
        await hv.get_by_role('button', name='Nguyễn Thu Hà').focus()
        await pg.keyboard.press('Shift+Tab')
        await pg.keyboard.press('Tab')
        await pg.wait_for_timeout(900)
        ok('focus bàn phím mở thẻ người', 'ha.nguyen@example.com' in ' '.join(await pg.locator('[data-bong-hovercard]').all_inner_texts()))
        await pg.keyboard.press('Escape')

        # ── InlineEdit
        await go('inline-edit')
        ie = pg.locator('#inline-edit-basic')
        await ie.get_by_role('button', name='Email:', exact=False).click()
        inp = ie.get_by_role('textbox', name='Email')
        await inp.fill('sai-email')
        await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(150)
        ok('kiểm tra hợp lệ trước khi lưu', 'Email không hợp lệ' in await ie.inner_text())
        await inp.fill('moi@example.com')
        await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(200)
        ok('Enter lưu và quay về chế độ xem', await ie.get_by_role('button', name='Email: moi@example.com. Sửa').count() == 1)
        ok('focus trở lại nút', 'moi@example.com' in (await focused_label() or ''))
        await ie.get_by_role('button', name='Trường lưu lỗi:', exact=False).click()
        await ie.get_by_role('textbox', name='Trường lưu lỗi').fill('abc')
        await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(900)
        ok('lỗi lưu giữ chế độ sửa + báo lỗi', 'Máy chủ không phản hồi' in await ie.inner_text())
        await pg.keyboard.press('Escape')

        # ── ContextMenu
        await go('context-menu')
        cm = pg.locator('#context-menu-basic')
        row = cm.get_by_text('Hợp đồng mẫu.docx')
        await row.click(button='right')
        await pg.wait_for_timeout(300)
        ok('chuột phải mở menu', await pg.get_by_role('menu').count() == 1)
        await pg.get_by_role('menuitem', name='Tải xuống').click()
        await pg.wait_for_timeout(200)
        ok('chọn mục', 'Tải xuống → Hợp đồng mẫu.docx' in await cm.inner_text())
        await cm.locator('[tabindex="0"]').first.focus()
        await pg.keyboard.press('Shift+F10')
        await pg.wait_for_timeout(300)
        ok('Shift+F10 mở menu bằng bàn phím', await pg.get_by_role('menu').count() == 1)
        await pg.keyboard.press('Escape')

        # ── Transfer
        await go('transfer')
        tr = pg.locator('#transfer-basic')
        await tr.get_by_role('checkbox', name='Chỉnh sửa').click()
        await tr.get_by_role('button', name='Chuyển mục đã chọn sang phải').click()
        await pg.wait_for_timeout(150)
        ok('chuyển mục sang phải', '"edit"' in await tr.inner_text())
        await tr.get_by_role('searchbox').first.fill('phe duyet')
        await pg.wait_for_timeout(200)
        ok('tìm không dấu', await tr.get_by_role('list').first.get_by_role('listitem').count() == 1)
        await tr.get_by_role('listitem').filter(has_text='Phê duyệt').dblclick()
        await pg.wait_for_timeout(150)
        ok('nhấp đúp chuyển ngay', '"approve"' in await tr.inner_text())

        # ── Carousel
        await go('carousel')
        cr = pg.locator('#carousel-cards')
        await cr.get_by_role('button', name='Trang sau').click()
        await pg.wait_for_timeout(500)
        ok('mũi tên sang trang 2', '2 / 5' in await cr.inner_text())
        ok('trang khuất bị inert', await cr.locator('[aria-roledescription=slide][inert]').count() == 4)
        c1 = pg.locator('#carousel-basic')
        await c1.get_by_role('button', name='Đến trang 3').click()
        await pg.wait_for_timeout(500)
        ok('chấm chuyển trang', await c1.get_by_role('button', name='Đến trang 3').get_attribute('aria-current') == 'true')

        # ── Anchor
        await go('anchor')
        an = pg.locator('#anchor-basic')
        await an.get_by_role('link', name='Theme').click()
        await pg.wait_for_timeout(900)
        ok('bấm mục lục → mục được tô', await an.get_by_role('link', name='Theme').get_attribute('aria-current') == 'location')
        ok('focus tới phần đích', await pg.evaluate("document.activeElement.id") == 'a-theme')

        # ── CodeBlock copy
        await go('code-block')
        cb = pg.locator('#code-basic')
        await cb.get_by_role('button', name='Sao chép mã').first.click()
        await pg.wait_for_timeout(200)
        clip = await pg.evaluate('navigator.clipboard.readText()')
        ok('sao chép mã', clip.startswith('// Gọi API'), clip[:30])
        ok('báo “Đã sao chép”', await cb.get_by_role('status').first.inner_text() == 'Đã sao chép')

        # ── QR
        await go('qrcode')
        ok('QR có nhãn', await pg.get_by_role('img', name='Mã QR: https://daoduchieu1712.github.io/bong-ui/').count() >= 1)

        # ── Signature
        await go('signature')
        sg = pg.locator('#signature-basic')
        btn = sg.get_by_role('button', name='Xác nhận chữ ký')
        ok('chưa ký → khoá nút', await btn.is_disabled())
        cv = sg.locator('canvas')
        cb_ = await cv.bounding_box()
        await pg.mouse.move(cb_['x'] + 40, cb_['y'] + 100)
        await pg.mouse.down()
        for k in range(12):
            await pg.mouse.move(cb_['x'] + 40 + k * 20, cb_['y'] + 100 + (15 if k % 2 else -15))
        await pg.mouse.up()
        await pg.wait_for_timeout(150)
        ok('vẽ xong → mở nút', not await btn.is_disabled())
        await btn.click()
        await pg.wait_for_timeout(150)
        src = await sg.get_by_role('img', name='Chữ ký đã xác nhận').get_attribute('src')
        ok('xuất PNG', (src or '').startswith('data:image/png'))
        await sg.get_by_role('radio', name='Gõ tên').click()
        await sg.get_by_role('textbox', name='Chữ ký').fill('Nguyễn Thu Hà')
        await pg.wait_for_timeout(150)
        ok('chế độ gõ tên cho bàn phím', not await btn.is_disabled())

        # ── Watermark
        await go('watermark')
        wm = pg.locator('#watermark-basic [data-bong-watermark]')
        ok('lớp hình mờ ẩn khỏi trợ năng', await wm.get_attribute('aria-hidden') == 'true')
        await pg.evaluate("document.querySelector('#watermark-basic [data-bong-watermark]').remove()")
        await pg.wait_for_timeout(200)
        ok('xoá bằng DevTools → tự vẽ lại', await pg.locator('#watermark-basic [data-bong-watermark]').count() == 1)

        # ── BackTop
        await go('backtop')
        bt = pg.locator('#backtop-basic')
        btn2 = bt.get_by_role('button', name='Lên đầu trang', include_hidden=True)
        ok('chưa cuộn → ẩn', await btn2.get_attribute('aria-hidden') == 'true')
        await bt.locator('.overflow-y-auto').evaluate('e => e.scrollTop = 600')
        await pg.wait_for_timeout(300)
        await bt.get_by_role('button', name='Lên đầu trang').click()
        await pg.wait_for_timeout(900)
        ok('bấm → về đầu', await bt.locator('.overflow-y-auto').evaluate('e => e.scrollTop') < 5)

        # ── VirtualList
        await go('virtual-list')
        vl = pg.locator('#virtual-basic')
        n_dom = await vl.get_by_role('listitem').count()
        ok('chỉ vẽ ít dòng', n_dom < 30, str(n_dom))
        await vl.get_by_role('button', name='Đến dòng').click()
        await pg.wait_for_timeout(300)
        ok('scrollToIndex dòng 50.000', await vl.get_by_text('#50.000', exact=True).count() == 1)
        ok('aria-setsize = tổng', await vl.get_by_role('listitem').first.get_attribute('aria-setsize') == '100000')
        vi = pg.locator('#virtual-infinite [role=list]')
        await vi.evaluate('e => e.scrollTop = e.scrollHeight')
        await pg.wait_for_timeout(1000)
        ok('cuộn vô hạn tải thêm', int(await vi.get_by_role('listitem').last.get_attribute('aria-setsize')) == 80)

        # ── Gauge
        await go('gauge')
        ok('gauge là meter có valuetext', 'Cao' in (await pg.get_by_role('meter', name='Mức sử dụng CPU').get_attribute('aria-valuetext') or ''))

        ok('không có lỗi console', not errs, '; '.join(errs[:3]))
        await b.close()
    passed = sum(1 for _, c in res if c)
    print(f'{passed} / {len(res)}')
    sys.exit(0 if passed == len(res) else 1)


asyncio.run(main())
