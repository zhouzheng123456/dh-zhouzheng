/**
 * @cert-designer/core 渲染层（预览）
 * 模板 schema + 文字/图片字段渲染 + 接口数据填充 + 显隐规则 + 容器自适应缩放。
 * 不含 DOM 转图片；零框架依赖。编辑能力在 editor 入口，editable 时叠加。
 */
export const SCHEMA_VERSION = 1;
// 坐标系固定为 480×683（背景图 3840×5464 的 1/8），模板 JSON 不带 width/height；
// 坐标和字号都是 UI 像素口径（如字号 10~27），预览等比缩放。
export const TEMPLATE_WIDTH = 480;
export const TEMPLATE_HEIGHT = 683;

const builtInImages = new Map([
  ['builtin:background', new URL('../assets/pingjia-bg.jpg', import.meta.url).href],
  ['builtin:grade', new URL('../assets/gradeA.png', import.meta.url).href],
  ['builtin:evaluator', new URL('../assets/sign01.png', import.meta.url).href],
  ['builtin:reviewer', new URL('../assets/sign03.png', import.meta.url).href],
  ['builtin:seal', new URL('../assets/seal.png', import.meta.url).href],
  ['builtin:logo', new URL('../assets/donghu-logo.png', import.meta.url).href],
]);
function imageUrl(value) { return builtInImages.get(value) || value || ''; }

