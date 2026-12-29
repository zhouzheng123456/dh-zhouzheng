import type { App } from 'vue'
import DhMap3D from './components/DhMap3D.vue'

export { DhMap3D }
export { Map3DEngine } from './core/engine'
export { MAP3D_THEMES, resolveTheme } from './themes'
export { mercatorProject, createNormalizedProjection, fetchGeoJson } from './geo'
export type {
  ThemePresetName,
  Map3DTheme,
  BloomEffectOptions,
  Map3DEffects,
  RegionDataItem,
  MapMarkerItem,
  MapFlyLineItem,
  RegionInfo,
  RegionHoverPayload,
  GeoFeature,
  GeoJsonData
} from './types'

export default {
  install(app: App) {
    app.component('DhMap3D', DhMap3D)
  }
}
