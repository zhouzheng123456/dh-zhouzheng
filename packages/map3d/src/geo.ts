import type { GeoJsonData } from './types'

/**
 * 纯 TS 墨卡托投影（零外部依赖，替代 d3-geo）
 * 返回原始平面坐标 [x, y]，Y 轴朝上（适配 Three.js 坐标系）
 */
export function mercatorProject(lng: number, lat: number): [number, number] {
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat))
  const radLng = (lng * Math.PI) / 180
  const radLat = (clampedLat * Math.PI) / 180
  const x = radLng
  const y = Math.log(Math.tan(Math.PI / 4 + radLat / 2))
  return [x, y]
}

export interface ProjectionTransform {
  centerX: number
  centerY: number
  scale: number
  project: (lng: number, lat: number) => [number, number]
}

/**
 * 遍历 GeoJSON 所有顶点，计算包围盒并生成自动居中且归一化到 targetSize 的投影器
 */
export function createNormalizedProjection(
  geoJson: GeoJsonData,
  targetSize = 72
): ProjectionTransform {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity

  const visitRing = (ring: number[][]) => {
    for (let i = 0; i < ring.length; i++) {
      const coord = ring[i]
      if (!coord || coord.length < 2) continue
      const [x, y] = mercatorProject(coord[0], coord[1])
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }

  for (const feature of geoJson.features) {
    const geom = feature.geometry
    if (!geom || !geom.coordinates) continue
    const polygons =
      geom.type === 'Polygon'
        ? [geom.coordinates]
        : geom.type === 'MultiPolygon'
          ? geom.coordinates
          : []
    for (const polygon of polygons) {
      if (polygon[0]) visitRing(polygon[0])
    }
  }

  if (!Number.isFinite(minX)) {
    return {
      centerX: 0,
      centerY: 0,
      scale: 1,
      project: () => [0, 0]
    }
  }

  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const span = Math.max(maxX - minX, maxY - minY, 1e-6)
  const scale = targetSize / span

  return {
    centerX,
    centerY,
    scale,
    project(lng: number, lat: number): [number, number] {
      const [mx, my] = mercatorProject(lng, lat)
      return [(mx - centerX) * scale, (my - centerY) * scale]
    }
  }
}

const geoCache = new Map<string, GeoJsonData>()

/**
 * 可选工具函数：从阿里云 DataV.GeoAtlas 拉取标准行政区划 GeoJSON（带内存缓存）
 * 内网项目可直接传本地 JSON 给 <DhMap3D :geo-json="localJson" />，无需调用此函数
 */
export async function fetchGeoJson(
  adcode: string | number,
  baseUrl = 'https://geo.datav.aliyun.com/areas_v3/bound'
): Promise<GeoJsonData> {
  const code = String(adcode)
  const cached = geoCache.get(code)
  if (cached) return cached

  const cleanBase = baseUrl.replace(/\/+$/, '')
  const urls = [`${cleanBase}/${code}_full.json`, `${cleanBase}/${code}.json`]

  for (const url of urls) {
    try {
      const res = await fetch(url)
      if (res.ok) {
        const data = (await res.json()) as GeoJsonData
        if (data && Array.isArray(data.features) && data.features.length > 0) {
          geoCache.set(code, data)
          return data
        }
      }
    } catch {
      // 尝试下一个地址
    }
  }

  throw new Error(`未找到行政区划 ${code} 的 GeoJSON 边界数据`)
}
