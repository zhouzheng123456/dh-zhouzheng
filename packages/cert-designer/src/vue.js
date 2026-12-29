/**
 * cert-designer/vue Vue 3 组件包装层。
 * <CertDesigner :template="tpl" :data="data" :editable="false" />
 *   纯预览，放进任意宽度容器自动等比缩放。
 * <CertDesigner :template="tpl" :data="data" :editable="true" @change="saveTemplate" />
 *   点击预览画布打开全屏弹框：
 *   左模板画布 + 中字段编辑 + 右模板 JSON，保存后 emit change 并刷新预览。
 */
import { defineComponent, h, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { createCertDesigner } from './index.js';

export const CertDesigner = defineComponent({
  name: 'CertDesigner',
  props: {
    template: { type: Object, default: undefined },
    data: { type: Object, default: undefined },
    editable: { type: Boolean, default: false },
    grid: { type: Object, default: undefined },
    maxWidth: { type: Number, default: 480 },
    maxHeight: { type: Number, default: 683 },
    fitScreen: { type: Boolean, default: true },
  },
  emits: ['change'],
  setup(props, { emit, expose }) {
    const root = ref(null);
    let renderer = null;

    function openEditor() { renderer?.openEditor(); }
    function mount() {
      renderer?.destroy();
      renderer = createCertDesigner(root.value, {
        template: props.template,
        data: props.data,
        editable: props.editable,
        grid: props.grid,
        maxWidth: props.maxWidth,
        maxHeight: props.maxHeight,
        fitViewport: props.fitScreen,
        onChange: (config) => emit('change', config),
      });
    }
    onMounted(mount);
    watch(() => props.editable, mount);
    onBeforeUnmount(() => renderer?.destroy());
    watch(() => props.data, (data) => data && renderer?.setData(data), { deep: true });
    watch(() => props.template, (tpl) => tpl && renderer?.setConfig(tpl), { deep: true });
    expose({
      openEditor,
      getConfig: () => renderer?.getConfig(),
      setData: (data) => renderer?.setData(data),
    });

    return () => h('div', { ref: root, class: 'cert-designer' });
  },
});

export const DhCertDesigner = CertDesigner;
export default DhCertDesigner;
