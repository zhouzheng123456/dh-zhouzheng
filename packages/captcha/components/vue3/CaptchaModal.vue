<script setup lang="ts">
import { ref, watch, onBeforeUnmount, getCurrentInstance } from 'vue'
import {
  createSliderSession,
  createClickSession,
  type CaptchaMode,
  type SliderShape,
  type SliderSession,
  type ClickSession,
  type ClickPoint,
  type ClickPromptItem,
  type DragTrackPoint,
  type VerifyResult
} from '../../dist/index.js'

const sessionMap = new WeakMap<object, SliderSession | ClickSession>()

export interface CaptchaModalProps {
  modelValue: boolean
  mode?: CaptchaMode
  shape?: SliderShape | 'random'
  width?: number
  height?: number
  expireSeconds?: number
  tolerance?: number
  targetCount?: number
  title?: string
  zIndex?: number
  maskClosable?: boolean
  closeOnEsc?: boolean
  autoRefresh?: boolean
  /** 滑块滑动按钮背景色（默认 '#ffffff'） */
  sliderThumbBg?: string
  /** 滑块滑动按钮文字/箭头颜色（默认 '#2563eb'） */
  sliderThumbColor?: string
  /** 已经滑过的轨道背景色（默认 'rgba(37, 99, 235, 0.16)'） */
  sliderTrackActiveBg?: string
  /** 点选序号 ①②③ 圆点背景色（默认 '#2563eb'） */
  clickDotBg?: string
}

const props = withDefaults(defineProps<CaptchaModalProps>(), {
  mode: 'slider',
  shape: 'random',
  width: 300,
  height: 160,
  expireSeconds: 30,
  tolerance: 6,
  targetCount: 3,
  title: '安全验证',
  zIndex: 9999,
  maskClosable: true,
  closeOnEsc: true,
  autoRefresh: true,
  sliderThumbBg: '#ffffff',
  sliderThumbColor: '#2563eb',
  sliderTrackActiveBg: 'rgba(37, 99, 235, 0.16)',
  clickDotBg: '#2563eb'
})

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void
  (e: 'success'): void
  (e: 'fail', result: VerifyResult): void
  (e: 'close'): void
}>()

const instanceKey = getCurrentInstance()?.proxy || {}
const bgDataUrl = ref('')
const pieceDataUrl = ref('')
const pieceSize = ref(56)
const maxOffset = ref(244)
const offsetX = ref(0)
const dragging = ref(false)
const status = ref<'idle' | 'success' | 'error'>('idle')
const statusMsg = ref('')
const remainSec = ref(0)
const promptItems = ref<ClickPromptItem[]>([])
const clickedPoints = ref<ClickPoint[]>([])
const stageRef = ref<HTMLElement | null>(null)

let startX = 0
let track: DragTrackPoint[] = []
let timer: ReturnType<typeof setInterval> | null = null

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function onKeydown(e: KeyboardEvent) {
  if (props.closeOnEsc && props.modelValue && e.key === 'Escape') {
    close()
  }
}

function refresh() {
  clearTimer()
  offsetX.value = 0
  dragging.value = false
  status.value = 'idle'
  statusMsg.value = ''
  clickedPoints.value = []
  track = []

  const session =
    props.mode === 'click'
      ? createClickSession({ width: props.width, height: props.height, targetCount: props.targetCount, expireSeconds: props.expireSeconds })
      : createSliderSession({ width: props.width, height: props.height, shape: props.shape, tolerance: props.tolerance, expireSeconds: props.expireSeconds })

  sessionMap.set(instanceKey, session)
  bgDataUrl.value = session.bgDataUrl

  if (session.mode === 'slider') {
    pieceDataUrl.value = session.pieceDataUrl
    pieceSize.value = session.pieceSize
    maxOffset.value = session.maxOffset
    promptItems.value = []
  } else {
    pieceDataUrl.value = ''
    promptItems.value = session.promptItems
  }

  if (session.expiresAt > 0) {
    remainSec.value = Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000))
    timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000))
      remainSec.value = left
      if (left <= 0) {
        clearTimer()
        if (props.autoRefresh && props.modelValue) refresh()
      }
    }, 1000)
  } else {
    remainSec.value = 0
  }
}

function close() {
  clearTimer()
  removeDragListeners()
  emit('update:modelValue', false)
  emit('close')
}

function handleResult(res: VerifyResult) {
  if (res.valid) {
    status.value = 'success'
    statusMsg.value = '验证通过'
    setTimeout(() => {
      emit('success')
      close()
    }, 350)
    return
  }
  status.value = 'error'
  if (res.reason === 'expired') statusMsg.value = '验证已过期，请重试'
  else if (res.reason === 'bot') statusMsg.value = '操作过快，请重新拖动'
  else statusMsg.value = props.mode === 'click' ? '点选顺序错误，请重试' : '拼图未对齐，请重试'

  emit('fail', res)
  if (props.autoRefresh) {
    setTimeout(() => {
      if (props.modelValue) refresh()
    }, 600)
  }
}

