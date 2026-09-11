from pathlib import Path

path = Path('scripts/patch_dashboard_data.py')
text = path.read_text()
old = 'raise SystemExit('
if old in text:
    text = text.replace(old, 'print(')
    path.write_text(text)
    print('made dashboard patch idempotent when a target was already normalized')
else:
    print('dashboard patch already idempotent')
