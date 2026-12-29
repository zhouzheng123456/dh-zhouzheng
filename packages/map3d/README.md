# @dh-zhouzheng/map3d

基于 **Vue 3 + Three.js** 的 3D 科技风行政区划可视化地图组件，同时支持 **TypeScript 与 JavaScript** 项目。内置纯 TS 墨卡托投影（零 `d3-geo` 依赖），支持多级下钻、4 套大屏主题换肤、热力填色、3D 光柱、涟漪点位、城市飞线与作用域插槽 Tooltip。

## 安装

```bash
pnpm add @dh-zhouzheng/map3d three
```

## 快速上手（Vue 3 TS / JS 通用）

```vue
<script setup>
import { ref, onMounted } from 'vue'
import { DhMap3D, fetchGeoJson } from '@dh-zhouzheng/map3d'
import '@dh-zhouzheng/map3d/style.css'

const mapRef = ref(null)
const geoJson = ref(null)

const regionData = ref([
  { adcode: 370100, name: '济南市', value: 980 },
  { adcode: 370200, name: '青岛市', value: 1450 }
])

const markers = ref([
  { adcode: 370100, type: 'bar', value: 980 },
  { adcode: 370200, type: 'ripple', color: '#fbbf24' }
])

const flyLines = ref([
  { from: 370100, to: 370200 }
])

onMounted(async () => {
  // 内网项目可直接 import 本地 JSON，无需调用 fetchGeoJson
  geoJson.value = await fetchGeoJson(370000)
})
</script>

<template>
  <div style="width: 100vw; height: 100vh">
    <DhMap3D
      ref="mapRef"
      :geo-json="geoJson"
      :region-data="regionData"
      :markers="markers"
      :fly-lines="flyLines"
      theme="cyber-blue"
      :effects="{ bloom: { enabled: true }, topTexture: 'grid', labelCollision: true }"
      @region-click="(r) => console.log('点击板块:', r)"
    >
      <template #tooltip="{ region, data }">
        <div style="font-weight: 600; color: #38bdf8">{{ region.name }}</div>
        <div>业务指标：{{ data?.value ?? '-' }}</div>
      </template>
    </DhMap3D>
  </div>
</template>
```

## 暴露方法（via `ref`）

* `resetView(smooth?: boolean)`：平滑复位默认观察视角
* `focusRegion(adcodeOrName: string | number)`：平滑聚焦到指定省/市/区
* `project(lng: number, lat: number)`：经纬度转当前 3D 世界坐标
* `getEngine()`：获取底层 `Map3DEngine` 实例进行高级扩展

## 放入 Monorepo 并发布

```bash
pnpm install
pnpm --filter @dh-zhouzheng/map3d build
pnpm --filter @dh-zhouzheng/map3d type-check
pnpm --filter @dh-zhouzheng/map3d publish --access public --no-git-checks
```
