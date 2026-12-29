export type ThemePresetName = 'cyber-blue' | 'emerald' | 'amber' | 'crimson'

export interface Map3DTheme {
  /** 场景背景色（transparent 为 true 时忽略） */
  background: string
  /** 远景雾效颜色 */
  fogColor: string
  /** 板块顶面默认底色 */
  topColor: string
  /** 板块顶面自发光色 */
  topEmissive: string
  /** 悬停高亮顶面色 */
  hoverColor: string
  /** 悬停高亮自发光色 */
  hoverEmissive: string
  /** 侧面渐变底部颜色 */
  sideBottom: string
  /** 侧面渐变顶部发光颜色 */
  sideTop: string
  /** 顶部边界描边色 */
  borderTop: string
  /** 底部边界轮廓色 */
  borderBottom: string
  /** 底座外环刻度色 */
  ringOuter: string
  /** 底座内环刻度色 */
  ringInner: string
  /** 网格地面主线色 */
  gridPrimary: string
  /** 网格地面次线色 */
  gridSecondary: string
  /** 区域业务数值热力色阶（低 -> 高） */
  heatColors: string[]
  /** 默认光柱颜色 */
  barColor: string
  /** 默认涟漪光点颜色 */
  rippleColor: string
  /** 默认城市飞线颜色 */
  flyLineColor: string
  /** 地名标签文字色 */
  labelColor: string
  /** 地名标签背景色 */
  labelBg: string
}

export interface BloomEffectOptions {
  enabled?: boolean
  strength?: number
  radius?: number
  threshold?: number
}

export interface Map3DEffects {
  /** 地图立体拉伸厚度，默认 3.2 */
  depth?: number
  /** 顶面程序化纹理：'grid' 网格点阵 | 'dots' 纯点阵 | 'none' 纯色，默认 'grid' */
  topTexture?: 'grid' | 'dots' | 'none'
  /** 后期辉光配置 */
  bloom?: BloomEffectOptions
  /** 是否显示底部双层旋转科技刻度环，默认 true */
  baseRing?: boolean
  /** 是否显示底部科技网格地面，默认 true */
  gridFloor?: boolean
  /** 是否显示地名标签，默认 true */
  showLabel?: boolean
  /** 是否开启地名标签 2D 屏幕碰撞防重叠，默认 true */
  labelCollision?: boolean
  /** Hover 板块抬升高度（设为 0 关闭），默认 1.6 */
  hoverElevation?: number
  /** 无人操作时是否缓慢自转，默认 false */
  autoRotate?: boolean
  /** 是否透明画布背景（透出大屏底层背景），默认 false */
  transparent?: boolean
}

export interface RegionDataItem {
  /** 行政区划代码（优先匹配） */
  adcode?: string | number
  /** 区域名称（备用匹配） */
  name?: string
  /** 业务数值（用于自动热力填色） */
  value?: number
  /** 可选：手动指定该区域颜色，覆盖热力色阶 */
  color?: string
  /** 业务扩展字段，原样透传给 tooltip 插槽与事件 */
  extra?: Record<string, any>
  [key: string]: any
}

export interface MapMarkerItem {
  id?: string | number
  /** 按行政区划中心定位（与 coord 二选一） */
  adcode?: string | number
  /** 区域名称（备用定位） */
  name?: string
  /** 直接按经纬度 [lng, lat] 定位 */
  coord?: [number, number]
  /** 点位类型：'bar' 3D光柱 | 'ripple' 涟漪光圈，默认 'ripple' */
  type?: 'bar' | 'ripple'
  /** 数值（type='bar' 时决定光柱高度） */
  value?: number
  /** 自定义颜色 */
  color?: string
  /** 光柱最大高度缩放系数或自定义标签 */
  label?: string
  extra?: Record<string, any>
}

export interface MapFlyLineItem {
  id?: string | number
  /** 起点：adcode 或 [lng, lat] 经纬度 */
  from: string | number | [number, number]
  /** 终点：adcode 或 [lng, lat] 经纬度 */
  to: string | number | [number, number]
  /** 飞线颜色 */
  color?: string
  /** 拱形高度（默认自动按距离计算） */
  arcHeight?: number
  /** 流动速度（默认 0.45） */
  speed?: number
  value?: number
  extra?: Record<string, any>
}

export interface RegionInfo {
  adcode?: string | number
  name: string
  level: string
  childrenNum: number
  /** 匹配到的业务数据项 */
  data?: RegionDataItem | null
}

export interface RegionHoverPayload extends RegionInfo {
  x: number
  y: number
}

export interface GeoFeature {
  type: 'Feature'
  properties: Record<string, any>
  geometry: {
    type: 'Polygon' | 'MultiPolygon'
    coordinates: any[]
  }
}

export interface GeoJsonData {
  type: 'FeatureCollection'
  features: GeoFeature[]
}
