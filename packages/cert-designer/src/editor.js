/**
 * @cert-designer/editor 编辑层
 * 等分虚拟网格 + 拖拽吸附 + 双击改字 + 属性面板。
 * 只在后台模板配置页引入，下载页不打包这一层。
 */
import { createCertRenderer, TEMPLATE_WIDTH, TEMPLATE_HEIGHT } from './core.js';

export function attachCertEditor(renderer, container, opts = {}) {
  const { template, fieldEls, hooks, onChange } = renderer._state;
  const grid = { show: true, cols: 48, snap: true, ...(opts.grid || {}) }; // 480/48=10px 一格
  let selectedKey = null;
  const gridCell = () => TEMPLATE_WIDTH / grid.cols;

  if (!opts.panelHost) container.style.cssText += ';display:flex;gap:16px;align-items:flex-start;';
  const panel = document.createElement('div');
  panel.className = 'cd-field-panel';
  panel.style.cssText =
    (opts.panelHost
      ? 'width:100%;height:100%;overflow:hidden;display:flex;flex-direction:column;'
      : 'flex:1;min-width:300px;max-height:92vh;overflow:hidden;display:flex;flex-direction:column;') +
    'background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px;box-sizing:border-box;' +
    'font-size:12px;font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;';
  if (!document.getElementById('cd-panel-style')) {
    const st = document.createElement('style');
    st.id = 'cd-panel-style';
    st.textContent =
      '.cd-field-panel b{color:#94a3b8;font-weight:600}' +
      '.cd-field-panel input[type=text],.cd-field-panel input[type=number],.cd-field-panel select{' +
      'height:28px;box-sizing:border-box;padding:4px 8px;border:1px solid #cbd5e1;border-radius:7px;' +
      'background:#f8fafc;color:#1e293b;font-size:12px;outline:none;transition:border-color .15s,box-shadow .15s,background .15s}' +
      '.cd-field-panel input[type=text]:focus,.cd-field-panel input[type=number]:focus,.cd-field-panel select:focus{' +
      'border-color:#1338f4;background:#fff;box-shadow:0 0 0 3px rgba(19,56,244,.15)}' +
      '.cd-field-panel input[type=checkbox]{width:14px;height:14px;accent-color:#1338f4;vertical-align:-2px;cursor:pointer}' +
      '.cd-field-panel input[type=color]{width:36px;height:28px;padding:2px;border:1px solid #cbd5e1;border-radius:7px;background:#f8fafc;cursor:pointer}' +
      '.cd-field-panel textarea:focus{border-color:#1338f4;background:#fff;box-shadow:0 0 0 3px rgba(19,56,244,.15)}' +
      '.cd-field-panel label{display:inline-flex;align-items:center;gap:4px;color:#64748b;cursor:pointer}';
    document.head.appendChild(st);
  }
  (opts.panelHost || container).appendChild(panel);

  const gridEl = document.createElement('div');
  gridEl.className = 'cd-grid';
  renderer.stage.appendChild(gridEl);
  const centerX = document.createElement('div');
  const centerY = document.createElement('div');
  renderer.stage.append(centerX, centerY);

  function renderGrid() {
    const g = gridCell();
    gridEl.style.cssText =
      'position:absolute;inset:0;pointer-events:none;z-index:999;' +
      (grid.show ? '' : 'display:none;') +
      'background-image:' +
      'linear-gradient(to right, rgba(19,56,244,.55) 1px, transparent 1px),' +
      'linear-gradient(to bottom, rgba(19,56,244,.55) 1px, transparent 1px),' +
      'linear-gradient(to right, rgba(19,56,244,.16) 1px, transparent 1px),' +
      'linear-gradient(to bottom, rgba(19,56,244,.16) 1px, transparent 1px);' +
      `background-size:${g * 5}px ${g * 5}px, ${g * 5}px ${g * 5}px, ${g}px ${g}px, ${g}px ${g}px;`;
    centerX.style.cssText =
      `position:absolute;top:0;bottom:0;left:${TEMPLATE_WIDTH / 2}px;width:0;` +
      `border-left:1px dashed rgba(220,38,38,.65);pointer-events:none;z-index:999;${grid.show ? '' : 'display:none;'}`;
    centerY.style.cssText =
      `position:absolute;left:0;right:0;top:${TEMPLATE_HEIGHT / 2}px;height:0;` +
      `border-top:1px dashed rgba(220,38,38,.65);pointer-events:none;z-index:999;${grid.show ? '' : 'display:none;'}`;
  }

  hooks.decorateField = (el, f) => {
    el.style.cursor = 'move';
    if (selectedKey === f.key) {
      el.style.outline = '2px dashed #1338f4';
      el.style.outlineOffset = '3px';
    }
  };
  hooks.onFieldMount = (el, f) => bindDrag(el, f);
  // 已渲染的字段补绑拖拽
  template.fields.forEach((f) => {
    const el = fieldEls.get(f.key);
    if (el) bindDrag(el, f);
  });
  renderer.renderAll();

  function select(key) {
    selectedKey = key;
    renderer.renderAll();
    renderPanel();
  }

  const panelInputs = new Map();
  function syncPanelInputs(f) {
    const inputs = panelInputs.get(f.key);
    if (!inputs) return;
    if (inputs.x) inputs.x.value = f.x;
    if (inputs.y) inputs.y.value = f.y;
  }

  function bindDrag(el, f) {
    if (el._cdDragBound) return;
    el._cdDragBound = true;
    el.addEventListener('pointerdown', (e) => {
      if (el.contentEditable === 'true') return;
      select(f.key);
      const scale = renderer._state.displayScale;
      const startX = e.clientX, startY = e.clientY, ox = f.x, oy = f.y;
      const move = (ev) => {
        f.x = Math.round(ox + (ev.clientX - startX) / scale);
        f.y = Math.round(oy + (ev.clientY - startY) / scale);
        if (grid.snap) {
          const cell = gridCell();
          f.x = Math.round(Math.round(f.x / cell) * cell * 10) / 10;
          f.y = Math.round(Math.round(f.y / cell) * cell * 10) / 10;
          const cx = Math.round((TEMPLATE_WIDTH - (f.width || 300)) / 2);
          if (Math.abs(f.x - cx) <= cell / 2) f.x = cx;
        }
        renderer.renderField(f);
        syncPanelInputs(f);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        onChange(renderer.getConfig());
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      e.preventDefault();
    });
    el.addEventListener('dblclick', () => {
      if (f.type === 'image') return;
      el.contentEditable = 'true';
      el.focus();
      document.execCommand?.('selectAll', false, null);
    });
    el.addEventListener('blur', () => {
      if (el.contentEditable !== 'true') return;
      el.contentEditable = 'false';
      let text = el.textContent.trim();
      if (f.prefix && text.startsWith(f.prefix)) text = text.slice(f.prefix.length);
      if (f.suffix && text.endsWith(f.suffix)) text = text.slice(0, -f.suffix.length);
      f.value = text;
      renderer.renderAll();
      renderPanel();
      onChange(renderer.getConfig());
    });
  }

  function renderPanel() {
    panelInputs.clear();
    if (!selectedKey || !template.fields.some((f) => f.key === selectedKey)) {
      selectedKey = template.fields[0]?.key || null;
    }
    panel.innerHTML =
      '<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:6px">' +
      '<b style="font-size:14px">字段编辑</b>' +
      `<span style="color:#94a3b8;font-size:11px">${TEMPLATE_WIDTH}×${TEMPLATE_HEIGHT} · 点字段名或画布字段选中编辑</span></div>` +
      '<div style="display:flex;gap:10px;align-items:center;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;margin-bottom:6px">' +
      `<label><input type="checkbox" id="cd-grid-show" ${grid.show ? 'checked' : ''}> 网格</label>` +
      `<label><input type="checkbox" id="cd-grid-snap" ${grid.snap ? 'checked' : ''}> 吸附</label>` +
      `<label>等分 <select id="cd-grid-size" style="width:118px">${[12, 24, 48, 96].map((n) => `<option value="${n}" ${grid.cols === n ? 'selected' : ''}>横向${n}等分（${480 / n}px）</option>`).join('')}</select></label></div>` +
      '<div style="display:flex;gap:6px;align-items:center;margin-bottom:8px"><b>背景图</b>' +
      `<input type="text" id="cd-bg-url" value="${String(template.backgroundImage || '').replace(/"/g, '&quot;')}" placeholder="底图 URL，留空用 CSS 边框" style="flex:1;min-width:0"></div>` +
      '<div class="cd-field-list" style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:8px"></div>' +
      '<div class="cd-field-editor"></div>';
    const gridShow = panel.querySelector('#cd-grid-show');
    const gridSnap = panel.querySelector('#cd-grid-snap');
    const gridSize = panel.querySelector('#cd-grid-size');
    gridShow.onchange = () => { grid.show = gridShow.checked; renderGrid(); };
    gridSnap.onchange = () => { grid.snap = gridSnap.checked; };
    gridSize.onchange = () => { grid.cols = Number(gridSize.value); renderGrid(); };
    const bgInput = panel.querySelector('#cd-bg-url');
    if (bgInput) bgInput.onchange = () => renderer.setBackground(bgInput.value.trim());

    const list = panel.querySelector('.cd-field-list');
    for (const f of template.fields) {
      const active = selectedKey === f.key;
      const chip = document.createElement('div');
      chip.style.cssText =
        `display:flex;align-items:center;gap:5px;padding:4px 7px;border-radius:7px;cursor:pointer;` +
        `border:1px solid ${active ? '#1338f4' : '#e2e8f0'};background:${active ? '#f5f8ff' : '#fff'};` +
        (f.visible === false ? 'opacity:.45;' : '');
      chip.innerHTML =
        `<input type="checkbox" ${f.visible === false ? '' : 'checked'} title="显示/隐藏">` +
        `<b style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${f.label || f.key}</b>`;
      chip.querySelector('input').onclick = (e) => {
        e.stopPropagation();
        f.visible = e.target.checked;
        renderer.renderField(f);
        onChange(renderer.getConfig());
        renderPanel();
      };
      chip.onclick = () => select(f.key);
      list.appendChild(chip);
    }

    const f = template.fields.find((x) => x.key === selectedKey);
    const editor = panel.querySelector('.cd-field-editor');
    if (!f) return;
    editor.style.cssText = 'border:1px solid #b9c6fb;background:#f5f8ff;border-radius:9px;padding:8px;';
    const num = (k, label, val, w = 72) =>
      `<label><b>${label}</b><input type="number" data-k="${k}" value="${val}" style="width:${w}px"></label>`;
    editor.innerHTML =
      '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">' +
      `<b style="flex:1;font-size:13px">${f.label || f.key}</b>` +
      `<span style="font-size:11px;color:#94a3b8">${f.bind ? 'bind:' + f.bind : ''}</span></div>` +
      (f.type === 'group'
        ? '<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:7px">' +
          (f.lines || []).map((line, i) =>
            '<div style="display:flex;align-items:center;gap:6px">' +
            `<b style="flex:none;width:74px;text-align:right">${(line.prefix || '').replace(/：$/, '')}</b>` +
            `<input type="text" data-line="${i}" value="${String(line.value ?? '').replace(/"/g, '&quot;')}" style="flex:1;min-width:0">` +
            '</div>').join('') +
          '</div>'
        : `<input type="text" data-k="value" value="${String(f.value ?? '').replace(/"/g, '&quot;')}" placeholder="${f.type === 'image' ? '图片 URL' : '字段内容'}" style="width:100%;margin-bottom:7px">`) +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      num('x', 'x', f.x) + num('y', 'y', f.y) + num('width', '宽', f.width || 0) +
      (f.type === 'image' ? num('height', '高', f.height || 0) : num('fontSize', '字号', f.fontSize || 16, 64)) +
      (f.type === 'image' ? '' : `<label><b>行高</b><input type="number" data-k="lineHeight" step="0.1" min="1" max="3" value="${f.lineHeight || 1.6}" style="width:64px"></label>`) +
      (f.type === 'image'
        ? ''
        : `<label><b>颜色</b><input type="color" data-k="color" value="${/^#[0-9a-f]{6}$/i.test(f.color || '') ? f.color : '#222222'}"></label>` +
          '<label><b>对齐</b><select data-k="align" style="width:64px"><option value="left">左</option><option value="center">中</option><option value="right">右</option></select></label>') +
      '</div>';
    const inputs = {};
    editor.querySelectorAll('[data-k]').forEach((input) => {
      const k = input.dataset.k;
      inputs[k] = input;
      if (k === 'align') input.value = f.align || 'left';
      input.oninput = () => {
        if (k === 'groupLines') {
          const rows = input.value.split('\n');
          if (!Array.isArray(f.lines)) f.lines = [];
          rows.forEach((row, i) => {
            if (!f.lines[i]) f.lines[i] = { prefix: '', value: '' };
            const line = f.lines[i];
            line.value = line.prefix && row.startsWith(line.prefix) ? row.slice(line.prefix.length) : row;
          });
          f.lines.length = rows.length;
        } else if (k === 'value' || k === 'color' || k === 'align') f[k] = input.value;
        else f[k] = Number(input.value) || 0;
        renderer.renderField(f);
        onChange(renderer.getConfig());
      };
    });
    editor.querySelectorAll('[data-line]').forEach((input) => {
      input.oninput = () => {
        const line = (f.lines || [])[Number(input.dataset.line)];
        if (line) line.value = input.value;
        renderer.renderField(f);
        onChange(renderer.getConfig());
      };
    });
    panelInputs.set(f.key, inputs);
  }

  renderGrid();
  renderPanel();

  return {
    select,
    setGrid(patch) { Object.assign(grid, patch); renderGrid(); renderPanel(); },
    refresh() { renderGrid(); renderPanel(); renderer.renderAll(); },
    destroy() {
      panel.remove();
      gridEl.remove();
      centerX.remove();
      centerY.remove();
      hooks.decorateField = null;
      hooks.onFieldMount = null;
      renderer.renderAll();
    },
  };
}

/**
 * 全屏编辑弹框：左模板画布（拖拽/网格）+ 中字段编辑面板 + 右模板 JSON。
 * 保存时 onSave(config) 回调，取消直接丢弃弹框内的修改。
 */
export function openCertEditorModal({ template, data, grid, onSave } = {}) {
  const overlay = document.createElement('div');
  overlay.className = 'cd-editor-modal';
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:9999;background:#fff;' +
    'display:flex;flex-direction:column;font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;';
  overlay.innerHTML =
    '<div style="display:flex;align-items:center;gap:12px;padding:12px 18px;background:#fff;color:#1e293b;border-bottom:1px solid #e2e8f0">' +
    '<b style="flex:1;font-size:16px">编辑证书模板</b>' +
    '<span class="cd-modal-error" style="color:#dc2626;font-size:13px"></span>' +
    '<button class="cd-modal-cancel" style="background:#1338f4;color:#fff;border:0;border-radius:8px;padding:8px 18px;cursor:pointer">关闭</button></div>' +
    '<div style="flex:1;display:grid;grid-template-columns:minmax(0,1fr) 380px 360px;gap:0;min-height:0;background:#fff">' +
    '<div class="cd-modal-stage" style="overflow:hidden;padding:14px;min-width:0;display:flex;align-items:flex-start;justify-content:center"></div>' +
    '<div class="cd-modal-panel" style="overflow:hidden;background:#fff;border-left:1px solid #e2e8f0;padding:10px"></div>' +
    '<div style="display:flex;flex-direction:column;background:#fff;border-left:1px solid #e2e8f0;min-height:0">' +
    '<div style="display:flex;align-items:center;padding:10px 12px;color:#1e293b;font-size:13px"><b style="flex:1;color:#94a3b8">模板 JSON</b>' +
    '<button class="cd-modal-apply" style="background:#1338f4;color:#fff;border:0;border-radius:6px;padding:5px 12px;cursor:pointer">复制 JSON</button></div>' +
    '<textarea class="cd-modal-json" spellcheck="false" style="flex:1;margin:0 12px 12px;background:#fff;color:#1e293b;border:1px solid #cbd5e1;border-radius:8px;padding:10px;font:12px/1.6 Consolas,monospace;resize:none;outline:none"></textarea></div></div>';
  document.body.appendChild(overlay);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const stageHost = overlay.querySelector('.cd-modal-stage');
  const panelHost = overlay.querySelector('.cd-modal-panel');
  const jsonEl = overlay.querySelector('.cd-modal-json');
  const errorEl = overlay.querySelector('.cd-modal-error');

  const renderer = createCertRenderer(stageHost, {
    template: template ? JSON.parse(JSON.stringify(template)) : undefined,
    data,
    // 左侧画布按可用高度一屏放下，不滚动
    get maxHeight() { return Math.max(200, stageHost.clientHeight - 28); },
    onChange: (config) => {
      if (document.activeElement !== jsonEl) {
        jsonEl.value = JSON.stringify(config, null, 2);
      }
    },
  });
  const editor = attachCertEditor(renderer, stageHost, { grid, panelHost });
  jsonEl.value = JSON.stringify(renderer.getConfig(), null, 2);

  function close() {
    editor.destroy();
    renderer.destroy();
    overlay.remove();
    document.body.style.overflow = prevOverflow;
    window.removeEventListener('keydown', onKey);
  }
  function onKey(e) {
    if (e.key === 'Escape') close();
  }
  window.addEventListener('keydown', onKey);
  overlay.querySelector('.cd-modal-cancel').onclick = () => {
    onSave?.(renderer.getConfig());
    close();
  };
  overlay.querySelector('.cd-modal-apply').onclick = async () => {
    // 组件只做展示，模板最终配置在应用系统中：复制 JSON 拿去配置即可
    const text = JSON.stringify(renderer.getConfig(), null, 2);
    jsonEl.value = text;
    try {
      await navigator.clipboard.writeText(text);
      errorEl.style.color = '#16a34a';
      errorEl.textContent = '已复制，去应用系统粘贴配置';
    } catch {
      jsonEl.select();
      document.execCommand?.('copy');
      errorEl.style.color = '#16a34a';
      errorEl.textContent = '已选中并复制';
    }
  };
  return { close, renderer, editor };
}
