<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { Map3DEngine } from '../core/engine'
import type {
  GeoJsonData,
  Map3DEffects,
  Map3DTheme,
  MapFlyLineItem,
  MapMarkerItem,
  RegionDataItem,
  RegionHoverPayload,
  RegionInfo,
  ThemePresetName
} from '../types'

const props = withDefaults(
  defineProps<{
    /** 行政区划 GeoJSON 数据 */
    geoJson: GeoJsonData | null
    /** 区域业务数据（用于热力填色与 Tooltip 透传） */
    regionData?: RegionDataItem[]
    /** 3D 光柱 / 涟漪光点数据 */
    markers?: MapMarkerItem[]
    /** 城市飞线数据 */
    flyLines?: MapFlyLineItem[]
    /** 内置主题名或自定义主题对象 */
    theme?: ThemePresetName | Partial<Map3DTheme>
    /** 局部主题配色覆盖 */
    themeOverrides?: Partial<Map3DTheme>
    /** 特效与性能开关 */
    effects?: Map3DEffects
    /** 是否显示内置 Tooltip 容器（支持 #tooltip 作用域插槽自定义内容） */
    showTooltip?: boolean
  }>(),
  {
    geoJson: null,
    regionData: () => [],
    markers: () => [],
    flyLines: () => [],
    theme: 'cyber-blue',
    showTooltip: true
  }
)

const emit = defineEmits<{
  (e: 'region-click', region: RegionInfo): void
  (e: 'region-hover', payload: RegionHoverPayload | null): void
  (e: 'context-lost'): void
  (e: 'context-restored'): void
}>()

const containerRef = ref<HTMLElement | null>(null)
const hoverState = ref<RegionHoverPayload | null>(null)
let engine: Map3DEngine | null = null

onMounted(() => {
  if (!containerRef.value) return
  engine = new Map3DEngine(containerRef.value, {
    theme: props.theme,
    themeOverrides: props.themeOverrides,
    effects: props.effects,
    callbacks: {
      onRegionClick: (region) => emit('region-click', region),
      onRegionHover: (payload) => {
        hoverState.value = payload
        emit('region-hover', payload)
      },
      onContextLost: () => emit('context-lost'),
      onContextRestored: () => emit('context-restored')
    }
  })

  if (props.geoJson) {
    engine.setGeoJson(props.geoJson)
  }
  if (props.regionData.length) {
    engine.setRegionData(props.regionData)
  }
  if (props.markers.length) {
    engine.setMarkers(props.markers)
  }
  if (props.flyLines.length) {
    engine.setFlyLines(props.flyLines)
  }
})

watch(
  () => props.geoJson,
  (val) => {
    engine?.setGeoJson(val)
  }
)

watch(
  () => props.regionData,
  (val) => {
    engine?.setRegionData(val)
  },
  { deep: true }
)

watch(
  () => props.markers,
  (val) => {
    engine?.setMarkers(val)
  },
  { deep: true }
)

watch(
  () => props.flyLines,
  (val) => {
    engine?.setFlyLines(val)
  },
  { deep: true }
)

watch(
  () => [props.theme, props.themeOverrides] as const,
  ([theme, overrides]) => {
    engine?.setTheme(theme, overrides)
  },
  { deep: true }
)

watch(
  () => props.effects,
  (val) => {
    engine?.setEffects(val)
  },
  { deep: true }
)

onBeforeUnmount(() => {
  engine?.dispose()
  engine = null
})

defineExpose({
  resetView: (smooth = true) => engine?.resetView(smooth),
  focusRegion: (adcodeOrName: string | number) => engine?.focusRegion(adcodeOrName) ?? false,
  project: (lng: number, lat: number) => engine?.project(lng, lat) ?? null,
  getEngine: () => engine
})
</script>

<template>
  <div ref="containerRef" class="dh-map3d-root">
    <div
      v-if="showTooltip && hoverState"
      class="dh-map3d-tooltip"
      :style="{ left: hoverState.x + 16 + 'px', top: hoverState.y + 16 + 'px' }"
    >
      <slot name="tooltip" :region="hoverState" :data="hoverState.data">
        <div class="dh-map3d-tooltip-title">{{ hoverState.name }}</div>
        <div v-if="hoverState.data?.value !== undefined" class="dh-map3d-tooltip-row">
          指标值：{{ hoverState.data.value }}
        </div>
        <div v-else-if="hoverState.adcode" class="dh-map3d-tooltip-row">
          行政代码：{{ hoverState.adcode }}
        </div>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.dh-map3d-root {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.dh-map3d-tooltip {
  position: fixed;
  z-index: 30;
  pointer-events: none;
  padding: 10px 14px;
  border-radius: 8px;
  background: rgba(2, 8, 23, 0.88);
  border: 1px solid rgba(56, 189, 248, 0.45);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  color: #f8fafc;
  font-size: 12px;
  line-height: 1.5;
}
.dh-map3d-tooltip-title {
  font-size: 14px;
  font-weight: 600;
  color: #38bdf8;
  margin-bottom: 2px;
}
.dh-map3d-tooltip-row {
  color: #cbd5e1;
}
:deep(.dh-map3d-label) {
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.4px;
  padding: 1px 4px;
  border-radius: 3px;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
  white-space: nowrap;
  user-select: none;
  pointer-events: none;
}
</style>
