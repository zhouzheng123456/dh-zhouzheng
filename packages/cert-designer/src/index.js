/**
 * cert-designer 统一入口。
 * editable:false 纯预览；editable:true 点击预览画布打开全屏弹框（左模板画布 + 中字段编辑 + 右模板 JSON），保存后回调 onChange。
 * 纯预览请只引 cert-designer/core，避免打包编辑层。
 */
import { createCertRenderer, DEFAULT_TEMPLATE, migrateTemplate, SCHEMA_VERSION } from './core.js';
import { attachCertEditor, openCertEditorModal } from './editor.js';

export { createCertRenderer, attachCertEditor, openCertEditorModal, DEFAULT_TEMPLATE, migrateTemplate, SCHEMA_VERSION };

export function createCertDesigner(container, opts = {}) {
  const renderer = createCertRenderer(container, { fitViewport: true, maxWidth: 480, maxHeight: 683, ...opts });
  const { stage } = renderer;
  let modal = null;

  function openEditor() {
    if (opts.editable !== true || modal?.renderer.stage.isConnected) return;
    modal = openCertEditorModal({
      template: renderer.getConfig(),
      grid: opts.grid,
      onSave(config) {
        renderer.setConfig(config);
        opts.onChange?.(config);
      },
    });
  }

  function onKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openEditor();
    }
  }

  if (opts.editable === true) {
    stage.title = '点击可编辑模板';
    stage.style.cursor = 'pointer';
    stage.tabIndex = 0;
    stage.setAttribute('role', 'button');
    stage.setAttribute('aria-label', stage.title);
    stage.setAttribute('aria-haspopup', 'dialog');
    stage.addEventListener('click', openEditor);
    stage.addEventListener('keydown', onKeyDown);
  }

  return {
    ...renderer,
    openEditor,
    destroy() {
      stage.removeEventListener('click', openEditor);
      stage.removeEventListener('keydown', onKeyDown);
      if (modal?.renderer.stage.isConnected) modal.close();
      renderer.destroy();
    },
  };
}

export const DhCreateCertDesigner = createCertDesigner;
