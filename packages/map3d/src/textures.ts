import * as THREE from 'three'

/**
 * 程序化生成板块顶面纹理（网格+点阵 / 纯点阵），零外部图片依赖
 */
export function createTopTechTexture(
  mode: 'grid' | 'dots',
  baseHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = baseHex
  ctx.fillRect(0, 0, size, size)

  const accent = new THREE.Color(accentHex)
  const r = Math.round(accent.r * 255)
  const g = Math.round(accent.g * 255)
  const b = Math.round(accent.b * 255)

  const step = 32
  if (mode === 'grid') {
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.16)`
    ctx.lineWidth = 1
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, size)
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(size, i)
      ctx.stroke()
    }

    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.05)`
    for (let i = -size; i < size * 2; i += 16) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i + size, size)
      ctx.stroke()
    }
  }

  ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.42)`
  for (let x = 0; x <= size; x += step) {
    for (let y = 0; y <= size; y += step) {
      ctx.beginPath()
      ctx.arc(x, y, mode === 'dots' ? 1.8 : 1.35, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  // 归一化后地图固定为 72x72，repeat 0.08 保证各级地图纹理疏密完全一致
  texture.repeat.set(0.08, 0.08)
  texture.needsUpdate = true
  return texture
}

/**
 * 程序化绘制底部旋转科技刻度环贴图
 */
export function createTechRingTexture(isOuter: boolean, colorHex: string): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const cx = size / 2
  const cy = size / 2

  const col = new THREE.Color(colorHex)
  const r = Math.round(col.r * 255)
  const g = Math.round(col.g * 255)
  const b = Math.round(col.b * 255)

  ctx.clearRect(0, 0, size, size)

  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${isOuter ? 0.45 : 0.65})`
  ctx.lineWidth = isOuter ? 2 : 3
  ctx.setLineDash(isOuter ? [18, 12] : [6, 10])
  ctx.beginPath()
  ctx.arc(cx, cy, isOuter ? 236 : 196, 0, Math.PI * 2)
  ctx.stroke()

  ctx.setLineDash([])
  const ticks = isOuter ? 72 : 36
  for (let i = 0; i < ticks; i++) {
    const angle = (i / ticks) * Math.PI * 2
    const r1 = isOuter ? 218 : 176
    const r2 = isOuter ? (i % 6 === 0 ? 232 : 225) : 188
    ctx.strokeStyle =
      i % 6 === 0 ? `rgba(${r}, ${g}, ${b}, 0.92)` : `rgba(${r}, ${g}, ${b}, 0.28)`
    ctx.lineWidth = i % 6 === 0 ? 2 : 1
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1)
    ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2)
    ctx.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

/**
 * 程序化绘制涟漪光圈贴图
 */
export function createRippleTexture(colorHex: string): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const cx = size / 2
  const cy = size / 2

  const col = new THREE.Color(colorHex)
  const r = Math.round(col.r * 255)
  const g = Math.round(col.g * 255)
  const b = Math.round(col.b * 255)

  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 60)
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.95)`)
  grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.35)`)
  grad.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, 0.75)`)
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)

  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(cx, cy, 60, 0, Math.PI * 2)
  ctx.fill()

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}
