#!/usr/bin/env python3
"""合并 demo.html + core/editor/index 为单文件演示（无 DOM 转图片依赖）。"""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
def strip_exports(text):
    text = re.sub(r'^export (function|const|async function|class) ', r'\1 ', text, flags=re.M)
    return text.replace('export const __internals', 'const __internals')
core = strip_exports((root / 'src/core.js').read_text(encoding='utf-8'))
editor = strip_exports((root / 'src/editor.js').read_text(encoding='utf-8'))
editor = '\n'.join(ln for ln in editor.splitlines() if not ln.startswith('import'))
index = (root / 'src/index.js').read_text(encoding='utf-8')
index = '\n'.join(ln for ln in index.splitlines() if not ln.startswith('import') and not ln.startswith('export {'))
lib = core + '\n' + editor + '\n' + strip_exports(index)
demo = (root / 'demo.html').read_text(encoding='utf-8')
demo = demo.replace("import { createCertDesigner, DEFAULT_TEMPLATE } from './src/index.js';", lib)
# 单文件版把 assets/ 图片内联为 data URI，双击打开不依赖外部文件
import base64, mimetypes
for asset in sorted((root / 'assets').glob('*')):
    mime = mimetypes.guess_type(asset.name)[0] or 'application/octet-stream'
    data_uri = f"data:{mime};base64," + base64.b64encode(asset.read_bytes()).decode()
    demo = demo.replace(f'assets/{asset.name}', data_uri)
out = root / 'demo-single.html'
out.write_text(demo, encoding='utf-8')
print(f'written {out} ({len(demo.encode())} bytes)')
