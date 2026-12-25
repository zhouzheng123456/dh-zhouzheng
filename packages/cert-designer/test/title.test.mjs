import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

test('Vue 预览支持默认、首次传入及异步替换标题', async () => {
  const { window } = new JSDOM('<div id="app"></div>', { pretendToBeVisual: true });
  for (const key of ['window', 'document', 'Element', 'SVGElement', 'requestAnimationFrame']) {
    globalThis[key] = window[key];
  }
  const { createApp, h, ref, nextTick } = await import('vue');
  const { CertDesigner } = await import('../src/vue.js');
  for (const initial of [{}, { title: '初始标题' }]) {
    const data = ref(initial);
    const app = createApp({ render: () => h(CertDesigner, { data: data.value }) });
    app.mount('#app');
    const field = key => document.querySelector(`[data-key="${key}"]`);
    for (const key of ['infoBlock', 'evaluatorLabel', 'reviewerLabel', 'issuerLabel', 'issuer', 'issueDate', 'validUntil']) {
      assert.equal(field(key).style.color, 'rgb(48, 49, 51)', key);
    }
    for (const key of ['creditCode', 'desc']) {
      assert.equal(field(key).style.color, 'rgb(115, 118, 122)', key);
    }
    assert.equal(field('grade').style.width, '42px');
    assert.equal(field('grade').style.height, '45px');
    for (const key of ['evaluator', 'reviewer']) {
      assert.equal(field(key).style.width, '68.8px');
      assert.equal(field(key).style.height, '36px');
    }
    assert.ok(document.body.textContent.includes(initial.title ?? '示例数据质量评价报告'));
    data.value = { title: '数据产品质量评价报告' };
    await nextTick();
    assert.ok(document.body.textContent.includes(data.value.title));
    app.unmount();
  }
  window.close();
});
