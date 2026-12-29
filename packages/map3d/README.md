# @dh-zhouzheng/map3d

基于 **Vue 3 + Three.js** 的 3D 科技风行政区划可视化地图组件，同时支持 **TypeScript 与 JavaScript** 项目。内置纯 TS 墨卡托投影（零 `d3-geo` 依赖），支持多级下钻、4 套大屏主题换肤、热力填色、3D 光柱、涟漪点位、城市飞线与作用域插槽 Tooltip。

## 安装

```bash
npm install @dh-zhouzheng/map3d three
```

宿主项目需要 Vue 3.3+。`three` 和 `vue` 为 peer dependencies。组件容器需要明确的宽高，项目需支持 WebGL。也可使用 `pnpm add @dh-zhouzheng/map3d three`。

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

`fetchGeoJson` 默认请求阿里云 DataV 边界服务，需浏览器能够访问该服务。也可直接导入符合 GeoJSON FeatureCollection 格式的本地 Polygon 或 MultiPolygon 数据并传给 `geoJson`。请求失败会抛出异常，生产项目应处理错误。点击区域通过 `region-click` 回调获取区域信息，业务侧可加载下一级 GeoJSON 并更新 `geoJson`。

## 属性和事件

| 属性 | 说明 |
|---|---|
| `geoJson` | GeoJSON 数据，初始可为 `null` |
| `regionData` | 区域业务数据，按 `adcode` 或 `name` 匹配 |
| `markers` | 光柱或涟漪点位数组 |
| `flyLines` | 飞线数组，起终点可用行政代码或经纬度 |
| `theme` | `cyber-blue`、`emerald`、`amber`、`crimson` 或主题对象 |
| `themeOverrides` | 局部覆盖主题颜色 |
| `effects` | 辉光、纹理、底环、标签、透明背景等设置 |
| `showTooltip` | 是否显示提示，默认 `true` |

`region-click` 返回区域信息，`region-hover` 返回悬停信息或 `null`。`context-lost` 和 `context-restored` 分别通知 WebGL 上下文丢失和恢复。使用 `tooltip` 插槽的 `region`、`data` 作用域参数自定义提示内容。

类型可通过 `import type { GeoJsonData, RegionDataItem, MapMarkerItem, MapFlyLineItem, Map3DEffects } from '@dh-zhouzheng/map3d'` 导入。组件依赖 Three.js 的 ES 模块时，优先使用 ESM 入口。

## 暴露方法（via `ref`）

* `resetView(smooth?: boolean)`：平滑复位默认观察视角
* `focusRegion(adcodeOrName: string | number)`：平滑聚焦到指定省/市/区
* `project(lng: number, lat: number)`：经纬度转当前 3D 世界坐标
* `getEngine()`：获取底层 `Map3DEngine` 实例进行高级扩展

## 放入 Monorepo 并发布

```bash
npm install
npm run type-check -w packages/map3d
npm run build -w packages/map3d
npm pack -w packages/map3d --dry-run
```

确认版本和打包内容后，可在仓库根目录执行 `npm publish -w packages/map3d --access public --registry=https://registry.npmjs.org/`。
