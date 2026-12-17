"""Kiểm tra tương tác các component trên trang docs đã build (dist/index.html).
Chạy: npm run build && python3 tests/e2e/components.py"""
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
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))

        async def go(key):
            await pg.goto(URL + '#/' + key)
            await pg.wait_for_timeout(500)

        main = pg.locator('[data-main]')

        # ── Khung docs: tìm nhanh + lọc danh mục
        await go('intro')
        await pg.locator('[data-tour=search] [role=combobox]').click()
        await pg.keyboard.type('daterange')
        await pg.wait_for_timeout(200)
        await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(400)
        ok('quick search navigates', pg.url.endswith('#/daterange'), pg.url.split('#')[-1])
        await pg.locator('nav[aria-label="Danh mục tài liệu"] input').fill('tree')
        await pg.wait_for_timeout(200)
        n = await pg.locator('nav[aria-label="Danh mục tài liệu"] a').count()
        ok('sidebar filter', 1 <= n <= 3, f'{n} link')

        # ── Select
        await go('select')
        cb = main.locator('[role=combobox]').first
        await cb.click()
        await pg.wait_for_timeout(200)
        ok('select opens listbox', await pg.locator('[role=listbox]').count() > 0)
        await pg.keyboard.press('ArrowDown')
        await pg.keyboard.press('Enter')
        await pg.wait_for_timeout(200)
        ok('select closes after pick', await pg.locator('[role=listbox]').count() == 0)
        ok('select shows value', len((await cb.inner_text()).strip()) > 0)
        # tìm kiếm không dấu
        ex = lambda title: main.locator('section section').filter(has=pg.get_by_role('heading', name=title, exact=True))
        cb2 = ex('Tìm kiếm không dấu').locator('[role=combobox]').first
        await cb2.click()
        await pg.keyboard.type('duc')
        await pg.wait_for_timeout(250)
        opts = await pg.locator('[role=option]').all_inner_texts()
        ok('accent-insensitive search', any('Đức' in o for o in opts), str(opts[:3]))
        await pg.keyboard.press('Escape')

        # ── TreeSelect
        await go('treeselect')
        await main.locator('[role=combobox]').first.click()
        await pg.wait_for_timeout(250)
        ok('treeselect shows tree', await pg.locator('[data-bong-popup] [role=treeitem]').count() > 0)
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(150)
        ok('treeselect esc closes', await pg.locator('[data-bong-popup] [role=treeitem]').count() == 0)

        # ── DateRangePicker
        await go('daterange')
        await main.locator('button[aria-haspopup=dialog]').first.click()
        await pg.wait_for_timeout(300)
        ok('daterange presets', await pg.get_by_text('Hôm nay').count() > 0)
        ok('daterange aria-expanded', await main.locator('button[aria-haspopup=dialog]').first.get_attribute('aria-expanded') == 'true')
        await pg.keyboard.press('Escape')

        # ── Checkbox / Switch / Tabs
        await go('checkbox')
        box = main.get_by_role('checkbox').first
        before = await box.get_attribute('aria-checked')
        await main.locator('label:has([role=checkbox])').first.click()
        ok('checkbox toggles', await box.get_attribute('aria-checked') != before)
        await go('tabs')
        tab = main.locator('[role=tab][aria-selected=true]').first
        t0 = (await tab.inner_text()).strip()
        await tab.focus()
        await pg.keyboard.press('ArrowRight')
        await pg.wait_for_timeout(150)
        sel = await main.locator('[role=tablist]').first.locator('[role=tab][aria-selected=true]').inner_text()
        ok('tabs arrow key', sel.strip() != t0, f"{t0.splitlines()[0]} → {sel.strip().splitlines()[0]}")

        # ── Dialog: alert (không đóng bằng Esc) + modal form (autofocus, Esc, trả focus)
        await go('dialog')
        inside = lambda role: pg.evaluate(f"() => !!document.activeElement.closest('[role={role}]')")
        trig = main.get_by_role('button', name='Xoá rủi ro')
        await trig.click()
        await pg.wait_for_timeout(300)
        ok('alertdialog opens', await pg.get_by_role('alertdialog').count() == 1)
        ok('alertdialog focus inside', await inside('alertdialog'))
        for _ in range(5):  # Base UI chuyển focus từ "focus guard" về đầu hộp thoại sau 1 nhịp → đợi giữa các lần Tab
            await pg.keyboard.press('Tab')
            await pg.wait_for_timeout(60)
        ok('alertdialog focus trapped', await inside('alertdialog'))
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(200)
        ok('alertdialog ignores Esc', await pg.get_by_role('alertdialog').count() == 1)
        await pg.get_by_role('alertdialog').get_by_role('button', name='Hủy').click()
        await pg.wait_for_timeout(300)
        ok('alertdialog closes + focus returns', await pg.get_by_role('alertdialog').count() == 0 and await trig.evaluate('e => e === document.activeElement'))
        trig = main.get_by_role('button', name='Tạo rủi ro')
        await trig.click()
        await pg.wait_for_timeout(300)
        ok('modal autofocus input', await pg.evaluate("() => document.activeElement.placeholder === 'Nhập tên rủi ro'"))
        for _ in range(9):
            await pg.keyboard.press('Tab')
            await pg.wait_for_timeout(60)
        ok('modal focus trapped', await inside('dialog'))
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(350)
        ok('modal Esc closes + focus returns', await pg.get_by_role('dialog').count() == 0 and await trig.evaluate('e => e === document.activeElement'))

        # ── Drawer
        await go('drawer')
        await main.get_by_role('button', name='Mở Drawer phải').click()
        await pg.wait_for_timeout(350)
        ok('drawer opens', await pg.get_by_role('dialog').count() == 1)
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(350)

        # ── Toast
        await go('toast')
        await main.locator('button').first.click()
        await pg.wait_for_timeout(300)
        ok('toast shows', await pg.locator('[role=status], [role=alert]').count() > 0)

        # ── Tour
        await go('tour')
        await main.get_by_role('button', name='Bắt đầu tour').click()
        await pg.wait_for_timeout(500)
        dlg = pg.get_by_role('dialog')
        ok('tour welcome step', 'Chào mừng' in await dlg.inner_text())
        for want in ['Tìm trong tài liệu', 'Danh mục theo nhóm']:
            await pg.keyboard.press('ArrowRight')
            await pg.wait_for_timeout(700)
            ok(f'tour step: {want}', want in await pg.get_by_role('dialog').inner_text())
        box = await pg.get_by_role('dialog').bounding_box()
        nav = await pg.locator('[data-tour=sidenav]').bounding_box()
        ok('tour popover beside sidenav (placement right)', box and nav['x'] + nav['width'] <= box['x'] <= nav['x'] + nav['width'] + 30 and box['y'] + box['height'] <= 900, str(box))
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(300)
        ok('tour closes', await pg.get_by_role('dialog').count() == 0)

        # ── Sortable: kéo mục 1 xuống dưới mục 3
        await go('sortable')
        items = main.locator('[draggable=true]')
        first = (await items.nth(0).inner_text()).strip()
        await items.nth(0).drag_to(items.nth(2))
        await pg.wait_for_timeout(300)
        after = [t.strip() for t in await items.all_inner_texts()]
        ok('sortable drag reorders', after and after[0] != first, f'{first!r} → {after[:3]}')

        # ── DataGrid: xuất rồi nhập lại chính file đó
        await go('datagrid')
        full = pg.locator('#dg-full')
        await full.get_by_role('button', name='Xuất').click()
        async with pg.expect_download() as dl:
            await pg.get_by_role('menuitem', name='Excel (.xlsx)').click()
        path = '/tmp/bong-roundtrip.xlsx'
        await (await dl.value).save_as(path)
        async with pg.expect_file_chooser() as fc:
            await full.get_by_role('button', name='Nhập').click()
        await (await fc.value).set_files(path)
        await pg.wait_for_timeout(1200)
        t = await pg.get_by_role('dialog').last.inner_text()
        ok('import preview opens', 'RR-' in t, t.split('\n')[0])
        await pg.keyboard.press('Escape')

        # ── Checkbox header thẳng hàng với checkbox ở dòng (DataGrid thường + TreeGrid)
        await go('datagrid')
        for gid in ['dg-full', 'dg-tree']:
            grid = pg.locator('#' + gid)
            await grid.scroll_into_view_if_needed()
            await pg.wait_for_timeout(900)
            cx = "e => { const r = e.closest('label').getBoundingClientRect(), c = e.closest('th,td').getBoundingClientRect(); return r.x + r.width / 2 - c.x }"
            h = await grid.locator('thead input[type=checkbox]').first.evaluate(cx)
            bd = await grid.locator('tbody input[type=checkbox]').first.evaluate(cx)
            ok(f'{gid} header checkbox aligned', abs(h - bd) <= 1, f'head {h:.0f} / body {bd:.0f}')

        # ── Bộ lọc nâng cao: dropdown logic, phép “Thuộc” danh sách, xem trước số dòng
        full = pg.locator('#dg-full')
        await full.scroll_into_view_if_needed()
        await full.get_by_role('button', name='Bộ lọc').first.click()
        await pg.wait_for_timeout(400)
        dlg = pg.get_by_role('dialog')
        await dlg.locator('[role=combobox]').first.click()
        await pg.wait_for_timeout(200)
        n_logic = await pg.get_by_role('option').count()
        await pg.get_by_role('option', name='Không thoả điều kiện nào (KHÔNG … HOẶC)').click()
        ok('logic dropdown (4 kiểu)', n_logic == 4 and 'KHÔNG' in await dlg.locator('[role=combobox]').first.inner_text())
        await dlg.locator('[role=combobox]').first.click()
        await pg.get_by_role('option', name='Thoả tất cả điều kiện (VÀ)').click()
        await dlg.get_by_label('Phép so sánh').first.click()
        await pg.get_by_role('option', name='Thuộc', exact=True).click()
        await dlg.get_by_placeholder('Nhiều giá trị, ngăn bằng dấu phẩy').fill('RR-1001, rr-1002')
        await pg.wait_for_timeout(300)
        prev = await dlg.inner_text()
        ok('filter preview count', 'Khớp 2 / 64' in prev, next((l for l in prev.split('\n') if 'Khớp' in l), ''))
        await dlg.get_by_role('checkbox', name='Bật / tắt điều kiện').first.click()
        await pg.wait_for_timeout(200)
        ok('disable condition → all rows', 'Khớp 64 / 64' in await dlg.inner_text())
        await dlg.get_by_role('checkbox', name='Bật / tắt điều kiện').first.click()
        await dlg.get_by_role('button', name='Áp dụng').click()
        await pg.wait_for_timeout(400)
        ok('filter applied to grid', await full.locator('tbody tr[aria-rowindex]').count() == 2 or (await full.locator('tbody td[role=gridcell]').filter(has_text='RR-10').count()) == 2)

        # ── Select / TreeSelect mở được bên trong Dialog (lớp popup trên dialog)
        await go('dialog')
        await main.get_by_role('button', name='Tạo rủi ro').click()
        await pg.wait_for_timeout(300)
        await pg.get_by_role('dialog').locator('[role=combobox]').first.click()
        await pg.wait_for_timeout(300)
        item = pg.locator('[data-bong-popup] [role=treeitem]').first
        top = await item.evaluate("e => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && !!t.closest('[data-bong-popup]') }")
        ok('popup inside dialog is on top', top)
        await pg.keyboard.press('Escape')
        await pg.keyboard.press('Escape')
        await pg.wait_for_timeout(300)

        # ── DateRangePicker: Tùy chọn xoá khoảng cũ, chọn tay giữ Tùy chọn, màn chọn năm 3 năm gần nhất
        await go('daterange')
        inline = ex('Inline')
        await inline.get_by_role('button', name='Năm nay').click()
        ok('preset pressed', await inline.get_by_role('button', name='Năm nay').get_attribute('aria-pressed') == 'true')
        await inline.get_by_role('button', name='Tùy chọn').click()
        await pg.wait_for_timeout(150)
        ok('custom clears range', await inline.get_by_role('button', name='Đồng ý').is_disabled())
        days = inline.locator('section').first
        await days.get_by_text('1', exact=True).first.click()
        await days.get_by_text('31', exact=True).last.click()
        await pg.wait_for_timeout(150)
        ok('manual pick keeps “Tùy chọn”', await inline.get_by_role('button', name='Tùy chọn').get_attribute('aria-pressed') == 'true')
        import datetime
        y = datetime.date.today().year
        await inline.get_by_role('button', name=str(y), exact=True).first.click()
        await pg.wait_for_timeout(200)
        years = [t.split('\n')[0].strip() for t in await inline.locator('button[aria-pressed]').all_inner_texts()]
        years = [t for t in years if t.isdigit()]
        ok('year view = 3 recent years', years[:3] == [str(y), str(y - 1), str(y - 2)], str(years))

        ok('no page errors', not errs, str(errs[:3]))
        await b.close()


asyncio.run(main())
print(sum(1 for r in res if r[1]), '/', len(res))
sys.exit(0 if all(r[1] for r in res) else 1)
