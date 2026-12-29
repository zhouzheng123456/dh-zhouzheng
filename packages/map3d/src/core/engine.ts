import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { createNormalizedProjection, type ProjectionTransform } from '../geo'
import { createRippleTexture, createTechRingTexture, createTopTechTexture } from '../textures'
import { resolveTheme } from '../themes'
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

const TARGET_MAP_SIZE = 72
const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 62, 68)
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0)

export interface Map3DEngineCallbacks {
  onRegionClick?: (region: RegionInfo) => void
  onRegionHover?: (payload: RegionHoverPayload | null) => void
  onContextLost?: () => void
  onContextRestored?: () => void
}

interface RegionRecord {
  group: THREE.Group
  adcode?: string | number
  name: string
  level: string
  childrenNum: number
  center: [number, number]
  meshes: THREE.Mesh[]
  baseMaterial: THREE.MeshStandardMaterial
  isDynamicMat: boolean
  labelObj: CSS2DObject | null
  targetZ: number
  bizData: RegionDataItem | null
}

interface RippleAnimItem {
  mesh: THREE.Mesh
  phase: number
}

export class Map3DEngine {
  private readonly container: HTMLElement
  private readonly callbacks: Map3DEngineCallbacks

  private theme: Map3DTheme
  private effects: Required<Omit<Map3DEffects, 'bloom'>> & {
    bloom: Required<NonNullable<Map3DEffects['bloom']>>
  }

  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer
  private composer: EffectComposer | null = null
  private bloomPass: UnrealBloomPass | null = null
  private labelRenderer!: CSS2DRenderer
  private controls!: OrbitControls

  // 分层容器（均绕 X 轴旋转 -90°，使本地 +Z 朝世界 +Y）
  private rootGroup!: THREE.Group
  private mapGroup!: THREE.Group
  private markerGroup!: THREE.Group
  private flyLineGroup!: THREE.Group

  // 底座装饰（用于完整释放显存与动态换肤）
  private gridHelper: THREE.GridHelper | null = null
  private baseRingOuter: THREE.Mesh | null = null
  private baseRingInner: THREE.Mesh | null = null
  private ringOuterTex: THREE.CanvasTexture | null = null
  private ringInnerTex: THREE.CanvasTexture | null = null

  // 共享地图纹理与材质
  private topTechTexture: THREE.CanvasTexture | null = null
  private defaultTopMat!: THREE.MeshStandardMaterial
  private hoverTopMat!: THREE.MeshStandardMaterial
  private sideShaderMat!: THREE.ShaderMaterial
  private topBorderMat!: THREE.LineBasicMaterial
  private bottomBorderMat!: THREE.LineBasicMaterial

  // 状态与数据缓存
  private projection: ProjectionTransform | null = null
  private regions: RegionRecord[] = []
  private interactMeshes: THREE.Mesh[] = []
  private hoveredRecord: RegionRecord | null = null
  private currentRegionData: RegionDataItem[] = []
  private currentMarkers: MapMarkerItem[] = []
  private currentFlyLines: MapFlyLineItem[] = []

  // 动画与特效状态
  private rippleAnims: RippleAnimItem[] = []
  private flyLineMaterials: THREE.ShaderMaterial[] = []
  private clock = new THREE.Clock()
  private animId = 0
  private isContextLost = false
  private resizeObserver: ResizeObserver | null = null

  // 平滑相机过渡（Lerp），用户拖拽时自动打断
  private camLerpActive = false
  private camTargetPos = DEFAULT_CAMERA_POS.clone()
  private camTargetLookAt = DEFAULT_TARGET.clone()

  // 交互射线
  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2(-999, -999)
  private pointerDownPos = { x: 0, y: 0 }
  private frameCount = 0

  constructor(
    container: HTMLElement,
    options: {
      theme?: ThemePresetName | Partial<Map3DTheme>
      themeOverrides?: Partial<Map3DTheme>
      effects?: Map3DEffects
      callbacks?: Map3DEngineCallbacks
    } = {}
  ) {
    this.container = container
    this.callbacks = options.callbacks || {}
    this.theme = resolveTheme(options.theme, options.themeOverrides)
    this.effects = this.normalizeEffects(options.effects)

    this.initScene()
  }

  private normalizeEffects(e?: Map3DEffects) {
    return {
      depth: e?.depth ?? 3.2,
      topTexture: e?.topTexture ?? 'grid',
      baseRing: e?.baseRing ?? true,
      gridFloor: e?.gridFloor ?? true,
      showLabel: e?.showLabel ?? true,
      labelCollision: e?.labelCollision ?? true,
      hoverElevation: e?.hoverElevation ?? 1.6,
      autoRotate: e?.autoRotate ?? false,
      transparent: e?.transparent ?? false,
      bloom: {
        enabled: e?.bloom?.enabled ?? true,
        strength: e?.bloom?.strength ?? 0.5,
        radius: e?.bloom?.radius ?? 0.4,
        threshold: e?.bloom?.threshold ?? 0.62
      }
    }
  }

