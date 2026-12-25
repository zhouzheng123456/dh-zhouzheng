#!/usr/bin/env python3
"""构建 dist：ESM + UMD + Vue ESM（vue 外部依赖），零构建工具依赖。"""
import pathlib, re, json
from inline_assets import inline_assets

root = pathlib.Path(__file__).resolve().parent.parent
dist = root / 'dist'
dist.mkdir(exist_ok=True)

def strip(src: str) -> str:
    lines = []
    for ln in src.splitlines():
        if ln.startswith('import ') or ln.startswith('export {'):
            continue
        ln = re.sub(r'^export (const|function|class) ', r'\1 ', ln)
        ln = re.sub(r'^export default .*;$', '', ln)
        lines.append(ln)
    return '\n'.join(lines)

# Vite moves optimized dependencies away from their original assets directory.
core_module = inline_assets((root / 'src/core.js').read_text(encoding='utf-8'))
if core_module.count('data:image/') != 6 or '../assets/' in core_module:
    raise ValueError('Expected six embedded certificate images')
(dist / 'core.js').write_text(core_module, encoding='utf-8')
(dist / 'editor.js').write_bytes((root / 'src/editor.js').read_bytes())
core = strip(core_module)
editor = strip((root / 'src/editor.js').read_text(encoding='utf-8'))
index = strip((root / 'src/index.js').read_text(encoding='utf-8'))
vue = strip((root / 'src/vue.js').read_text(encoding='utf-8'))
body = '\n'.join([core, editor, index])
exports = ('SCHEMA_VERSION, TEMPLATE_WIDTH, TEMPLATE_HEIGHT, DEFAULT_TEMPLATE, '
           'migrateTemplate, fieldText, isFieldVisible, createCertRenderer, '
           'attachCertEditor, openCertEditorModal, createCertDesigner')
version = json.loads((root / 'package.json').read_text(encoding='utf-8'))['version']
banner = f'/* cert-designer {version} | 纯 JS 证书设计器，零依赖 */\n'

(dist / 'cert-designer.esm.js').write_text(
    banner + body + f'\nexport {{ {exports} }};\n', encoding='utf-8')
(dist / 'cert-designer.umd.js').write_text(
    banner + '(function (global, factory) {\n'
    '  typeof exports === "object" && typeof module !== "undefined" ? factory(exports) :\n'
    '  typeof define === "function" && define.amd ? define(["exports"], factory) :\n'
    '  (global = global || self, factory(global.CertDesigner = {}));\n'
    '})(this, function (exports) {\n"use strict";\n'
    + body
    + '\n' + '\n'.join(f'exports.{name.strip()} = {name.strip()};' for name in exports.split(','))
    + '\n});\n', encoding='utf-8')
(dist / 'cert-designer.vue.esm.js').write_text(
    banner
    + "import { defineComponent, h, onMounted, onBeforeUnmount, ref, watch } from 'vue';\n"
    + body + '\n' + vue + '\nexport { CertDesigner };\nexport default CertDesigner;\n',
    encoding='utf-8')
(dist / 'cert-designer.cjs').write_bytes((dist / 'cert-designer.umd.js').read_bytes())
for f in sorted(dist.iterdir()):
    print(f.name, f.stat().st_size)
