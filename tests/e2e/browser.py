"""Chọn trình duyệt cho e2e: --browser chromium|firefox|webkit (hoặc biến BONG_BROWSER). Mặc định chromium.
Firefox / WebKit cần: python -m playwright install firefox webkit"""
import os, sys

NAME = os.environ.get('BONG_BROWSER', 'chromium')
if '--browser' in sys.argv:
    NAME = sys.argv[sys.argv.index('--browser') + 1]


async def launch(p):
    return await getattr(p, NAME).launch()
