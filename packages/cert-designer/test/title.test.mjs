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
    assert.ok(field('desc').textContent.includes('CQC9272-2023'));
    assert.ok(field('desc').textContent.includes('增强企业数字化竞争力！'));
    data.value = { desc: '自定义报告说明' };
    await nextTick();
    assert.equal(field('desc').textContent, '自定义报告说明');
    app.unmount();
  }
  const editable = ref(false);
  const app = createApp({ render: () => h(CertDesigner, { editable: editable.value }) });
  app.mount('#app');
  const stage = () => document.querySelector('#app .cd-stage');
  const modal = () => document.querySelector('.cd-editor-modal');
  assert.equal(stage().style.fontFamily, '');
  assert.equal(stage().hasAttribute('title'), false);
  stage().click();
  assert.equal(modal(), null);
  editable.value = true;
  await nextTick();
  assert.equal(document.querySelector('.cd-edit-template-btn'), null);
  assert.equal(stage().title, '点击可编辑模板');
  stage().querySelector('[data-key="title"]').click();
  assert.ok(modal());
  assert.equal(modal().querySelector('.cd-stage').hasAttribute('title'), false);
  modal().querySelector('.cd-modal-cancel').click();
  assert.equal(modal(), null);
  stage().dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter' }));
  assert.ok(modal());
  editable.value = false;
  await nextTick();
  assert.equal(modal(), null);
  assert.equal(stage().hasAttribute('title'), false);
  app.unmount();
  window.close();
});