function getClientXY(e: MouseEvent | TouchEvent) {
  if ('touches' in e && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY }
  const me = e as MouseEvent
  return { x: me.clientX, y: me.clientY }
}

function onDragStart(e: MouseEvent | TouchEvent) {
  if (status.value === 'success') return
  const pt = getClientXY(e)
  dragging.value = true
  startX = pt.x - offsetX.value
  track = [{ x: pt.x, y: pt.y, t: Date.now() }]
  window.addEventListener('mousemove', onDragMove)
  window.addEventListener('mouseup', onDragEnd)
  window.addEventListener('touchmove', onDragMove, { passive: false })
  window.addEventListener('touchend', onDragEnd)
}

function onDragMove(e: MouseEvent | TouchEvent) {
  if (!dragging.value) return
  if (e.cancelable) e.preventDefault()
  const pt = getClientXY(e)
  offsetX.value = Math.max(0, Math.min(maxOffset.value, pt.x - startX))
  track.push({ x: pt.x, y: pt.y, t: Date.now() })
}

function onDragEnd() {
  if (!dragging.value) return
  dragging.value = false
  removeDragListeners()
  const session = sessionMap.get(instanceKey)
  if (!session || session.mode !== 'slider') return
  handleResult(session.verify(offsetX.value, track))
}

function removeDragListeners() {
  window.removeEventListener('mousemove', onDragMove)
  window.removeEventListener('mouseup', onDragEnd)
  window.removeEventListener('touchmove', onDragMove)
  window.removeEventListener('touchend', onDragEnd)
}

function onStageClick(e: MouseEvent) {
  if (props.mode !== 'click' || status.value !== 'idle' || !stageRef.value) return
  const session = sessionMap.get(instanceKey)
  if (!session || session.mode !== 'click') return
  const rect = stageRef.value.getBoundingClientRect()
  const x = ((e.clientX - rect.left) * props.width) / rect.width
  const y = ((e.clientY - rect.top) * props.height) / rect.height
  clickedPoints.value = [...clickedPoints.value, { x, y }]
  if (clickedPoints.value.length >= session.targetCount) {
    handleResult(session.verify(clickedPoints.value))
  }
}

watch(() => [props.modelValue, props.mode], ([visible]) => {
  if (visible) {
    refresh()
    window.addEventListener('keydown', onKeydown)
  } else {
    clearTimer()
    removeDragListeners()
    window.removeEventListener('keydown', onKeydown)
  }
}, { immediate: true })

onBeforeUnmount(() => {
  clearTimer()
  removeDragListeners()
  window.removeEventListener('keydown', onKeydown)
})

defineExpose({ refresh, close })
</script>

<template>
  <div v-if="modelValue" class="dh-cm-mask" :style="{ zIndex }" @click.self="maskClosable && close()">
    <div class="dh-cm-dialog" :style="{ width: width + 36 + 'px' }">
      <div class="dh-cm-header">
        <span class="dh-cm-title">{{ title }}</span>
        <div class="dh-cm-header-right">
          <span v-if="remainSec > 0" class="dh-cm-ttl">{{ remainSec }}s</span>
          <button type="button" class="dh-cm-icon-btn" title="刷新" @click="refresh">↻</button>
          <button type="button" class="dh-cm-icon-btn" title="关闭" @click="close">×</button>
        </div>
      </div>
      <div class="dh-cm-body">
        <div ref="stageRef" class="dh-cm-stage" :style="{ width: width + 'px', height: height + 'px' }" @click="onStageClick">
          <img :src="bgDataUrl" :width="width" :height="height" alt="验证背景" class="dh-cm-bg" draggable="false" />
          <img v-if="mode === 'slider' && pieceDataUrl" :src="pieceDataUrl" :width="pieceSize" :height="height" alt="拼图块" class="dh-cm-piece" draggable="false" :style="{ transform: `translateX(${offsetX}px)` }" />
          <template v-if="mode === 'click'">
            <span v-for="(pt, idx) in clickedPoints" :key="idx" class="dh-cm-dot" :style="{ left: pt.x + 'px', top: pt.y + 'px', background: clickDotBg }">{{ idx + 1 }}</span>
          </template>
          <div v-if="status !== 'idle'" :class="['dh-cm-banner', `is-${status}`]">{{ statusMsg }}</div>
        </div>
        <div v-if="mode === 'slider'" class="dh-cm-track" :class="`is-${status}`">
          <div class="dh-cm-track-fill" :style="status === 'idle' ? { width: offsetX + 22 + 'px', background: sliderTrackActiveBg } : { width: offsetX + 22 + 'px' }" />
          <span class="dh-cm-track-text">{{ status === 'idle' ? '向右拖动滑块完成拼图' : statusMsg }}</span>
          <div class="dh-cm-thumb" :style="status === 'idle' ? { transform: `translateX(${offsetX}px)`, background: sliderThumbBg, color: sliderThumbColor } : { transform: `translateX(${offsetX}px)` }" @mousedown="onDragStart" @touchstart="onDragStart">
            {{ status === 'success' ? '✓' : status === 'error' ? '✕' : '→' }}
          </div>
        </div>
        <div v-else class="dh-cm-prompt" :class="`is-${status}`">
          <template v-if="status === 'idle'">
            <span>请依次点击：</span>
            <span v-for="(item, idx) in promptItems" :key="item.id" class="dh-cm-prompt-chip">
              <img :src="item.iconDataUrl" width="16" height="16" :alt="item.label" />
              <span>{{ item.label }}</span>
              <span v-if="idx < promptItems.length - 1" class="dh-cm-sep">›</span>
            </span>
          </template>
          <span v-else>{{ statusMsg }}</span>
        </div>
        <div class="dh-cm-hint">点击右上角 ×、按 Esc 键或点击空白区域均可关闭</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dh-cm-mask { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; user-select: none; }
