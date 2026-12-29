export type CaptchaMode = 'slider' | 'click'

export type SliderShape = 'classic' | 'rounded' | 'wave' | 'diamond' | 'heart'

export interface BaseCaptchaOptions {
  /** 画布宽度（默认 300） */
  width?: number
  /** 画布高度（默认 160） */
  height?: number
  /** 有效期（秒），默认 30 秒；设为 0 表示不过期 */
  expireSeconds?: number
}

export interface SliderCaptchaOptions extends BaseCaptchaOptions {
  /** 拼图块边长（默认 44） */
  pieceSize?: number
  /** 缺口形状，不传则每次随机（默认 'random'） */
  shape?: SliderShape | 'random'
  /** 允许的水平误差像素（默认 6） */
  tolerance?: number
  /** 是否开启基础人类拖动轨迹检测（默认 true） */
  checkHuman?: boolean
}

export interface ClickCaptchaOptions extends BaseCaptchaOptions {
  /** 画布中生成的图形总数（默认 5） */
  totalCount?: number
  /** 需要依次点击的目标数量（默认 3） */
  targetCount?: number
  /** 点击命中判定半径像素（默认 24） */
  hitRadius?: number
}

export type VerifyReason = 'ok' | 'expired' | 'used' | 'mismatch' | 'bot' | 'incomplete'

export interface VerifyResult {
  valid: boolean
  reason: VerifyReason
}

export interface DragTrackPoint {
  x: number
  y: number
  t: number
}

export interface SliderSession {
  mode: 'slider'
  shape: SliderShape
  width: number
  height: number
  pieceSize: number
  bgDataUrl: string
  pieceDataUrl: string
  maxOffset: number
  expiresAt: number
  verify: (offsetX: number, track?: DragTrackPoint[]) => VerifyResult
  isInvalidated: () => boolean
}

export interface ClickPromptItem {
  id: string
  label: string
  iconDataUrl: string
}

export interface ClickPoint {
  x: number
  y: number
}

export interface ClickSession {
  mode: 'click'
  width: number
  height: number
  targetCount: number
  bgDataUrl: string
  promptItems: ClickPromptItem[]
  expiresAt: number
  verify: (points: ClickPoint[]) => VerifyResult
  isInvalidated: () => boolean
}

const BASE64_TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const SLIDER_SHAPES: SliderShape[] = ['classic', 'rounded', 'wave', 'diamond', 'heart']

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randFloat(min: number, max: number) {
  return Math.random() * (max - min) + min
}

export function utf8ToBase64(input: string): string {
  const bytes: number[] = []
  for (let i = 0; i < input.length; i++) {
    let code = input.charCodeAt(i)
    if (code < 0x80) {
      bytes.push(code)
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    } else {
      i++
      code = 0x10000 + (((code & 0x3ff) << 10) | (input.charCodeAt(i) & 0x3ff))
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      )
    }
  }
  let output = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i]
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0
    output += BASE64_TABLE[b1 >> 2]
    output += BASE64_TABLE[((b1 & 3) << 4) | (b2 >> 4)]
    output += i + 1 < bytes.length ? BASE64_TABLE[((b2 & 15) << 2) | (b3 >> 6)] : '='
    output += i + 2 < bytes.length ? BASE64_TABLE[b3 & 63] : '='
  }
  return output
}

function toSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;base64,${utf8ToBase64(svg)}`
}

const PALETTES = [
  { sky1: '#1e3a8a', sky2: '#3b82f6', sun: '#fde047', m1: '#1d4ed8', m2: '#1e40af', m3: '#0f172a' },
  { sky1: '#7c2d12', sky2: '#f97316', sun: '#fef08a', m1: '#c2410c', m2: '#9a3412', m3: '#431407' },
  { sky1: '#064e3b', sky2: '#10b981', sun: '#fef9c3', m1: '#047857', m2: '#065f46', m3: '#022c22' },
  { sky1: '#4c1d95', sky2: '#8b5cf6', sun: '#fbcfe8', m1: '#6d28d9', m2: '#5b21b6', m3: '#2e1065' }
]

function buildSceneContent(width: number, height: number): string {
  const p = PALETTES[rand(0, PALETTES.length - 1)]
  const sunX = rand(Math.round(width * 0.15), Math.round(width * 0.85))
  const sunY = rand(Math.round(height * 0.18), Math.round(height * 0.42))
  const sunR = rand(14, 22)
  const peak1X = rand(Math.round(width * 0.15), Math.round(width * 0.4))
  const peak1Y = rand(Math.round(height * 0.38), Math.round(height * 0.58))
  const peak2X = rand(Math.round(width * 0.55), Math.round(width * 0.85))
  const peak2Y = rand(Math.round(height * 0.34), Math.round(height * 0.56))

  let bubbles = ''
  for (let i = 0; i < 6; i++) {
    bubbles += `<circle cx="${rand(10, width - 10)}" cy="${rand(10, height - 10)}" r="${rand(4, 14)}" fill="#ffffff" opacity="${randFloat(0.06, 0.16).toFixed(2)}"/>`
  }

  return `<defs><linearGradient id="dhSky" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="${p.sky1}"/><stop offset="100%" stop-color="${p.sky2}"/></linearGradient></defs><rect width="${width}" height="${height}" fill="url(#dhSky)"/><circle cx="${sunX}" cy="${sunY}" r="${sunR}" fill="${p.sun}" opacity="0.92"/><path d="M0 ${height} L0 ${Math.round(height * 0.72)} L${peak1X} ${peak1Y} L${Math.round(width * 0.65)} ${Math.round(height * 0.78)} L${width} ${Math.round(height * 0.6)} L${width} ${height} Z" fill="${p.m1}" opacity="0.88"/><path d="M0 ${height} L${Math.round(width * 0.25)} ${Math.round(height * 0.78)} L${peak2X} ${peak2Y} L${width} ${Math.round(height * 0.75)} L${width} ${height} Z" fill="${p.m2}" opacity="0.92"/><path d="M0 ${height} Q${Math.round(width * 0.35)} ${Math.round(height * 0.78)} ${Math.round(width * 0.6)} ${Math.round(height * 0.88)} T${width} ${Math.round(height * 0.82)} L${width} ${height} Z" fill="${p.m3}" opacity="0.95"/>${bubbles}`
}

/**
 * 生成多种随机拼图缺口路径
 */
function buildJigsawPath(x: number, y: number, s: number, shape: SliderShape): string {
  const r = Number((s * 0.18).toFixed(1))
  const mid = Number((s / 2).toFixed(1))

  if (shape === 'diamond') {
    return [
      `M ${x + mid} ${y - r * 0.3}`,
      `L ${x + s + r * 0.3} ${y + mid}`,
      `L ${x + mid} ${y + s + r * 0.3}`,
      `L ${x - r * 0.3} ${y + mid}`,
      `Z`
    ].join(' ')
  }

  if (shape === 'rounded') {
    const cr = Number((s * 0.26).toFixed(1))
    return [
      `M ${x + cr} ${y}`,
      `L ${x + s - cr} ${y}`,
      `Q ${x + s} ${y} ${x + s} ${y + cr}`,
      `L ${x + s} ${y + s - cr}`,
      `Q ${x + s} ${y + s} ${x + s - cr} ${y + s}`,
      `L ${x + cr} ${y + s}`,
      `Q ${x} ${y + s} ${x} ${y + s - cr}`,
      `L ${x} ${y + cr}`,
      `Q ${x} ${y} ${x + cr} ${y}`,
      `Z`
    ].join(' ')
  }

  if (shape === 'wave') {
    return [
      `M ${x} ${y}`,
      `L ${x + mid - r} ${y}`,
      `A ${r} ${r} 0 1 1 ${x + mid + r} ${y}`,
      `L ${x + s} ${y}`,
      `L ${x + s} ${y + mid - r}`,
      `A ${r} ${r} 0 1 0 ${x + s} ${y + mid + r}`,
      `L ${x + s} ${y + s}`,
      `L ${x + mid + r} ${y + s}`,
      `A ${r} ${r} 0 1 0 ${x + mid - r} ${y + s}`,
      `L ${x} ${y + s}`,
      `L ${x} ${y + mid + r}`,
      `A ${r} ${r} 0 1 1 ${x} ${y + mid - r}`,
      `Z`
    ].join(' ')
  }

  if (shape === 'heart') {
    const cx = x + mid
    return [
      `M ${cx} ${y + s}`,
      `C ${x} ${y + s * 0.72} ${x} ${y + s * 0.16} ${x + s * 0.28} ${y + s * 0.12}`,
      `C ${x + s * 0.42} ${y + s * 0.1} ${cx} ${y + s * 0.24} ${cx} ${y + s * 0.34}`,
      `C ${cx} ${y + s * 0.24} ${x + s * 0.58} ${y + s * 0.1} ${x + s * 0.72} ${y + s * 0.12}`,
      `C ${x + s} ${y + s * 0.16} ${x + s} ${y + s * 0.72} ${cx} ${y + s}`,
      `Z`
    ].join(' ')
  }

  // classic 经典拼图
  return [
    `M ${x} ${y}`,
    `L ${x + mid - r} ${y}`,
    `A ${r} ${r} 0 1 1 ${x + mid + r} ${y}`,
    `L ${x + s} ${y}`,
    `L ${x + s} ${y + mid - r}`,
    `A ${r} ${r} 0 1 1 ${x + s} ${y + mid + r}`,
    `L ${x + s} ${y + s}`,
    `L ${x} ${y + s}`,
    `L ${x} ${y + mid + r}`,
    `A ${r} ${r} 0 1 0 ${x} ${y + mid - r}`,
    `Z`
  ].join(' ')
}

export function createSliderSession(options: SliderCaptchaOptions = {}): SliderSession {
  const {
    width = 300,
    height = 160,
    pieceSize = 44,
    shape = 'random',
    tolerance = 6,
    expireSeconds = 30,
    checkHuman = true
  } = options

  const chosenShape: SliderShape =
    shape === 'random' ? SLIDER_SHAPES[rand(0, SLIDER_SHAPES.length - 1)] : shape

  const scene = buildSceneContent(width, height)
  const pad = Math.ceil(pieceSize * 0.28)
  const maxOffset = width - pieceSize - pad
  const targetX = rand(Math.round(width * 0.38), Math.max(Math.round(width * 0.45), maxOffset - 8))
  const targetY = rand(pad + 6, Math.max(pad + 10, height - pieceSize - pad - 6))

  const holePath = buildJigsawPath(targetX, targetY, pieceSize, chosenShape)
  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${scene}<path d="${holePath}" fill="rgba(15,23,42,0.58)" stroke="rgba(255,255,255,0.85)" stroke-width="1.6"/></svg>`

  const pieceW = pieceSize + pad * 2
  const piecePathLocal = buildJigsawPath(pad, targetY, pieceSize, chosenShape)
  const pieceSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pieceW}" height="${height}" viewBox="0 0 ${pieceW} ${height}"><defs><clipPath id="dhPieceClip"><path d="${piecePathLocal}"/></clipPath></defs><g clip-path="url(#dhPieceClip)"><g transform="translate(${pad - targetX}, 0)">${scene}</g></g><path d="${piecePathLocal}" fill="none" stroke="#ffffff" stroke-width="2"/></svg>`

  const expiresAt = expireSeconds > 0 ? Date.now() + expireSeconds * 1000 : 0
  let consumed = false
  const expectedOffset = targetX - pad

  return {
    mode: 'slider',
    shape: chosenShape,
    width,
    height,
    pieceSize: pieceW,
    bgDataUrl: toSvgDataUrl(bgSvg),
    pieceDataUrl: toSvgDataUrl(pieceSvg),
    maxOffset: width - pieceW,
    expiresAt,
    isInvalidated: () => consumed || (expiresAt > 0 && Date.now() > expiresAt),
    verify(offsetX: number, track?: DragTrackPoint[]): VerifyResult {
      if (consumed) return { valid: false, reason: 'used' }
      if (expiresAt > 0 && Date.now() > expiresAt) {
        consumed = true
        return { valid: false, reason: 'expired' }
      }
      consumed = true

      if (checkHuman && track && track.length > 0) {
        const duration = track[track.length - 1].t - track[0].t
        if (duration < 100 || track.length < 3) {
          return { valid: false, reason: 'bot' }
        }
      }

      const matched = Math.abs(offsetX - expectedOffset) <= tolerance
      return matched ? { valid: true, reason: 'ok' } : { valid: false, reason: 'mismatch' }
    }
  }
}

