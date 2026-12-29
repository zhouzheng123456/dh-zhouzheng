<template>
  <div v-if="visible" class="dh-cm-mask" :style="{ zIndex: zIndex }" @click.self="maskClosable && close()">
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
        <div ref="stage" class="dh-cm-stage" :style="{ width: width + 'px', height: height + 'px' }" @click="onStageClick">
          <img :src="bgDataUrl" :width="width" :height="height" alt="验证背景" class="dh-cm-bg" draggable="false" />
          <img v-if="mode === 'slider' && pieceDataUrl" :src="pieceDataUrl" :width="pieceSize" :height="height" alt="拼图块" class="dh-cm-piece" draggable="false" :style="{ transform: 'translateX(' + offsetX + 'px)' }" />
          <template v-if="mode === 'click'">
            <span v-for="(pt, idx) in clickedPoints" :key="idx" class="dh-cm-dot" :style="{ left: pt.x + 'px', top: pt.y + 'px', background: clickDotBg }">{{ idx + 1 }}</span>
          </template>
          <div v-if="status !== 'idle'" :class="['dh-cm-banner', 'is-' + status]">{{ statusMsg }}</div>
        </div>
        <div v-if="mode === 'slider'" :class="['dh-cm-track', 'is-' + status]">
          <div class="dh-cm-track-fill" :style="status === 'idle' ? { width: offsetX + 22 + 'px', background: sliderTrackActiveBg } : { width: offsetX + 22 + 'px' }" />
          <span class="dh-cm-track-text">{{ status === 'idle' ? '向右拖动滑块完成拼图' : statusMsg }}</span>
          <div class="dh-cm-thumb" :style="status === 'idle' ? { transform: 'translateX(' + offsetX + 'px)', background: sliderThumbBg, color: sliderThumbColor } : { transform: 'translateX(' + offsetX + 'px)' }" @mousedown="onDragStart" @touchstart="onDragStart">
            {{ status === 'success' ? '✓' : status === 'error' ? '✕' : '→' }}
          </div>
        </div>
        <div v-else :class="['dh-cm-prompt', 'is-' + status]">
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

<script>
import { createSliderSession, createClickSession } from '../../dist/index.js'

const sessionMap = new WeakMap()

export default {
  name: 'DhCaptchaModal',
  model: { prop: 'visible', event: 'update:visible' },
  props: {
    visible: { type: Boolean, default: false },
    mode: { type: String, default: 'slider' },
    shape: { type: String, default: 'random' },
    width: { type: Number, default: 300 },
    height: { type: Number, default: 160 },
    expireSeconds: { type: Number, default: 30 },
    tolerance: { type: Number, default: 6 },
    targetCount: { type: Number, default: 3 },
    title: { type: String, default: '安全验证' },
    zIndex: { type: Number, default: 9999 },
    maskClosable: { type: Boolean, default: true },
    closeOnEsc: { type: Boolean, default: true },
    autoRefresh: { type: Boolean, default: true },
    sliderThumbBg: { type: String, default: '#ffffff' },
    sliderThumbColor: { type: String, default: '#2563eb' },
    sliderTrackActiveBg: { type: String, default: 'rgba(37, 99, 235, 0.16)' },
    clickDotBg: { type: String, default: '#2563eb' }
  },
  data() {
    return {
      bgDataUrl: '',
      pieceDataUrl: '',
      pieceSize: 56,
      maxOffset: 244,
      offsetX: 0,
      dragging: false,
      status: 'idle',
      statusMsg: '',
      remainSec: 0,
      promptItems: [],
      clickedPoints: []
    }
  },
  watch: {
    visible: {
      immediate: true,
      handler(val) {
        if (val) {
          this.refresh()
          window.addEventListener('keydown', this.onKeydown)
        } else {
          this.clearTimer()
          this.removeDragListeners()
          window.removeEventListener('keydown', this.onKeydown)
        }
      }
    },
    mode() { if (this.visible) this.refresh() }
  },
  beforeDestroy() {
    this.clearTimer()
    this.removeDragListeners()
    window.removeEventListener('keydown', this.onKeydown)
  },
  methods: {
    clearTimer() { if (this._timer) { clearInterval(this._timer); this._timer = null } },
    onKeydown(e) { if (this.closeOnEsc && this.visible && e.key === 'Escape') this.close() },
    refresh() {
      this.clearTimer()
      this.offsetX = 0
      this.dragging = false
      this.status = 'idle'
      this.statusMsg = ''
      this.clickedPoints = []
      this._track = []
      const session = this.mode === 'click'
        ? createClickSession({ width: this.width, height: this.height, targetCount: this.targetCount, expireSeconds: this.expireSeconds })
        : createSliderSession({ width: this.width, height: this.height, shape: this.shape, tolerance: this.tolerance, expireSeconds: this.expireSeconds })
      sessionMap.set(this, session)
      this.bgDataUrl = session.bgDataUrl
      if (session.mode === 'slider') {
        this.pieceDataUrl = session.pieceDataUrl
        this.pieceSize = session.pieceSize
        this.maxOffset = session.maxOffset
        this.promptItems = []
      } else {
        this.pieceDataUrl = ''
        this.promptItems = session.promptItems
      }
      if (session.expiresAt > 0) {
        this.remainSec = Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000))
        this._timer = setInterval(() => {
          const left = Math.max(0, Math.ceil((session.expiresAt - Date.now()) / 1000))
          this.remainSec = left
          if (left <= 0) { this.clearTimer(); if (this.autoRefresh && this.visible) this.refresh() }
        }, 1000)
      } else { this.remainSec = 0 }
    },
    close() {
      this.clearTimer()
      this.removeDragListeners()
      window.removeEventListener('keydown', this.onKeydown)
      this.$emit('update:visible', false)
      this.$emit('close')
    },
    handleResult(res) {
      if (res.valid) {
        this.status = 'success'
        this.statusMsg = '验证通过'
        setTimeout(() => { this.$emit('success'); this.close() }, 350)
        return
      }
      this.status = 'error'
      if (res.reason === 'expired') this.statusMsg = '验证已过期，请重试'
      else if (res.reason === 'bot') this.statusMsg = '操作过快，请重新拖动'
      else this.statusMsg = this.mode === 'click' ? '点选顺序错误，请重试' : '拼图未对齐，请重试'
      this.$emit('fail', res)
      if (this.autoRefresh) setTimeout(() => { if (this.visible) this.refresh() }, 600)
    },
    getClientXY(e) {
      if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY }
      return { x: e.clientX, y: e.clientY }
    },
    onDragStart(e) {
      if (this.status === 'success') return
      const pt = this.getClientXY(e)
      this.dragging = true
      this._startX = pt.x - this.offsetX
      this._track = [{ x: pt.x, y: pt.y, t: Date.now() }]
      window.addEventListener('mousemove', this.onDragMove)
      window.addEventListener('mouseup', this.onDragEnd)
      window.addEventListener('touchmove', this.onDragMove, { passive: false })
      window.addEventListener('touchend', this.onDragEnd)
    },
    onDragMove(e) {
      if (!this.dragging) return
      if (e.cancelable) e.preventDefault()
      const pt = this.getClientXY(e)
      this.offsetX = Math.max(0, Math.min(this.maxOffset, pt.x - this._startX))
      this._track.push({ x: pt.x, y: pt.y, t: Date.now() })
    },
    onDragEnd() {
      if (!this.dragging) return
      this.dragging = false
      this.removeDragListeners()
      const session = sessionMap.get(this)
      if (!session || session.mode !== 'slider') return
      this.handleResult(session.verify(this.offsetX, this._track))
    },
    removeDragListeners() {
      window.removeEventListener('mousemove', this.onDragMove)
      window.removeEventListener('mouseup', this.onDragEnd)
      window.removeEventListener('touchmove', this.onDragMove)
      window.removeEventListener('touchend', this.onDragEnd)
    },
    onStageClick(e) {
      if (this.mode !== 'click' || this.status !== 'idle' || !this.$refs.stage) return
      const session = sessionMap.get(this)
      if (!session || session.mode !== 'click') return
      const rect = this.$refs.stage.getBoundingClientRect()
      const x = ((e.clientX - rect.left) * this.width) / rect.width
      const y = ((e.clientY - rect.top) * this.height) / rect.height
      this.clickedPoints = this.clickedPoints.concat([{ x, y }])
      if (this.clickedPoints.length >= session.targetCount) {
        this.handleResult(session.verify(this.clickedPoints))
      }
    }
  }
}
</script>

