import asyncio, time
from playwright.async_api import async_playwright
from browser import launch, NAME as BROWSER
import os, sys
URL=os.environ.get('BONG_URL','file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'../../dist/index.html')))
res=[]
def ok(name, cond, info=''): res.append((name, bool(cond), info)); print(('PASS' if cond else 'FAIL'), name, info)
async def main():
  async with async_playwright() as p:
    b=await launch(p); ctx=await b.new_context(viewport={'width':1500,'height':1000}, accept_downloads=True)
    pg=await ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type=='error' and errs.append(m.text))
    await pg.goto(URL+'#/datagrid'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(1200)
    full=pg.locator('#dg-full')
    # 1 sửa ô + validate minLength
    title=full.locator('tbody td[role=gridcell]').nth(1)
    old=(await title.inner_text()).strip()
    await title.dblclick(); await pg.wait_for_timeout(200)
    await pg.keyboard.press('Control+A'); await pg.keyboard.type('abc'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(250)
    ok('edit + minLength invalid', await title.get_attribute('aria-invalid')=='true', (await title.inner_text()).strip())
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    ok('esc cancels invalid edit', (await title.inner_text()).strip()==old and await title.get_attribute('aria-invalid') is None)
    # 2 undo / redo trên sửa hợp lệ
    await title.dblclick(); await pg.wait_for_timeout(200)
    await pg.keyboard.press('Control+A'); await pg.keyboard.type('Rủi ro mới hợp lệ'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(250)
    ok('valid edit committed + dirty', (await title.inner_text()).strip()=='Rủi ro mới hợp lệ')
    await pg.keyboard.press('Control+z'); await pg.wait_for_timeout(250)
    ok('undo restores', (await title.inner_text()).strip()==old)
    await pg.keyboard.press('Control+y'); await pg.wait_for_timeout(200)
    ok('redo', (await title.inner_text()).strip()=='Rủi ro mới hợp lệ')
    # 3 paste 2x2 vào likelihood/impact
    lk=full.locator('tbody tr').nth(0).locator('td[role=gridcell]').nth(5)
    await lk.click(); await pg.wait_for_timeout(100)
    await pg.evaluate("""() => { const dt=new DataTransfer(); dt.setData('text/plain','4\\t5\\n2\\t9'); document.activeElement.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true})) }""")
    await pg.wait_for_timeout(300)
    r0=full.locator('tbody tr').nth(0).locator('td[role=gridcell]'); r1=full.locator('tbody tr').nth(1).locator('td[role=gridcell]')
    vals=[(await r0.nth(5).inner_text()).strip(),(await r0.nth(6).inner_text()).strip(),(await r1.nth(5).inner_text()).strip(),(await r1.nth(6).inner_text()).strip()]
    ok('paste TSV 2x2', vals[:3]==['4','5','2'], str(vals))
    ok('paste out-of-range -> invalid', await r1.nth(6).get_attribute('aria-invalid')=='true')
    ok('expression recomputed (score)', (await r0.nth(7).inner_text()).strip()=='20', (await r0.nth(7).inner_text()).strip())
    # range select status bar
    await r0.nth(5).click(); await pg.keyboard.press('Shift+ArrowDown'); await pg.keyboard.press('Shift+ArrowRight'); await pg.wait_for_timeout(200)
    st=await full.inner_text()
    ok('status bar range stats', 'Tổng' in st and ('TB' in st or 'Trung bình' in st))
    # 4 export xlsx
    await full.get_by_role('button', name='Xuất').click(); await pg.wait_for_timeout(200)
    async with pg.expect_download() as dl:
      await pg.get_by_role('menuitem', name='Excel (.xlsx)').click()
    d=await dl.value; await d.save_as('/tmp/bong-full.xlsx'); ok('xlsx downloaded', True, d.suggested_filename)
    # filter menu
    await pg.keyboard.press('Escape')
    # 5 big
    big=pg.locator('#dg-big'); await big.scroll_into_view_if_needed()
    await big.get_by_role('button', name='Sinh 100.000 dòng').click(); await pg.wait_for_timeout(1500)
    n=await big.locator('tbody tr').count(); txt=await big.inner_text()
    ok('virtual 100k renders few rows', 0<n<120 and '100.000' in txt, f'{n} tr')
    t0=time.time(); await big.locator('th[data-col="amount"]').click(); await pg.wait_for_timeout(100); el=time.time()-t0
    ok('sort 100k', el<3, f'{el:.2f}s')
    sc=big.locator('.overflow-auto').first
    await big.locator('[role=grid]').evaluate('e=>e.scrollTop=1500000'); await pg.wait_for_timeout(400)
    cells=await big.locator('tbody td[aria-colindex]').count()
    ok('virtual columns', cells < 40*40, f'{cells} td')
    # 6 server
    sv=pg.locator('#dg-server'); await sv.scroll_into_view_if_needed(); await pg.wait_for_timeout(1200)
    ok('server rows loaded', await sv.locator('tbody tr').count()>10)
    inp=sv.locator('input[type=search], input[placeholder^="Tìm"]').first
    await inp.fill('t'); await pg.wait_for_timeout(300); await inp.fill('tin'); await pg.wait_for_timeout(100); await inp.fill('tin dung'); await pg.wait_for_timeout(1400)
    log=await sv.inner_text()
    ok('server search applied', 'q=tin%20dung' in log, '')
    await sv.locator('th[data-col="loss"]').click(); await pg.wait_for_timeout(120); await sv.locator('th[data-col="loss"]').click(); await pg.wait_for_timeout(1200)
    log=await sv.inner_text(); ok('request cancellation (aborted seen)', 'aborted' in log)
    # 7 realtime
    lv=pg.locator('#dg-live'); await lv.scroll_into_view_if_needed()
    await lv.get_by_role('button', name='Bắt đầu cập nhật').click(); await pg.wait_for_timeout(2500)
    ok('realtime updates', '+' in await lv.locator('tbody').inner_text() or '-' in await lv.locator('tbody').inner_text())
    await lv.get_by_role('button', name='Dừng').click()
    # 8 row edit
    rw=pg.locator('#dg-row'); await rw.scroll_into_view_if_needed()
    await rw.locator('tbody tr').nth(0).locator('td[role=gridcell]').nth(1).dblclick(); await pg.wait_for_timeout(300)
    ninp=await rw.locator('tbody tr').nth(0).locator('input').count()
    ok('row edit opens all editors', ninp>=5, f'{ninp} inputs')
    await pg.keyboard.press('Escape')
    # 3 tree lazy
    tr=pg.locator('#dg-tree'); await tr.scroll_into_view_if_needed()
    await tr.locator('tr', has_text='Khối Tín dụng').locator('button').first.click(); await pg.wait_for_timeout(1200)
    ok('lazy loadChildren', 'Tổ Kiểm soát' in await tr.inner_text())
    # 11 i18n
    i18=pg.locator('#dg-i18n'); await i18.scroll_into_view_if_needed()
    await i18.get_by_text('English (en-US)').click(); await pg.wait_for_timeout(300)
    t=await i18.inner_text(); ok('locale en-US', '$' in t and 'Search' in (await i18.get_by_role('textbox').first.get_attribute('placeholder') or ''), '')
    await i18.locator('label:has-text("RTL")').click(); await pg.wait_for_timeout(200)
    ok('RTL dir', await i18.locator('[dir=rtl]').count()>0)
    await i18.locator('input[type=range]').fill('30'); await pg.wait_for_timeout(500)
    ok('responsive card mode', await i18.locator('[role=list]').count()>0)
    # group panel present
    ok('group panel chips', await pg.locator('#dg-group').get_by_text('Mức độ').count()>0)
    ok('no page errors', not errs, str(errs[:3]))
    await b.close()
asyncio.run(main())
print(sum(1 for r in res if r[1]), '/', len(res)); sys.exit(0 if all(r[1] for r in res) else 1)
