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
from inline_assets import inline_assets
demo = inline_assets(demo)
out = root / 'demo-single.html'
out.write_text(demo, encoding='utf-8')
print(f'written {out} ({len(demo.encode())} bytes)')
