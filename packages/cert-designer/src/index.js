/**
 * cert-designer 统一入口。
 * editable:false 纯预览；editable:true 预览左上角出现「编辑模板」按钮，
 * 点击打开全屏弹框（左模板画布 + 中字段编辑 + 右模板 JSON），保存后回调 onChange。
 * 纯预览请只引 cert-designer/core，避免打包编辑层。
 */
import { createCertRenderer, DEFAULT_TEMPLATE, migrateTemplate, SCHEMA_VERSION } from './core.js';
import { attachCertEditor, openCertEditorModal } from './editor.js';

export { createCertRenderer, attachCertEditor, openCertEditorModal, DEFAULT_TEMPLATE, migrateTemplate, SCHEMA_VERSION };

export function createCertDesigner(container, opts = {}) {
  const renderer = createCertRenderer(container, { fitViewport: true, maxWidth: 480, maxHeight: 683, ...opts });
  let editBtn = null;
  let modal = null;

  if (opts.editable !== false) {
    editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.textContent = '编辑模板';
    editBtn.className = 'cd-edit-template-btn';
    editBtn.style.cssText =
      'position:absolute;top:10px;left:10px;z-index:20;background:#1338f4;color:#fff;' +
      'border:0;border-radius:8px;padding:7px 14px;font-size:13px;cursor:pointer;' +
      'box-shadow:0 2px 10px rgba(15,23,42,.25);';
    editBtn.onclick = () => {
      modal = openCertEditorModal({
        template: renderer.getConfig(),
        data: opts.data,
        grid: opts.grid,
        onSave: (config) => {
          renderer.setConfig(config);
          opts.onChange?.(config);
        },
      });
    };
    // 按钮挂在证书舞台（.cd-stage 的外层包裹）左上角，不随舞台缩放变形
    renderer.stageWrap.appendChild(editBtn);
  }

  return {
    ...renderer,
    openEditor() { editBtn?.click(); },
    destroy() {
      modal?.close();
      editBtn?.remove();
      renderer.destroy();
    },
  };
}