export const DEFAULT_TEMPLATE = {
  schemaVersion: 1,
  background: '#fff',
  backgroundImage: 'builtin:background', // 证书底图 URL，设置后替代 CSS 边框/水纹
  fields: [
    { key: 'title', bind: 'title', label: '证书标题', value: '示例数据质量评价报告', x: 58.6, y: 71.4, width: 362.8, fontSize: 27, color: '#0b4f9e', align: 'center', weight: 700 },
    { key: 'company', label: '企业名称', bind: 'companyName', value: '武汉示例数据科技有限公司', x: 58.6, y: 123.9, width: 362.8, fontSize: 16, color: '#222', align: 'center', weight: 600 },
    { key: 'creditCode', label: '统一社会信用代码', bind: 'creditCode', prefix: '统一社会信用代码：', value: '90000000MA0000000X', x: 119.1, y: 149.9, width: 241.9, fontSize: 9, color: '#73767a', align: 'center' },
    { key: 'infoBlock', label: '报告信息块', type: 'group', x: 55.6, y: 192.2, width: 368.8, fontSize: 10, color: '#303133', lineHeight: 1.9,
      lines: [
        { prefix: '报告编号：', bind: 'reportNo', value: 'DMMSJ202612240001' },
        { prefix: '评价主体：', bind: 'subject', value: '武汉示例数据科技有限公司' },
        { prefix: '注册地址：', bind: 'address', value: '湖北省武汉市东湖高新区示例路1号' },
        { prefix: '评价对象：', bind: 'objectName', value: '示例全要素数据集' },
        { prefix: '数据规模：', bind: 'dataScale', value: '1,234,567条（约320MB）' },
        { prefix: '评价算法：', bind: 'algorithm', value: 'sha-256' },
        { prefix: '上链信息：', bind: 'chainHash', value: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcd' },
        { prefix: '上链时间：', bind: 'chainTime', value: '2026-12-24 17:30:00' },
        { prefix: '评价等级：', value: '' },
      ] },
    { key: 'grade', label: '评价等级图片', bind: 'gradeUrl', type: 'image', value: 'builtin:grade', x: 203.8, y: 382.1, width: 42, height: 45, objectFit: 'contain' },
    { key: 'desc', bind: 'desc', label: '报告说明', value: ' 本报告依据《信息技术数据质量评价指标》国家标准（GB/T36344-2018）、《数据产品质量评价技术规范》（CQC9272-2023）的要求，客观验证其数据在准确性、完整性、一致性、规范性、时效性、可访问性等核心维度的可靠性。帮助企业识别数据管理漏洞，优化数据治理流程，降低决策风险与合规成本，支撑数据驱动决策，赋能高价值数据资产释放，增强企业数字化竞争力！ ', x: 55.6, y: 436.6, width: 368.8, fontSize: 8, color: '#73767a', lineHeight: 1.7 },
    { key: 'evaluatorLabel', label: '评价师标签', value: '评价师：', x: 55.6, y: 518.8, width: 84.6, fontSize: 9, color: '#303133' },
    { key: 'evaluator', label: '评价师签名图片', bind: 'evaluatorSignUrl', type: 'image', value: 'builtin:evaluator', x: 55.6, y: 532, width: 68.8, height: 36, objectFit: 'contain' },
    { key: 'reviewerLabel', label: '审核标签', value: '审核：', x: 176.5, y: 518.8, width: 84.6, fontSize: 9, color: '#303133' },
    { key: 'reviewer', label: '审核签名图片', bind: 'reviewerSignUrl', type: 'image', value: 'builtin:reviewer', x: 176.5, y: 532, width: 68.8, height: 36, objectFit: 'contain' },
    { key: 'issuerLabel', label: '签发单位标签', value: '签发单位：', x: 297.4, y: 518.8, width: 133, fontSize: 9, color: '#303133' },
    { key: 'issuer', label: '签发单位', bind: 'issuer', value: '武汉示例数据科技有限公司', x: 297.4, y: 534.4, width: 157.1, fontSize: 9, color: '#303133' },
    { key: 'issuerSub', label: '签发部门', value: '数据示例实验室', x: 297.4, y: 551.4, width: 133, fontSize: 9, color: '#333' },
    { key: 'seal', label: '印章图片', bind: 'sealUrl', type: 'image', value: 'builtin:seal', x: 314.4, y: 500.5, width: 90.6, height: 90.6, objectFit: 'contain', opacity: 0.9 },
    { key: 'issueDate', label: '发证日期', bind: 'issueDate', prefix: '发证日期：', value: '2026年12月24日', x: 55.6, y: 587.6, width: 181.4, fontSize: 10, color: '#303133' },
    { key: 'validUntil', label: '有效期至', bind: 'validUntil', prefix: '有效期至：', value: '2027年12月23日', x: 55.6, y: 610.6, width: 181.4, fontSize: 10, color: '#303133' },
    { key: 'logo', label: '品牌图片', bind: 'logoUrl', type: 'image', value: 'builtin:logo', x: 297.4, y: 587.6, width: 133, height: 25.4, objectFit: 'contain' },
  ],
};

const clone = (o) => JSON.parse(JSON.stringify(o));

/** 模板迁移：老版本模板 JSON 升级到当前 schema，存后端模板不失效。 */
export function migrateTemplate(template) {
  const t = clone(template || DEFAULT_TEMPLATE);
  if (!t.schemaVersion) t.schemaVersion = 1; // v0 -> v1：补版本号
  delete t.width; // 坐标系固定 480×683，模板 JSON 不带尺寸
  delete t.height;
  t.fields = Array.isArray(t.fields) ? t.fields : [];
  // 兼容旧模板，保留用户指定的绑定及显式空绑定。
  for (const field of t.fields) {
    if ((field?.key === 'title' || field?.key === 'desc') && !('bind' in field)) {
      field.bind = field.key;
    }
  }
  return t;
}

export function fieldText(f) {
  return (f.prefix || '') + (f.value ?? '') + (f.suffix || '');
}
export function isFieldVisible(f) {
  if (f.visible === false) return false;
  if (f.hideWhenEmpty && (f.value === '' || f.value == null)) return false;
  return true;
}

export function createCertRenderer(container, opts = {}) {
  const template = migrateTemplate(opts.template);
  const onChange = opts.onChange || (() => {});
  let displayScale = 1;

  container.innerHTML = '';
  const stageWrap = document.createElement('div');
  stageWrap.style.cssText = 'position:relative;flex:none;box-shadow:0 4px 24px rgba(15,40,80,.18);border-radius:4px;overflow:hidden;';
  const stage = document.createElement('div');
  stage.className = 'cd-stage';
  stage.style.cssText =
    `position:relative;width:${TEMPLATE_WIDTH}px;height:${TEMPLATE_HEIGHT}px;` +
    `background:${template.background || '#fff'};transform-origin:top left;overflow:hidden;`;
  const bgImg = document.createElement('img');
  bgImg.className = 'cd-background';
  bgImg.alt = '';
  bgImg.draggable = false;
  bgImg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;';
  const deco = document.createElement('div');
  deco.innerHTML =
    '<div style="position:absolute;inset:14px;border:3px double #2b5ea7;border-radius:6px;pointer-events:none"></div>' +
    '<div style="position:absolute;inset:26px;border:1px solid rgba(43,94,167,.45);border-radius:4px;pointer-events:none"></div>';
  stage.append(bgImg, deco);
  function renderBackground() {
    const url = imageUrl(template.backgroundImage);
    bgImg.style.display = url ? '' : 'none';
    deco.style.display = url ? 'none' : '';
    if (url && bgImg.getAttribute('src') !== url) bgImg.src = url;
  }
  renderBackground();
  stageWrap.appendChild(stage);
  container.appendChild(stageWrap);

  const fieldEls = new Map();
  const hooks = { onFieldMount: null, decorateField: null };

  function renderField(f) {
    let el = fieldEls.get(f.key);
    if (!el) {
      el = document.createElement('div');
      el.dataset.key = f.key;
      el.className = 'cd-field';
      stage.appendChild(el);
      fieldEls.set(f.key, el);
      hooks.onFieldMount?.(el, f);
    }
    el.style.cssText =
      `position:absolute;left:${f.x}px;top:${f.y}px;width:${f.width || 300}px;` +
      `font-size:${f.fontSize || 16}px;color:${f.color || '#222'};` +
      `text-align:${f.align || 'left'};font-weight:${f.weight || 400};` +
      `line-height:${f.lineHeight || 1.35};white-space:pre-wrap;word-break:break-all;` +
      (f.fontFamily ? `font-family:${f.fontFamily};` : '');
    if (f.type === 'seal') {
      el.style.cssText +=
        'height:150px;border:3px solid rgba(192,39,45,.85);border-radius:50%;' +
        'display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;' +
        'transform:rotate(-8deg);opacity:.88;';
    }
    el.style.display = isFieldVisible(f) ? '' : 'none';
    if (f.type === 'group') {
      // 信息块：多行作为一个整体拖拽/编辑，字号统一，长行自动换行
      el.textContent = '';
      for (const line of f.lines || []) {
        // 悬挂缩进：描述标签固定占位，值换行时从值的位置开始，不顶到标签下
        const div = document.createElement('div');
        // 行高只控制行与行之间的间距；值内部换行用紧凑行高，避免空隙过大
        const rowGap = Math.max(0, ((f.lineHeight || 1.6) - 1.25)) * (f.fontSize || 16);
        div.style.cssText = `display:flex;align-items:flex-start;line-height:1.25;margin-bottom:${rowGap}px;`;
        const label = document.createElement('span');
        label.style.cssText = 'flex:none;white-space:nowrap;line-height:1.25;';
        label.textContent = line.prefix || '';
        const val = document.createElement('span');
        val.style.cssText = 'flex:1;min-width:0;white-space:pre-wrap;word-break:break-all;line-height:1.25;';
        val.textContent = line.value ?? '';
        div.append(label, val);
        el.appendChild(div);
      }
    } else if (f.type === 'image') {
      el.style.height = (f.height || 100) + 'px';
      if (f.opacity != null) el.style.opacity = f.opacity;
      let img = el.querySelector('img');
      if (!img) {
        img = document.createElement('img');
        img.alt = f.label || '';
        img.draggable = false;
        el.appendChild(img);
      }
      img.style.cssText =
        `width:100%;height:100%;object-fit:${f.objectFit || 'contain'};display:block;` +
        (f.borderRadius ? `border-radius:${f.borderRadius}px;` : '');
      const src = imageUrl(f.value);
      if (img.getAttribute('src') !== src) img.src = src;
      el.style.visibility = src ? '' : 'hidden';
    } else if (el.contentEditable !== 'true') {
      el.textContent = fieldText(f);
    }
    hooks.decorateField?.(el, f);
  }
  function renderAll() { renderBackground(); template.fields.forEach(renderField); }

  function fit(maxWidth, maxHeight) {
    // 按模板（背景图）宽高比例等比缩放，同时受容器宽度与可用高度约束，
    // 保证一屏显示完整：宽放不下按宽缩，高放不下按高缩，取较小者。
    // fitViewport 时可用高度 = 视口高度减去容器距视口顶部的距离与底部留白。
    const containerWidth = container.clientWidth || TEMPLATE_WIDTH;
    let targetW = maxWidth ? Math.min(containerWidth, maxWidth) : containerWidth;
    let limitH = maxHeight || opts.maxHeight || 0;
    if (!limitH && opts.fitViewport && typeof window !== 'undefined') {
      const top = Math.max(0, container.getBoundingClientRect().top);
      limitH = window.innerHeight - top - (opts.viewportMargin ?? 16);
    }
    if (limitH > 0) targetW = Math.min(targetW, (limitH * TEMPLATE_WIDTH) / TEMPLATE_HEIGHT);
    displayScale = targetW / TEMPLATE_WIDTH;
    stage.style.transform = `scale(${displayScale})`;
    stageWrap.style.width = TEMPLATE_WIDTH * displayScale + 'px';
    stageWrap.style.height = TEMPLATE_HEIGHT * displayScale + 'px';
    stageWrap.style.margin = '0 auto';
  }
  fit(opts.maxWidth);
  let resizeObserver = null;
  const refit = () => fit(opts.maxWidth);
  if (opts.autoFit !== false && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(refit);
    resizeObserver.observe(container);
  }
  if (opts.autoFit !== false && typeof window !== 'undefined') {
    window.addEventListener('resize', refit);
    // 图片/字体加载后容器位置可能变化，下一帧再校准一次一屏高度
    requestAnimationFrame(refit);
  }
  renderAll();
  if (opts.data) setData(opts.data);

  function setData(data) {
    if (data && data.backgroundUrl !== undefined) template.backgroundImage = data.backgroundUrl;
    for (const f of template.fields) {
      if (f.bind && data && f.bind in data) f.value = data[f.bind];
      if (f.type === 'group' && data) {
        for (const line of f.lines || []) {
          if (line.bind && line.bind in data) line.value = data[line.bind];
        }
      }
      if (f.visibleWhen && data) {
        try { f.visible = !!new Function('data', `return (${f.visibleWhen})`)(data); } catch { /* 条件错误保持原显隐 */ }
      }
    }
    renderAll();
    onChange(getConfig());
  }
  function getConfig() { return clone(template); }
  function setConfig(config) {
    Object.assign(template, migrateTemplate(config));
    fieldEls.forEach((el) => el.remove());
    fieldEls.clear();
    renderAll();
    onChange(getConfig());
  }

  return {
    setData, getConfig, setConfig, fit, stage, stageWrap, renderField, renderAll,
    setBackground(url) { template.backgroundImage = url || ''; renderBackground(); onChange(getConfig()); },
    destroy() { resizeObserver?.disconnect(); if (typeof window !== 'undefined') window.removeEventListener('resize', refit); container.innerHTML = ''; },
    // editor 层内部接口
    _state: {
      template, fieldEls, hooks,
      get displayScale() { return displayScale; },
      onChange,
    },
  };
}
