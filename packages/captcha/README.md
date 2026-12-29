# @dh-zhouzheng/captcha (v0.5.0)

零依赖、无 Canvas 跨端兼容痛点的**弹框式行为验证码插件**，内置 **滑动拼图 (`slider`，5 种随机缺口形状)** 与 **按序点选 (`click`)** 双模式，同时兼容 Vue 3、Vue 2、uni-app H5 和 uni-app 小程序。

## 特性
- **随机滑块缺口**：每次随机生成 `classic` / `rounded` / `wave` / `diamond` / `heart` 5 种缺口形状（也可通过 `shape` 手动指定）。
- **可配置配色**：支持自定义滑块按钮背景/文字色、已滑过轨道背景色、点选序号圆点 ①②③ 背景色。
- **极简交互**：无「取消」「确认验证」「遇到问题」按钮；点选完成后自动校验；支持右上角 `×`、`Esc` 键（Web）和点击遮罩空白区域关闭。
- **30 秒倒计时**：默认 30s TTL 自动刷新，单次有效 + 闭包 `WeakMap` 隔离目标坐标。

## 颜色配置项

| 属性 (Vue Prop) | 默认值 | 说明 |
| :--- | :--- | :--- |
| `sliderThumbBg` / `slider-thumb-bg` | `'#ffffff'` | 滑块滑动按钮背景色 |
| `sliderThumbColor` / `slider-thumb-color` | `'#2563eb'` | 滑块滑动按钮箭头颜色 |
| `sliderTrackActiveBg` / `slider-track-active-bg` | `'rgba(37, 99, 235, 0.16)'` | 已经滑过的轨道背景色 |
| `clickDotBg` / `click-dot-bg` | `'#2563eb'` | 点选序号 ①②③ 圆点背景色 |

## 使用方法

### Vue 3（Web）
```vue
<script setup lang="ts">
import { ref } from 'vue'
import DhCaptchaModal from '@dh-zhouzheng/captcha/vue3'

const show = ref(false)
const onSuccess = () => console.log('验证通过')
</script>

<template>
  <button @click="show = true">安全验证</button>
  <DhCaptchaModal
    v-model="show"
    mode="slider"
    slider-thumb-bg="#10b981"
    slider-thumb-color="#ffffff"
    slider-track-active-bg="rgba(16, 185, 129, 0.25)"
    click-dot-bg="#10b981"
    @success="onSuccess"
  />
</template>
```

### Vue 2（Web）
```vue
<DhCaptchaModal
  :visible.sync="show"
  mode="slider"
  slider-thumb-bg="#10b981"
  slider-thumb-color="#ffffff"
  slider-track-active-bg="rgba(16, 185, 129, 0.25)"
  click-dot-bg="#10b981"
  @success="onSuccess"
/>
```

### uni-app（H5 & 小程序通用）
```vue
<DhUniCaptchaModal
  :visible.sync="show"
  mode="click"
  click-dot-bg="#f59e0b"
  @success="onSuccess"
/>
```

## 推送 GitHub 与发布 npm
```bash
pnpm install
pnpm build
pnpm type-check
npm login
npm publish --access public
```
