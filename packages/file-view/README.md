# @dh-zhouzheng/file-view

`npm i @dh-zhouzheng/file-view vue`，适用于 Vue 3.3+、JS 和 TS。无需引入样式或 Element Plus。

```vue
<script setup>
import { DhFileView, DhOpenFilePreview } from '@dh-zhouzheng/file-view'
const url = '/manual.pdf'
</script>
<template>
  <button @click="DhOpenFilePreview(url, { title: '手册.pdf' })">打开</button>
  <DhFileView :url="url" :dialog="false" height="480px" />
</template>
```

纯 JavaScript 可调用 `import { DhOpenFilePreview } from '@dh-zhouzheng/file-view'`，然后执行 `DhOpenFilePreview('/manual.pdf')`。旧名称 `FileView`、`openFilePreview` 和默认导出继续可用。

默认使用原生 dialog，宽度 width 为 70%，高度 height 为 80vh。downloadHas 控制下载按钮。组件关闭触发 closed，重新打开请重新挂载。命令式调用返回的 close() 和导出的 closeFilePreview() 均可关闭弹窗。支持 onClose、onError、onFinish 回调，downloadOnly 为 true 时可等待 finished，表示已触发下载。

kkHost 默认为空，iframe 直接显示浏览器支持的文件。仅使用可信文件和服务地址。Office 等格式请配置 kkHost 并提供服务端可访问的完整文件 URL。配置后支持 watermarkTxt 和 imgs 图片 URL 数组。下载需同源或允许 CORS。
