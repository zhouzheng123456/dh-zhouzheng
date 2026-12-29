# CertDesigner 证书设计器

把文字和图片数据按模板渲染成证书页面，字段位置可编辑。不含 DOM 转图片功能，需要下载图片时由使用方在外层套截图库。

- 坐标系固定 **480×683**（背景图 3840×5464 的 1/8），坐标和字号都是 UI 像素口径
- 模板 JSON 不带 width/height；预览默认按 480×683 等比缩放、一屏显示
- 主色 `#1338f4`，白底；字段说明标签色 `#94a3b8`
- 组件只做展示：模板最终配置在应用系统中，编辑后点「复制 JSON」拿去配置

```sh
npm install @dh-zhouzheng/cert-designer
```

## 结构

从 0.1.6 起，可通过 `data.desc` 动态设置报告说明。旧模板中缺少绑定的 `desc` 字段会自动绑定，已指定的绑定和位置保持不变。

从 0.1.3 起，Vue 可通过 `<CertDesigner :data="{ title: '数据产品质量评价报告' }" />` 设置标题。初次未传 title 时显示模板标题，后续更新其他字段时保留当前标题。

| 入口 | 说明 | 依赖 |
|---|---|---|
| `@dh-zhouzheng/cert-designer` | 统一入口 `createCertDesigner`（点击预览画布编辑 + 全屏弹框） | 无 |
| `@dh-zhouzheng/cert-designer/core` | 纯渲染 `createCertRenderer`，只展示时用，体积最小 | 无 |
| `@dh-zhouzheng/cert-designer/editor` | 编辑层（网格、拖拽、字段面板、全屏弹框） | 无 |
| `@dh-zhouzheng/cert-designer/vue` | Vue 3 组件包装 | 宿主项目的 Vue 3 |

核心是纯 JS，零框架依赖。Vue 是可选的 peer dependency：只有 `@dh-zhouzheng/cert-designer/vue` 这个入口文件里 `import { defineComponent } from 'vue'`，用它时由宿主项目提供 Vue 3；纯 JS 使用完全不需要装 Vue。

## 纯 JS 接入

```html
<div id="cert"></div>
<script type="module">
  import { DhCreateCertDesigner } from '@dh-zhouzheng/cert-designer';

  const designer = DhCreateCertDesigner(document.getElementById('cert'), {
    template,            // 模板 JSON，不传用默认模板
    data,                // 接口数据，按字段 bind 填充
    editable: true,      // false = 纯预览；true = 点击证书画布编辑模板
    onChange: (config) => console.log(config),
  });

  designer.setData(newData);   // 接口数据更新
  designer.getConfig();        // 当前模板 JSON
  designer.openEditor();       // 代码打开编辑弹框
  designer.destroy();          // 页面卸载时清理
</script>
```

## Vue 接入

```vue
<template>
  <!-- 纯预览 -->
  <DhCertDesigner :template="tpl" :data="data" :editable="false" />
  <!-- 点击预览画布编辑 -->
  <DhCertDesigner :template="tpl" :data="data" :editable="true" @change="onTemplateChange" />
</template>

<script setup>
import { DhCertDesigner } from '@dh-zhouzheng/cert-designer/vue';
</script>
```

原来的 `CertDesigner` 和 `createCertDesigner` 导出仍然可用。

## 编辑弹框

点击证书画布打开全屏弹框，三栏布局：

- **左：模板画布**，等分网格（默认 48 等分、每格 10px，可选 12/24/48/96），拖拽字段吸附对齐，双击改字
- **中：字段编辑**，一屏无滚动；字段两列列表点选，下方编辑选中字段（显隐、内容、x/y、宽高、字号、行高、颜色、对齐）
- **右：模板 JSON**，实时同步；点「复制 JSON」复制到剪贴板，去应用系统粘贴配置。没有保存按钮，关闭弹框时回调最新模板并刷新预览

## 模板格式

```jsonc
{
  "schemaVersion": 1,
  "background": "#fff",
  "backgroundImage": "https://…/bg.png",   // 证书底图，设置后铺满整页
  "fields": [
    { "key": "title", "label": "证书标题", "value": "示例数据质量评价报告",
      "x": 58.6, "y": 71.4, "width": 362.8, "fontSize": 27,
      "color": "#0b4f9e", "align": "center", "weight": 700 },
    { "key": "grade", "label": "评价等级图片", "type": "image", "bind": "gradeUrl",
      "value": "", "x": 203.8, "y": 382.1, "width": 42, "height": 45, "objectFit": "contain" }
  ]
}
```

字段类型：

- **文本**（默认）：`value` 内容，`bind` 接口字段名，`prefix`/`suffix` 前后缀
- **图片** `type: "image"`：`value`/`bind` 为图片 URL，`width`/`height`/`objectFit`/`opacity`/`borderRadius`；无图自动隐藏
- **信息块** `type: "group"`：多行作为一个整体定位拖拽，`lines` 每行 `{ prefix, bind, value }`；字号统一，行高只控制行间间距，值换行悬挂缩进（从值的位置开始换）

显隐三种：`visible: false` 手动隐藏、`hideWhenEmpty: true` 空值自动隐藏、`visibleWhen: "data.xxx > 0"` 按数据条件。

## 数据填充

`setData(data)` 按 `bind` 把接口数据填进字段。默认模板内置示例底图、等级、评价师签名、审核签名、印章和 Logo。可分别传入 `backgroundUrl`、`gradeUrl`、`evaluatorSignUrl`、`reviewerSignUrl`、`sealUrl`、`logoUrl` 覆盖，空字符串清除对应图。模板 JSON 用 `builtin:` 标识内置图片。自 0.1.2 起所有发布入口均内嵌默认图片，无需手动复制 assets。若设置了 CSP，显示内置图片需要 img-src 允许 data:。

## 缩放

预览按 480×683 比例等比缩放，同时受容器宽度和视口可用高度约束，整张证书一屏放下。`maxWidth`/`maxHeight` 可改上限，`fitViewport: false`（Vue 为 `:fit-screen="false"`）关一屏约束。

## 演示

在 `packages/cert-designer` 目录执行 `npm run build:demo` 后双击 `demo-single.html` 查看离线示例。

## 构建产物

运行 `npm run build` 生成以下文件。构建脚本只使用 Node.js 内置模块。

| 文件 | 用途 |
|---|---|
| `dist/cert-designer.esm.js` | ESM，现代构建工具默认入口 |
| `dist/cert-designer.umd.js` | UMD，老项目 / script 标签直接引，全局变量 `CertDesigner` |
| `dist/cert-designer.vue.esm.js` | Vue 组件 bundle，vue 为外部依赖由宿主提供 |
| `dist/cert-designer.cjs` | CommonJS 入口 |
| `dist/core.js`、`dist/editor.js` | 独立渲染和编辑入口 |

```html
<!-- script 标签用法 -->
<script src="cert-designer.umd.js"></script>
<script>
  CertDesigner.createCertDesigner(document.getElementById('cert'), { data, editable: true });
</script>
```