interface ShapeDef {
  id: string
  label: string
  color: string
  path: string
}

const CLICK_SHAPES: ShapeDef[] = [
  { id: 'star', label: '五角星', color: '#facc15', path: 'M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z' },
  { id: 'heart', label: '爱心', color: '#fb7185', path: 'M12 21 C12 21 3 14.8 3 8.5 C3 5.4 5.4 3 8.3 3 C10 3 11.4 3.9 12 5.2 C12.6 3.9 14 3 15.7 3 C18.6 3 21 5.4 21 8.5 C21 14.8 12 21 12 21 Z' },
  { id: 'bolt', label: '闪电', color: '#38bdf8', path: 'M13 2 L4 13.5 L11 13.5 L10 22 L20 10.5 L13 10.5 Z' },
  { id: 'diamond', label: '菱形', color: '#c084fc', path: 'M12 2 L21 12 L12 22 L3 12 Z' },
  { id: 'triangle', label: '三角', color: '#4ade80', path: 'M12 3 L22 20 L2 20 Z' },
  { id: 'shield', label: '盾牌', color: '#fb923c', path: 'M12 2 L20 5.5 L20 12 C20 17 16.5 20.5 12 22 C7.5 20.5 4 17 4 12 L4 5.5 Z' }
]

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function createClickSession(options: ClickCaptchaOptions = {}): ClickSession {
  const {
    width = 300,
    height = 160,
    totalCount = 5,
    targetCount = 3,
    hitRadius = 24,
    expireSeconds = 30
  } = options

  const safeTotal = Math.min(Math.max(totalCount, 3), CLICK_SHAPES.length)
  const safeTarget = Math.min(Math.max(targetCount, 2), safeTotal)
  const selected = shuffle(CLICK_SHAPES).slice(0, safeTotal)

  const placed: Array<{ shape: ShapeDef; x: number; y: number; rotate: number }> = []
  const margin = 28
  for (const shape of selected) {
    let x = rand(margin, width - margin)
    let y = rand(margin, height - margin)
    for (let attempt = 0; attempt < 40; attempt++) {
      const cx = rand(margin, width - margin)
      const cy = rand(margin, height - margin)
      if (!placed.some((p) => Math.hypot(p.x - cx, p.y - cy) < 46)) {
        x = cx
        y = cy
        break
      }
    }
    placed.push({ shape, x, y, rotate: rand(-20, 20) })
  }

  const scene = buildSceneContent(width, height)
  const iconsSvg = placed
    .map(({ shape, x, y, rotate }) => `<g transform="translate(${x}, ${y}) rotate(${rotate}) translate(-14, -14) scale(1.18)"><circle cx="12" cy="12" r="14" fill="rgba(15,23,42,0.35)"/><path d="${shape.path}" fill="${shape.color}" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/></g>`)
    .join('')

  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${scene}${iconsSvg}</svg>`

  const targets = shuffle(placed).slice(0, safeTarget)
  const promptItems: ClickPromptItem[] = targets.map(({ shape }) => {
    const miniSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><path d="${shape.path}" fill="${shape.color}" stroke="#334155" stroke-width="1.2" stroke-linejoin="round"/></svg>`
    return { id: shape.id, label: shape.label, iconDataUrl: toSvgDataUrl(miniSvg) }
  })

  const expectedPoints = targets.map((t) => ({ x: t.x, y: t.y }))
  const expiresAt = expireSeconds > 0 ? Date.now() + expireSeconds * 1000 : 0
  let consumed = false

  return {
    mode: 'click',
    width,
    height,
    targetCount: safeTarget,
    bgDataUrl: toSvgDataUrl(bgSvg),
    promptItems,
    expiresAt,
    isInvalidated: () => consumed || (expiresAt > 0 && Date.now() > expiresAt),
    verify(points: ClickPoint[]): VerifyResult {
      if (consumed) return { valid: false, reason: 'used' }
      if (expiresAt > 0 && Date.now() > expiresAt) {
        consumed = true
        return { valid: false, reason: 'expired' }
      }
      if (!points || points.length < expectedPoints.length) {
        return { valid: false, reason: 'incomplete' }
      }
      consumed = true
      const allMatched = expectedPoints.every((target, idx) => Math.hypot(points[idx].x - target.x, points[idx].y - target.y) <= hitRadius)
      return allMatched ? { valid: true, reason: 'ok' } : { valid: false, reason: 'mismatch' }
    }
  }
}