  private createSideShaderMaterial(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        uDepth: { value: this.effects.depth },
        uColorBottom: { value: new THREE.Color(this.theme.sideBottom) },
        uColorTop: { value: new THREE.Color(this.theme.sideTop) }
      },
      vertexShader: `
        varying float vZ;
        void main() {
          vZ = position.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uDepth;
        uniform vec3 uColorBottom;
        uniform vec3 uColorTop;
        varying float vZ;
        void main() {
          float t = clamp(vZ / max(uDepth, 0.001), 0.0, 1.0);
          float glow = smoothstep(0.72, 1.0, t) * 0.6;
          vec3 col = mix(uColorBottom, uColorTop, pow(t, 1.4)) + uColorTop * glow * 0.65;
          gl_FragColor = vec4(col, 0.96);
        }
      `,
      transparent: true
    })
  }

  private initScene(): void {
    const width = this.container.clientWidth || window.innerWidth
    const height = this.container.clientHeight || window.innerHeight

    this.scene = new THREE.Scene()
    this.applySceneBackground()

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000)
    this.camera.position.copy(DEFAULT_CAMERA_POS)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: this.effects.transparent,
      powerPreference: 'high-performance'
    })
    this.renderer.setSize(width, height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1
    if (this.effects.transparent) {
      this.renderer.setClearColor(0x000000, 0)
    }
    this.container.appendChild(this.renderer.domElement)

    // 仅在非透明背景下启用 UnrealBloomPass（透明画布叠加 Bloom 易产生黑边）
    if (!this.effects.transparent) {
      this.composer = new EffectComposer(this.renderer)
      this.composer.setSize(width, height)
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      this.composer.addPass(new RenderPass(this.scene, this.camera))
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        this.effects.bloom.strength,
        this.effects.bloom.radius,
        this.effects.bloom.threshold
      )
      this.bloomPass.enabled = this.effects.bloom.enabled
      this.composer.addPass(this.bloomPass)
      this.composer.addPass(new OutputPass())
    }

    this.labelRenderer = new CSS2DRenderer()
    this.labelRenderer.setSize(width, height)
    this.labelRenderer.domElement.style.position = 'absolute'
    this.labelRenderer.domElement.style.top = '0'
    this.labelRenderer.domElement.style.left = '0'
    this.labelRenderer.domElement.style.pointerEvents = 'none'
    this.container.appendChild(this.labelRenderer.domElement)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.maxPolarAngle = Math.PI / 2.15
    this.controls.minDistance = 10
    this.controls.maxDistance = 180
    this.controls.autoRotate = this.effects.autoRotate
    this.controls.autoRotateSpeed = 0.8
    this.controls.target.copy(DEFAULT_TARGET)
    // 用户开始手动拖拽时，立即打断相机平滑过渡
    this.controls.addEventListener('start', this.onControlsStart)

    // 灯光
    this.scene.add(new THREE.AmbientLight('#e2f1ff', 1.05))
    const dir1 = new THREE.DirectionalLight('#ffffff', 1.45)
    dir1.position.set(40, 80, 50)
    this.scene.add(dir1)
    const dir2 = new THREE.DirectionalLight('#bae6fd', 0.85)
    dir2.position.set(-50, 40, -40)
    this.scene.add(dir2)

    // 底座网格与旋转光环
    this.rebuildBaseDecor()

    // 共享材质
    this.rebuildTopTexture()
    this.defaultTopMat = new THREE.MeshStandardMaterial({
      map: this.topTechTexture,
      color: this.effects.topTexture === 'none' ? this.theme.topColor : '#e2f4ff',
      emissive: this.theme.topEmissive,
      metalness: 0.35,
      roughness: 0.42
    })
    this.hoverTopMat = new THREE.MeshStandardMaterial({
      map: this.topTechTexture,
      color: this.theme.hoverColor,
      emissive: this.theme.hoverEmissive,
      emissiveIntensity: 0.52,
      metalness: 0.25,
      roughness: 0.28
    })
    this.sideShaderMat = this.createSideShaderMaterial()
    this.topBorderMat = new THREE.LineBasicMaterial({
      color: this.theme.borderTop,
      transparent: true,
      opacity: 0.98
    })
    this.bottomBorderMat = new THREE.LineBasicMaterial({
      color: this.theme.borderBottom,
      transparent: true,
      opacity: 0.55
    })

    // 分层主容器
    this.rootGroup = new THREE.Group()
    this.rootGroup.rotation.x = -Math.PI / 2
    this.mapGroup = new THREE.Group()
    this.markerGroup = new THREE.Group()
    this.flyLineGroup = new THREE.Group()
    this.rootGroup.add(this.mapGroup, this.markerGroup, this.flyLineGroup)
    this.scene.add(this.rootGroup)

    // 事件绑定
    const dom = this.renderer.domElement
    dom.style.cursor = 'grab'
    dom.addEventListener('pointermove', this.onPointerMove)
    dom.addEventListener('pointerdown', this.onPointerDown)
    dom.addEventListener('pointerup', this.onPointerUp)
    dom.addEventListener('webglcontextlost', this.onWebGLContextLost)
    dom.addEventListener('webglcontextrestored', this.onWebGLContextRestored)

    this.resizeObserver = new ResizeObserver(() => this.handleResize())
    this.resizeObserver.observe(this.container)

    this.animate()
  }

  private applySceneBackground(): void {
    if (this.effects.transparent) {
      this.scene.background = null
      this.scene.fog = null
    } else {
      this.scene.background = new THREE.Color(this.theme.background)
      this.scene.fog = new THREE.FogExp2(this.theme.fogColor, 0.0042)
    }
  }

  private rebuildTopTexture(): void {
    this.topTechTexture?.dispose()
    this.topTechTexture = null
    if (this.effects.topTexture !== 'none') {
      this.topTechTexture = createTopTechTexture(
        this.effects.topTexture,
        this.theme.topColor,
        this.theme.sideTop
      )
    }
  }

  private disposeBaseDecor(): void {
    if (this.gridHelper) {
      this.scene.remove(this.gridHelper)
      this.gridHelper.geometry.dispose()
      const mat = this.gridHelper.material
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
      else mat.dispose()
      this.gridHelper = null
    }
    if (this.baseRingOuter) {
      this.scene.remove(this.baseRingOuter)
      this.baseRingOuter.geometry.dispose()
      ;(this.baseRingOuter.material as THREE.Material).dispose()
      this.baseRingOuter = null
    }
    if (this.baseRingInner) {
      this.scene.remove(this.baseRingInner)
      this.baseRingInner.geometry.dispose()
      ;(this.baseRingInner.material as THREE.Material).dispose()
      this.baseRingInner = null
    }
    this.ringOuterTex?.dispose()
    this.ringInnerTex?.dispose()
    this.ringOuterTex = null
    this.ringInnerTex = null
  }

  private rebuildBaseDecor(): void {
    this.disposeBaseDecor()

    if (this.effects.gridFloor) {
      this.gridHelper = new THREE.GridHelper(
        220,
        44,
        this.theme.gridPrimary,
        this.theme.gridSecondary
      )
      this.gridHelper.position.y = -0.6
      const mat = this.gridHelper.material as THREE.Material
      mat.transparent = true
      mat.opacity = 0.42
      this.scene.add(this.gridHelper)
    }

    if (this.effects.baseRing) {
      this.ringOuterTex = createTechRingTexture(true, this.theme.ringOuter)
      this.baseRingOuter = new THREE.Mesh(
        new THREE.PlaneGeometry(118, 118),
        new THREE.MeshBasicMaterial({
          map: this.ringOuterTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      )
      this.baseRingOuter.rotation.x = -Math.PI / 2
      this.baseRingOuter.position.y = -0.35
      this.scene.add(this.baseRingOuter)

      this.ringInnerTex = createTechRingTexture(false, this.theme.ringInner)
      this.baseRingInner = new THREE.Mesh(
        new THREE.PlaneGeometry(92, 92),
        new THREE.MeshBasicMaterial({
          map: this.ringInnerTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      )
      this.baseRingInner.rotation.x = -Math.PI / 2
      this.baseRingInner.position.y = -0.25
      this.scene.add(this.baseRingInner)
    }
  }

  /** 清理旧层级地图与动态材质 */
  private clearMap(): void {
    this.hoveredRecord = null
    this.interactMeshes = []
    this.pointer.set(-999, -999)
    this.renderer.domElement.style.cursor = 'grab'
    this.callbacks.onRegionHover?.(null)

    for (const rec of this.regions) {
      if (rec.isDynamicMat) {
        rec.baseMaterial.dispose()
      }
      if (rec.labelObj?.element?.parentNode) {
        rec.labelObj.element.parentNode.removeChild(rec.labelObj.element)
      }
    }
    this.regions = []

    this.mapGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        ;(obj as THREE.Mesh).geometry?.dispose()
      }
    })
    while (this.mapGroup.children.length > 0) {
      this.mapGroup.remove(this.mapGroup.children[0])
    }
    this.labelRenderer.domElement.innerHTML = ''
  }

  private clearMarkers(): void {
    this.rippleAnims = []
    this.markerGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.geometry?.dispose()
        const mat = mesh.material as THREE.Material & { map?: THREE.Texture }
        mat.map?.dispose()
        mat.dispose()
      }
    })
    while (this.markerGroup.children.length > 0) {
      this.markerGroup.remove(this.markerGroup.children[0])
    }
  }

  private clearFlyLines(): void {
    this.flyLineMaterials = []
    this.flyLineGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.geometry?.dispose()
        ;(mesh.material as THREE.Material).dispose()
      }
    })
    while (this.flyLineGroup.children.length > 0) {
      this.flyLineGroup.remove(this.flyLineGroup.children[0])
    }
  }

  /** 根据 GeoJSON 重建 3D 地图底图 */
  public setGeoJson(geoJson: GeoJsonData | null): void {
    this.clearMap()
    this.clearMarkers()
    this.clearFlyLines()
    this.projection = null

    if (!geoJson || !Array.isArray(geoJson.features) || geoJson.features.length === 0) return

    this.projection = createNormalizedProjection(geoJson, TARGET_MAP_SIZE)
    this.sideShaderMat.uniforms.uDepth.value = this.effects.depth

    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: this.effects.depth,
      bevelEnabled: false,
      curveSegments: 4
    }

    for (const feature of geoJson.features) {
      const props = feature.properties || {}
      const geom = feature.geometry
      if (!geom || !geom.coordinates) continue

      const group = new THREE.Group()
      const meshes: THREE.Mesh[] = []

      const polygons =
        geom.type === 'Polygon'
          ? [geom.coordinates]
          : geom.type === 'MultiPolygon'
            ? geom.coordinates
            : []

      let minX = Infinity
      let maxX = -Infinity
      let minY = Infinity
      let maxY = -Infinity

      for (const polygon of polygons) {
        const outerRing: number[][] = polygon[0]
        if (!outerRing || outerRing.length < 3) continue

        const shape = new THREE.Shape()
        const topPts: THREE.Vector3[] = []
        const bottomPts: THREE.Vector3[] = []

        for (let i = 0; i < outerRing.length; i++) {
          const coord = outerRing[i]
          const [x, y] = this.projection.project(coord[0], coord[1])
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y

          if (i === 0) shape.moveTo(x, y)
          else shape.lineTo(x, y)

          topPts.push(new THREE.Vector3(x, y, this.effects.depth + 0.08))
          bottomPts.push(new THREE.Vector3(x, y, 0.02))
        }

        for (let h = 1; h < polygon.length; h++) {
          const holeRing: number[][] = polygon[h]
          if (!holeRing || holeRing.length < 3) continue
          const holePath = new THREE.Path()
          for (let i = 0; i < holeRing.length; i++) {
            const [x, y] = this.projection.project(holeRing[i][0], holeRing[i][1])
            if (i === 0) holePath.moveTo(x, y)
            else holePath.lineTo(x, y)
          }
          shape.holes.push(holePath)
        }

        const extrudeGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings)
        const mesh = new THREE.Mesh(extrudeGeo, [this.defaultTopMat, this.sideShaderMat])
        group.add(mesh)
        meshes.push(mesh)
        this.interactMeshes.push(mesh)

        const topLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(topPts),
          this.topBorderMat
        )
        const bottomLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(bottomPts),
          this.bottomBorderMat
        )
        group.add(topLine, bottomLine)
      }

      let cx = Number.isFinite(minX) ? (minX + maxX) / 2 : 0
      let cy = Number.isFinite(minY) ? (minY + maxY) / 2 : 0
      const centerCoord = props.centroid || props.center
      if (Array.isArray(centerCoord) && centerCoord.length >= 2) {
        ;[cx, cy] = this.projection.project(centerCoord[0], centerCoord[1])
      }

      let labelObj: CSS2DObject | null = null
      if (props.name && Number.isFinite(minX)) {
        const el = document.createElement('div')
        el.className = 'dh-map3d-label'
        el.textContent = props.name
        el.style.color = this.theme.labelColor
        el.style.background = this.theme.labelBg
        el.style.display = this.effects.showLabel ? 'block' : 'none'
        labelObj = new CSS2DObject(el)
        labelObj.position.set(cx, cy, this.effects.depth + 0.5)
        group.add(labelObj)
      }

      const record: RegionRecord = {
        group,
        adcode: props.adcode,
        name: props.name || '未命名区域',
        level: props.level || '',
        childrenNum: props.childrenNum ?? 0,
        center: [cx, cy],
        meshes,
        baseMaterial: this.defaultTopMat,
        isDynamicMat: false,
        labelObj,
        targetZ: 0,
        bizData: null
      }

      meshes.forEach((m) => {
        m.userData = { record }
      })

      this.regions.push(record)
      this.mapGroup.add(group)
    }

    // 绑定业务数据层（热力填色、光柱/涟漪、飞线）
    this.setRegionData(this.currentRegionData)
    this.setMarkers(this.currentMarkers)
    this.setFlyLines(this.currentFlyLines)

    // 入场缓动 + 平滑回到默认视角
    this.rootGroup.scale.set(0.86, 0.86, 0.2)
    this.resetView(true)
  }

  /** 更新区域业务数据与热力填色（不重建几何体） */
  public setRegionData(dataList: RegionDataItem[] = []): void {
    this.currentRegionData = dataList || []
    if (this.regions.length === 0) return

    const byAdcode = new Map<string, RegionDataItem>()
    const byName = new Map<string, RegionDataItem>()
    let minVal = Infinity
    let maxVal = -Infinity

    for (const item of this.currentRegionData) {
      if (item.adcode !== undefined && item.adcode !== null) {
        byAdcode.set(String(item.adcode), item)
      }
      if (item.name) byName.set(item.name, item)
      if (typeof item.value === 'number' && Number.isFinite(item.value)) {
        if (item.value < minVal) minVal = item.value
        if (item.value > maxVal) maxVal = item.value
      }
    }

    const heatColors = this.theme.heatColors

    for (const rec of this.regions) {
      // 先释放旧动态材质
      if (rec.isDynamicMat) {
        rec.baseMaterial.dispose()
        rec.isDynamicMat = false
      }

      const matched =
        (rec.adcode !== undefined ? byAdcode.get(String(rec.adcode)) : undefined) ||
        byName.get(rec.name) ||
        null
      rec.bizData = matched

      let targetColorHex: string | null = null
      if (matched?.color) {
        targetColorHex = matched.color
      } else if (typeof matched?.value === 'number' && heatColors.length > 0) {
        const ratio =
          maxVal > minVal ? (matched.value - minVal) / (maxVal - minVal) : 0.5
        const idx = Math.min(
          heatColors.length - 1,
          Math.max(0, Math.floor(ratio * heatColors.length))
        )
        targetColorHex = heatColors[idx]
      }

      if (targetColorHex) {
        const dynMat = new THREE.MeshStandardMaterial({
          map: this.topTechTexture,
          color: targetColorHex,
          emissive: this.theme.topEmissive,
          metalness: 0.32,
          roughness: 0.42
        })
        rec.baseMaterial = dynMat
        rec.isDynamicMat = true
      } else {
        rec.baseMaterial = this.defaultTopMat
      }

      if (this.hoveredRecord !== rec) {
        rec.meshes.forEach((m) => {
          m.material = [rec.baseMaterial, this.sideShaderMat]
        })
      }
    }
  }

  /** 解析点位坐标（支持 adcode / name / [lng, lat]） */
  private resolvePointXY(
    ref: string | number | [number, number] | undefined,
    fallbackName?: string
  ): [number, number] | null {
    if (Array.isArray(ref) && ref.length >= 2 && this.projection) {
      return this.projection.project(ref[0], ref[1])
    }
    if (ref !== undefined && ref !== null) {
      const codeStr = String(ref)
      const hit = this.regions.find(
        (r) => (r.adcode !== undefined && String(r.adcode) === codeStr) || r.name === codeStr
      )
      if (hit) return hit.center
    }
    if (fallbackName) {
      const hit = this.regions.find((r) => r.name === fallbackName)
      if (hit) return hit.center
    }
    return null
  }

  /** 更新 3D 光柱与涟漪点位层 */
  public setMarkers(markers: MapMarkerItem[] = []): void {
    this.currentMarkers = markers || []
    this.clearMarkers()
    if (!this.projection || this.currentMarkers.length === 0) return

    let maxBarVal = 0
    for (const m of this.currentMarkers) {
      if (m.type === 'bar' && typeof m.value === 'number' && m.value > maxBarVal) {
        maxBarVal = m.value
      }
    }
    if (maxBarVal <= 0) maxBarVal = 1

    const baseZ = this.effects.depth + 0.12

    this.currentMarkers.forEach((item, idx) => {
      const xy = this.resolvePointXY(item.coord ?? item.adcode, item.name)
      if (!xy) return
      const [x, y] = xy

      if (item.type === 'bar') {
        const val = typeof item.value === 'number' ? Math.max(0, item.value) : maxBarVal * 0.5
        const height = Math.max(1.8, (val / maxBarVal) * 14)
        const color = item.color || this.theme.barColor

        const geo = new THREE.CylinderGeometry(0.45, 0.72, height, 6)
        geo.rotateX(Math.PI / 2)
        const mat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.88
        })
        const bar = new THREE.Mesh(geo, mat)
        bar.position.set(x, y, baseZ + height / 2)
        this.markerGroup.add(bar)

        // 光柱底部光环
        const ringGeo = new THREE.RingGeometry(0.65, 1.15, 24)
        const ringMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide
        })
        const ring = new THREE.Mesh(ringGeo, ringMat)
        ring.position.set(x, y, baseZ + 0.05)
        this.markerGroup.add(ring)
      } else {
        const color = item.color || this.theme.rippleColor
        const tex = createRippleTexture(color)
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), mat)
        plane.position.set(x, y, baseZ + 0.08)
        this.markerGroup.add(plane)
        this.rippleAnims.push({ mesh: plane, phase: (idx * 0.37) % 1 })
      }
    })
  }

  /** 更新城市飞线层（贝塞尔拱形流光 Shader） */
  public setFlyLines(lines: MapFlyLineItem[] = []): void {
    this.currentFlyLines = lines || []
    this.clearFlyLines()
    if (!this.projection || this.currentFlyLines.length === 0) return

    const baseZ = this.effects.depth + 0.15

    for (const line of this.currentFlyLines) {
      const fromXY = this.resolvePointXY(line.from)
      const toXY = this.resolvePointXY(line.to)
      if (!fromXY || !toXY) continue

      const start = new THREE.Vector3(fromXY[0], fromXY[1], baseZ)
      const end = new THREE.Vector3(toXY[0], toXY[1], baseZ)
      const dist = start.distanceTo(end)
      const arcH = line.arcHeight ?? Math.min(20, Math.max(5, dist * 0.32))
      const mid = new THREE.Vector3(
        (start.x + end.x) / 2,
        (start.y + end.y) / 2,
        baseZ + arcH
      )

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end)
      const tubeGeo = new THREE.TubeGeometry(curve, 44, 0.18, 6, false)
      const color = new THREE.Color(line.color || this.theme.flyLineColor)

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: line.speed ?? 0.45 },
          uColor: { value: color }
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uSpeed;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float head = fract(uTime * uSpeed);
            float d = fract(head - vUv.x);
            // 拖尾衰减 + 底层微弱轨迹
            float tail = smoothstep(0.35, 0.0, d);
            float alpha = 0.16 + tail * 0.84;
            vec3 col = uColor * (0.75 + tail * 1.15);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })

      this.flyLineMaterials.push(mat)
      this.flyLineGroup.add(new THREE.Mesh(tubeGeo, mat))
    }
  }

  /** 原地更新主题配色（不重建几何体，毫秒级换肤） */
  public setTheme(
    theme: ThemePresetName | Partial<Map3DTheme>,
    overrides?: Partial<Map3DTheme>
  ): void {
    this.theme = resolveTheme(theme, overrides)
    this.applySceneBackground()

    this.rebuildTopTexture()
    this.defaultTopMat.map = this.topTechTexture
    this.defaultTopMat.color.set(
      this.effects.topTexture === 'none' ? this.theme.topColor : '#e2f4ff'
    )
    this.defaultTopMat.emissive.set(this.theme.topEmissive)
    this.defaultTopMat.needsUpdate = true

    this.hoverTopMat.map = this.topTechTexture
    this.hoverTopMat.color.set(this.theme.hoverColor)
    this.hoverTopMat.emissive.set(this.theme.hoverEmissive)
    this.hoverTopMat.needsUpdate = true

    this.sideShaderMat.uniforms.uColorBottom.value.set(this.theme.sideBottom)
    this.sideShaderMat.uniforms.uColorTop.value.set(this.theme.sideTop)
    this.topBorderMat.color.set(this.theme.borderTop)
    this.bottomBorderMat.color.set(this.theme.borderBottom)

    this.rebuildBaseDecor()

    for (const rec of this.regions) {
      if (rec.labelObj?.element) {
        rec.labelObj.element.style.color = this.theme.labelColor
        rec.labelObj.element.style.background = this.theme.labelBg
      }
    }

    // 同步刷新热力色、点位色与飞线色
    this.setRegionData(this.currentRegionData)
    this.setMarkers(this.currentMarkers)
    this.setFlyLines(this.currentFlyLines)
  }

  /** 动态更新特效开关 */
  public setEffects(nextEffects?: Map3DEffects): void {
    const prevTopTex = this.effects.topTexture
    this.effects = this.normalizeEffects(nextEffects)

    if (this.bloomPass) {
      this.bloomPass.enabled = this.effects.bloom.enabled
      this.bloomPass.strength = this.effects.bloom.strength
      this.bloomPass.radius = this.effects.bloom.radius
      this.bloomPass.threshold = this.effects.bloom.threshold
    }

    this.controls.autoRotate = this.effects.autoRotate
    this.rebuildBaseDecor()

    if (prevTopTex !== this.effects.topTexture) {
      this.setTheme(this.theme)
    }

    for (const rec of this.regions) {
      if (rec.labelObj?.element) {
        rec.labelObj.element.style.display = this.effects.showLabel ? 'block' : 'none'
      }
    }
  }

  /** 平滑重置视角 */
  public resetView(smooth = true): void {
    if (!smooth) {
      this.camLerpActive = false
      this.camera.position.copy(DEFAULT_CAMERA_POS)
      this.controls.target.copy(DEFAULT_TARGET)
      this.controls.update()
      return
    }
    this.camTargetPos.copy(DEFAULT_CAMERA_POS)
    this.camTargetLookAt.copy(DEFAULT_TARGET)
    this.camLerpActive = true
  }

  /** 平滑聚焦到指定行政区划 */
  public focusRegion(adcodeOrName: string | number): boolean {
    const key = String(adcodeOrName)
    const rec = this.regions.find(
      (r) => (r.adcode !== undefined && String(r.adcode) === key) || r.name === key
    )
    if (!rec) return false

    // rootGroup 绕 X 轴旋转 -90°，因此本地 (x, y, z) 对应世界 (x, z, -y)
    const worldTarget = new THREE.Vector3(rec.center[0], this.effects.depth * 0.5, -rec.center[1])
    this.camTargetLookAt.copy(worldTarget)
    this.camTargetPos.set(worldTarget.x, 34, worldTarget.z + 36)
    this.camLerpActive = true
    return true
  }

  /** 将经纬度转换为当前 3D 场景中的世界坐标 */
  public project(lng: number, lat: number): { x: number; y: number; z: number } | null {
    if (!this.projection) return null
    const [lx, ly] = this.projection.project(lng, lat)
    return { x: lx, y: this.effects.depth, z: -ly }
  }

  private onControlsStart = (): void => {
    this.camLerpActive = false
  }

  private updatePointer(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
  }

  private setHoverRecord(next: RegionRecord | null, clientPos?: { x: number; y: number }): void {
    if (this.hoveredRecord === next) {
      if (next && clientPos) {
        this.callbacks.onRegionHover?.({
          adcode: next.adcode,
          name: next.name,
          level: next.level,
          childrenNum: next.childrenNum,
          data: next.bizData,
          x: clientPos.x,
          y: clientPos.y
        })
      }
      return
    }

    if (this.hoveredRecord) {
      this.hoveredRecord.targetZ = 0
      const prevMat = this.hoveredRecord.baseMaterial
      this.hoveredRecord.meshes.forEach((m) => {
        m.material = [prevMat, this.sideShaderMat]
      })
    }

    this.hoveredRecord = next

    if (this.hoveredRecord) {
      this.hoveredRecord.targetZ = this.effects.hoverElevation
      this.hoveredRecord.meshes.forEach((m) => {
        m.material = [this.hoverTopMat, this.sideShaderMat]
      })
      this.renderer.domElement.style.cursor = 'pointer'
      if (clientPos) {
        this.callbacks.onRegionHover?.({
          adcode: this.hoveredRecord.adcode,
          name: this.hoveredRecord.name,
          level: this.hoveredRecord.level,
          childrenNum: this.hoveredRecord.childrenNum,
          data: this.hoveredRecord.bizData,
          x: clientPos.x,
          y: clientPos.y
        })
      }
    } else {
      this.renderer.domElement.style.cursor = 'grab'
      this.callbacks.onRegionHover?.(null)
    }
  }

  private onPointerMove = (e: PointerEvent): void => {
    this.updatePointer(e)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const hits = this.raycaster.intersectObjects(this.interactMeshes, false)
    if (hits.length > 0) {
      const rec = hits[0].object.userData.record as RegionRecord
      this.setHoverRecord(rec, { x: e.clientX, y: e.clientY })
    } else {
      this.setHoverRecord(null)
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY }
  }

  private onPointerUp = (e: PointerEvent): void => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y)
    if (dist > 5) return

    this.updatePointer(e)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const hits = this.raycaster.intersectObjects(this.interactMeshes, false)
    if (hits.length > 0) {
      const rec = hits[0].object.userData.record as RegionRecord
      this.callbacks.onRegionClick?.({
        adcode: rec.adcode,
        name: rec.name,
        level: rec.level,
        childrenNum: rec.childrenNum,
        data: rec.bizData
      })
    }
  }

  private onWebGLContextLost = (e: Event): void => {
    e.preventDefault()
    this.isContextLost = true
    cancelAnimationFrame(this.animId)
    this.callbacks.onContextLost?.()
  }

  private onWebGLContextRestored = (): void => {
    this.isContextLost = false
    this.callbacks.onContextRestored?.()
    this.animate()
  }

  /** 轻量级 2D 屏幕坐标碰撞剔除，防止密集区县地名标签重叠 */
  private updateLabelCollision(): void {
    if (!this.effects.showLabel || !this.effects.labelCollision) return
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    if (!width || !height) return

    const occupied: Array<{ l: number; r: number; t: number; b: number }> = []
    const projVec = new THREE.Vector3()

    for (const rec of this.regions) {
      const obj = rec.labelObj
      if (!obj || !obj.element) continue

      obj.getWorldPosition(projVec)
      projVec.project(this.camera)

      if (projVec.z > 1) {
        obj.element.style.visibility = 'hidden'
        continue
      }

      const sx = (projVec.x * 0.5 + 0.5) * width
      const sy = (-projVec.y * 0.5 + 0.5) * height
      const w = Math.max(36, rec.name.length * 11 + 10)
      const h = 18
      const box = { l: sx - w / 2, r: sx + w / 2, t: sy - h / 2, b: sy + h / 2 }

      const overlaps = occupied.some(
        (o) => !(box.r < o.l || box.l > o.r || box.b < o.t || box.t > o.b)
      )
      if (overlaps && rec !== this.hoveredRecord) {
        obj.element.style.visibility = 'hidden'
      } else {
        obj.element.style.visibility = 'visible'
        occupied.push(box)
      }
    }
  }

  public handleResize(): void {
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    if (!width || !height) return
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
    this.composer?.setSize(width, height)
    this.bloomPass?.setSize(width, height)
    this.labelRenderer.setSize(width, height)
  }

  private animate = (): void => {
    if (this.isContextLost) return
    this.animId = requestAnimationFrame(this.animate)

    const elapsed = this.clock.getElapsedTime()

    if (this.baseRingOuter) this.baseRingOuter.rotation.z += 0.0018
    if (this.baseRingInner) this.baseRingInner.rotation.z -= 0.0032

    // 地图入场平滑缓动
    this.rootGroup.scale.x += (1 - this.rootGroup.scale.x) * 0.1
    this.rootGroup.scale.y += (1 - this.rootGroup.scale.y) * 0.1
    this.rootGroup.scale.z += (1 - this.rootGroup.scale.z) * 0.1

    // 板块 Hover 抬升缓动
    for (const rec of this.regions) {
      if (Math.abs(rec.group.position.z - rec.targetZ) > 0.005) {
        rec.group.position.z += (rec.targetZ - rec.group.position.z) * 0.18
      }
    }

    // 涟漪光圈扩散动画
    for (const item of this.rippleAnims) {
      const t = (elapsed * 0.6 + item.phase) % 1
      const s = 0.4 + t * 1.9
      item.mesh.scale.set(s, s, 1)
      ;(item.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9
    }

    // 城市飞线流光动画
    for (const mat of this.flyLineMaterials) {
      mat.uniforms.uTime.value = elapsed
    }

    // 相机平滑过渡
    if (this.camLerpActive) {
      this.camera.position.lerp(this.camTargetPos, 0.1)
      this.controls.target.lerp(this.camTargetLookAt, 0.1)
      if (
        this.camera.position.distanceTo(this.camTargetPos) < 0.08 &&
        this.controls.target.distanceTo(this.camTargetLookAt) < 0.08
      ) {
        this.camera.position.copy(this.camTargetPos)
        this.controls.target.copy(this.camTargetLookAt)
        this.camLerpActive = false
      }
    }

    this.controls.update()
    this.composer ? this.composer.render() : this.renderer.render(this.scene, this.camera)
    this.labelRenderer.render(this.scene, this.camera)

    // 每 4 帧做一次标签碰撞检测，兼顾流畅度与性能
    this.frameCount++
    if (this.frameCount % 4 === 0) {
      this.updateLabelCollision()
    }
  }

  /** 彻底销毁引擎与所有 GPU 显存资源 */
  public dispose(): void {
    cancelAnimationFrame(this.animId)
    this.resizeObserver?.disconnect()
    this.controls.removeEventListener('start', this.onControlsStart)

    const dom = this.renderer.domElement
    dom.removeEventListener('pointermove', this.onPointerMove)
    dom.removeEventListener('pointerdown', this.onPointerDown)
    dom.removeEventListener('pointerup', this.onPointerUp)
    dom.removeEventListener('webglcontextlost', this.onWebGLContextLost)
    dom.removeEventListener('webglcontextrestored', this.onWebGLContextRestored)

    this.clearMap()
    this.clearMarkers()
    this.clearFlyLines()
    this.disposeBaseDecor()

    this.topTechTexture?.dispose()
    this.defaultTopMat.dispose()
    this.hoverTopMat.dispose()
    this.sideShaderMat.dispose()
    this.topBorderMat.dispose()
    this.bottomBorderMat.dispose()
    this.composer?.dispose()
    this.controls.dispose()
    this.renderer.dispose()

    if (dom.parentNode) dom.parentNode.removeChild(dom)
    if (this.labelRenderer.domElement.parentNode) {
      this.labelRenderer.domElement.parentNode.removeChild(this.labelRenderer.domElement)
    }
  }
}