<style scoped>
.dh-cm-mask { position: fixed; top: 0; right: 0; bottom: 0; left: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; user-select: none; }
.dh-cm-dialog { max-width: 100%; background: #ffffff; border-radius: 12px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25); overflow: hidden; }
.dh-cm-header { display: flex; align-items: center; justify-content: space-between; padding: 12px 18px; border-bottom: 1px solid #f1f5f9; }
.dh-cm-title { font-size: 15px; font-weight: 600; color: #0f172a; }
.dh-cm-header-right { display: flex; align-items: center; gap: 8px; }
.dh-cm-ttl { font-size: 12px; color: #64748b; }
.dh-cm-icon-btn { border: none; background: transparent; font-size: 18px; line-height: 1; color: #64748b; cursor: pointer; }
.dh-cm-body { padding: 18px 18px 14px; }
.dh-cm-stage { position: relative; border-radius: 8px; overflow: hidden; background: #e2e8f0; cursor: pointer; }
.dh-cm-bg { display: block; width: 100%; height: 100%; }
.dh-cm-piece { position: absolute; top: 0; left: 0; pointer-events: none; }
.dh-cm-dot { position: absolute; width: 22px; height: 22px; margin-left: -11px; margin-top: -11px; border-radius: 50%; background: #2563eb; color: #ffffff; border: 2px solid #ffffff; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.dh-cm-banner { position: absolute; left: 0; right: 0; bottom: 0; padding: 6px 12px; font-size: 12px; color: #ffffff; text-align: center; }
.dh-cm-banner.is-success { background: rgba(22, 163, 74, 0.9); }
.dh-cm-banner.is-error { background: rgba(220, 38, 38, 0.9); }
.dh-cm-track { position: relative; margin-top: 14px; height: 42px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.dh-cm-track-fill { position: absolute; left: 0; top: 0; bottom: 0; background: rgba(37, 99, 235, 0.16); }
.dh-cm-track.is-success .dh-cm-track-fill { background: rgba(22, 163, 74, 0.22); }
.dh-cm-track.is-error .dh-cm-track-fill { background: rgba(220, 38, 38, 0.2); }
.dh-cm-track-text { position: relative; z-index: 1; font-size: 13px; color: #475569; }
.dh-cm-thumb { position: absolute; left: 0; top: 0; width: 44px; height: 40px; background: #ffffff; border-right: 1px solid #cbd5e1; border-radius: 7px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; color: #2563eb; cursor: grab; z-index: 2; }
.dh-cm-track.is-success .dh-cm-thumb { background: #16a34a; color: #ffffff; }
.dh-cm-track.is-error .dh-cm-thumb { background: #dc2626; color: #ffffff; }
.dh-cm-prompt { margin-top: 14px; min-height: 40px; padding: 6px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px; font-size: 13px; color: #334155; }
.dh-cm-prompt-chip { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; }
.dh-cm-hint { margin-top: 10px; font-size: 11px; color: #94a3b8; text-align: center; }
</style>
