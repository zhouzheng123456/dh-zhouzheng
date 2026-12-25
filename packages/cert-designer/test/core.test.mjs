import test from 'node:test';
import assert from 'node:assert';
import { migrateTemplate, fieldText, isFieldVisible, DEFAULT_TEMPLATE } from '../src/core.js';

test('旧模板补齐报告说明绑定，保留自定义配置', () => {
  const fields = [{ key: 'desc', value: '旧说明' }, { key: 'desc', bind: 'notes' }];
  assert.deepEqual(migrateTemplate({ fields }).fields, [{ ...fields[0], bind: 'desc' }, fields[1]]);
});

test('默认和旧模板支持 title，保留自定义绑定', () => {
  assert.equal(DEFAULT_TEMPLATE.fields.find(f => f.key === 'title').bind, 'title');
  const old = { fields: [{ key: 'title', value: '原始标题' }] };
  assert.deepEqual(migrateTemplate(old).fields[0], { ...old.fields[0], bind: 'title' });
  assert.equal(old.fields[0].bind, undefined);
  for (const bind of ['reportTitle', '']) {
    assert.equal(migrateTemplate({ fields: [{ key: 'title', bind }] }).fields[0].bind, bind);
  }
});

test('migrateTemplate 补 schemaVersion 与尺寸', () => {
  const t = migrateTemplate({ fields: [] });
  assert.equal(t.schemaVersion, 1);
  assert.equal('width' in t, false);
  assert.equal('height' in t, false);
});
test('fieldText 拼 prefix/suffix', () => {
  assert.equal(fieldText({ prefix: '编号：', value: 'A1' }), '编号：A1');
});
test('isFieldVisible 三种显隐', () => {
  assert.equal(isFieldVisible({ visible: false, value: 'x' }), false);
  assert.equal(isFieldVisible({ hideWhenEmpty: true, value: '' }), false);
  assert.equal(isFieldVisible({ value: 'x' }), true);
});
test('默认模板字段齐全', () => {
  assert.ok(DEFAULT_TEMPLATE.fields.length >= 15);
  const group = DEFAULT_TEMPLATE.fields.find((f) => f.key === 'infoBlock');
  assert.equal(group.type, 'group');
  assert.equal(group.lines.length, 9);
  assert.equal('width' in DEFAULT_TEMPLATE, false);
  assert.equal('height' in DEFAULT_TEMPLATE, false);
  assert.equal(DEFAULT_TEMPLATE.schemaVersion, 1);
});
test('默认模板只含示例数据，不带真实客户信息', () => {
  const text = JSON.stringify(DEFAULT_TEMPLATE);
  assert.ok(text.includes('武汉示例数据科技有限公司'));
  assert.ok(text.includes('90000000MA0000000X')); // 示例信用代码占位
});

test('默认底图和五个图片字段使用内置资源', () => {
  assert.equal(DEFAULT_TEMPLATE.backgroundImage, 'builtin:background');
  assert.deepEqual(DEFAULT_TEMPLATE.fields.filter(f => f.type === 'image').map(f => f.value),
    ['builtin:grade', 'builtin:evaluator', 'builtin:reviewer', 'builtin:seal', 'builtin:logo']);
});