.dh-cm-dialog { max-width: 100%; background: #ffffff; border-radius: 12px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25); overflow: hidden; }
.dh-cm-header { display: flex; align-items: center; justify-content: space-between; padding: 12px 18px; border-bottom: 1px solid #f1f5f9; }
.dh-cm-title { font-size: 15px; font-weight: 600; color: #0f172a; }
.dh-cm-header-right { display: flex; align-items: center; gap: 8px; }
.dh-cm-ttl { font-size: 12px; color: #64748b; font-variant-numeric: tabular-nums; }
.dh-cm-icon-btn { border: none; background: transparent; font-size: 18px; line-height: 1; color: #64748b; cursor: pointer; padding: 2px 4px; }
.dh-cm-body { padding: 18px 18px 14px; }
.dh-cm-stage { position: relative; border-radius: 8px; overflow: hidden; background: #e2e8f0; cursor: pointer; }
.dh-cm-bg { display: block; width: 100%; height: 100%; }
.dh-cm-piece { position: absolute; top: 0; left: 0; pointer-events: none; filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.45)); }
.dh-cm-dot { position: absolute; width: 22px; height: 22px; margin-left: -11px; margin-top: -11px; border-radius: 50%; background: #2563eb; color: #ffffff; border: 2px solid #ffffff; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35); pointer-events: none; }
.dh-cm-banner { position: absolute; left: 0; right: 0; bottom: 0; padding: 6px 12px; font-size: 12px; color: #ffffff; text-align: center; }
.dh-cm-banner.is-success { background: rgba(22, 163, 74, 0.9); }
.dh-cm-banner.is-error { background: rgba(220, 38, 38, 0.9); }
.dh-cm-track { position: relative; margin-top: 14px; height: 42px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.dh-cm-track-fill { position: absolute; left: 0; top: 0; bottom: 0; background: rgba(37, 99, 235, 0.16); }
.dh-cm-track.is-success .dh-cm-track-fill { background: rgba(22, 163, 74, 0.22); }
.dh-cm-track.is-error .dh-cm-track-fill { background: rgba(220, 38, 38, 0.2); }
.dh-cm-track-text { position: relative; z-index: 1; font-size: 13px; color: #475569; pointer-events: none; }
.dh-cm-thumb { position: absolute; left: 0; top: 0; width: 44px; height: 40px; background: #ffffff; border-right: 1px solid #cbd5e1; border-radius: 7px; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12); display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; color: #2563eb; cursor: grab; z-index: 2; }
.dh-cm-track.is-success .dh-cm-thumb { background: #16a34a; color: #ffffff; }
.dh-cm-track.is-error .dh-cm-thumb { background: #dc2626; color: #ffffff; }
.dh-cm-prompt { margin-top: 14px; min-height: 40px; padding: 6px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px; font-size: 13px; color: #334155; }
.dh-cm-prompt.is-success { background: #f0fdf4; border-color: #86efac; color: #15803d; }
.dh-cm-prompt.is-error { background: #fef2f2; border-color: #fca5a5; color: #b91c1c; }
.dh-cm-prompt-chip { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; color: #0f172a; }
.dh-cm-sep { color: #94a3b8; margin-left: 2px; }
.dh-cm-hint { margin-top: 10px; font-size: 11px; color: #94a3b8; text-align: center; }
</style>
