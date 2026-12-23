"""Chạy toàn bộ test trình duyệt. Yêu cầu: pip install playwright pillow && playwright install chromium; npm run build trước.
  python3 tests/e2e/run.py [--browser chromium|firefox|webkit]"""
import os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__))
code = 0
for f in ['datagrid.py', 'components.py', 'layout.py', 'forms.py', 'advanced.py', 'media.py', 'more.py', 'a11y.py', 'visual.py']:
    print(f'\n━━ {f}')
    code |= subprocess.call([sys.executable, os.path.join(here, f), *sys.argv[1:]])
sys.exit(code)
