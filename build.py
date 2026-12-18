#!/usr/bin/env python3
"""Packs src/ (code + arena art) into the single file index.html.   Run:  python3 build.py"""
import base64, pathlib
root = pathlib.Path(__file__).parent; src = root / 'src'
art = '\n'.join(f'<script type="text/plain" id="art-{f.stem}">{base64.b64encode(f.read_bytes()).decode()}</script>' for f in sorted((src / 'art').rglob('*.webp')))
import time
html = (src / 'game.html').read_text().replace('/*__BUILD__*/', time.strftime('%m%d-%H%M'))
for mark, text in (('/*__STYLE__*/', (src / 'style.css').read_text()), ('<!--__ART__-->', art), ('/*__SCRIPT__*/', (src / 'game.js').read_text()), ('/*__SKINS__*/[]', (src / 'skins.json').read_text())):
    html = html.replace(mark, text)
(root / 'index.html').write_text(html); print(f'index.html: {len(html) / 1e6:.1f} MB')
