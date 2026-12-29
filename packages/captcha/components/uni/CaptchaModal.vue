<template>
  <view v-if="visible" class="dh-uni-mask" :style="{ zIndex: zIndex }" @tap.self="maskClosable && close()">
    <view class="dh-uni-dialog" :style="{ width: width + 32 + 'px' }">
      <view class="dh-uni-header">
        <text class="dh-uni-title">{{ title }}</text>
        <view class="dh-uni-header-right">
          <text v-if="remainSec > 0" class="dh-uni-ttl">{{ remainSec }}s</text>
          <text class="dh-uni-icon-btn" @tap="refresh">↻</text>
          <text class="dh-uni-icon-btn" @tap="close">×</text>
        </view>
      </view>
      <view class="dh-uni-body">
        <view class="dh-uni-stage" :style="{ width: width + 'px', height: height + 'px' }" @tap="onStageTap">
          <image :src="bgDataUrl" :style="{ width: width + 'px', height: height + 'px' }" class="dh-uni-bg" mode="scaleToFill" />
          <image v-if="mode === 'slider' && pieceDataUrl" :src="pieceDataUrl" :style="{ width: pieceSize + 'px', height: height + 'px', transform: 'translateX(' + offsetX + 'px)' }" class="dh-uni-piece" mode="scaleToFill" />
          <template v-if="mode === 'click'">
            <view v-for="(pt, idx) in clickedPoints" :key="idx" class="dh-uni-dot" :style="{ left: pt.x + 'px', top: pt.y + 'px', backgroundColor: clickDotBg }">
              <text class="dh-uni-dot-text">{{ idx + 1 }}</text>
            </view>
          </template>
          <view v-if="status !== 'idle'" :class="['dh-uni-banner', 'is-' + status]"><text>{{ statusMsg }}</text></view>
        </view>
        <view v-if="mode === 'slider'" :class="['dh-uni-track', 'is-' + status]">
          <view class="dh-uni-track-fill" :style="status === 'idle' ? { width: offsetX + 22 + 'px', backgroundColor: sliderTrackActiveBg } : { width: offsetX + 22 + 'px' }" />
          <text class="dh-uni-track-text">{{ status === 'idle' ? '向右拖动滑块完成拼图' : statusMsg }}</text>
          <view class="dh-uni-thumb" :style="status === 'idle' ? { transform: 'translateX(' + offsetX + 'px)', backgroundColor: sliderThumbBg, color: sliderThumbColor } : { transform: 'translateX(' + offsetX + 'px)' }" @touchstart.stop="onTouchStart" @touchmove.stop.prevent="onTouchMove" @touchend.stop="onTouchEnd">
            <text>{{ status === 'success' ? '✓' : status === 'error' ? '✕' : '→' }}</text>
          </view>
        </view>
        <view v-else :class="['dh-uni-prompt', 'is-' + status]">
          <template v-if="status === 'idle'">
            <text class="dh-uni-prompt-label">请依次点击：</text>
            <view v-for="(item, idx) in promptItems" :key="item.id" class="dh-uni-prompt-chip">
              <image :src="item.iconDataUrl" class="dh-uni-prompt-icon" mode="aspectFit" />
              <text class="dh-uni-prompt-name">{{ item.label }}</text>
              <text v-if="idx < promptItems.length - 1" class="dh-uni-sep">›</text>
            </view>
          </template>
          <text v-else>{{ statusMsg }}</text>
        </view>
        <view class="dh-uni-hint">
          <text class="dh-uni-hint-text">点击右上角 × 或空白区域均可关闭</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { createSliderSession, createClickSession } from '../../dist/index.js'

const sessionMap = new WeakMap()

export default {
  name: 'DhUniCaptchaModal',
  props: {
    visible: { type: Boolean, default: false },
    mode: { type: String, default: 'slider' },
    shape: { type: String, default: 'random' },
    width: { type: Number, default: 280 },
    height: { type: Number, default: 150 },
    expireSeconds: { type: Number, default: 30 },
    tolerance: { type: Number, default: 8 },
    targetCount: { type: Number, default: 3 },
    title: { type: String, default: '安全验证' },
    zIndex: { type: Number, default: 9999 },
    maskClosable: { type: Boolean, default: true },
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
      maxOffset: 224,
      offsetX: 0,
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
      handler(val) { if (val) this.refresh(); else this.clearTimer() }
    },
    mode() { if (this.visible) this.refresh() }
  },
  beforeDestroy() { this.clearTimer() },
  beforeUnmount() { this.clearTimer() },
  methods: {
    clearTimer() { if (this._timer) { clearInterval(this._timer); this._timer = null } },
    refresh() {
      this.clearTimer()
      this.offsetX = 0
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
    close() { this.clearTimer(); this.$emit('update:visible', false); this.$emit('close') },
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
    onTouchStart(e) {
      if (this.status === 'success') return
      const touch = e.touches && e.touches[0]
      if (!touch) return
      this._dragging = true
      this._startX = touch.clientX - this.offsetX
      this._track = [{ x: touch.clientX, y: touch.clientY, t: Date.now() }]
    },
    onTouchMove(e) {
      if (!this._dragging) return
      const touch = e.touches && e.touches[0]
      if (!touch) return
      this.offsetX = Math.max(0, Math.min(this.maxOffset, touch.clientX - this._startX))
      this._track.push({ x: touch.clientX, y: touch.clientY, t: Date.now() })
    },
    onTouchEnd() {
      if (!this._dragging) return
      this._dragging = false
      const session = sessionMap.get(this)
      if (!session || session.mode !== 'slider') return
      this.handleResult(session.verify(this.offsetX, this._track))
    },
    onStageTap(e) {
      if (this.mode !== 'click' || this.status !== 'idle') return
      const session = sessionMap.get(this)
      if (!session || session.mode !== 'click') return
      const tapX = e.detail && typeof e.detail.x === 'number' ? e.detail.x : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : 0)
      const tapY = e.detail && typeof e.detail.y === 'number' ? e.detail.y : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : 0)
      uni.createSelectorQuery().in(this).select('.dh-uni-stage').boundingClientRect((rect) => {
        if (!rect) return
        const x = ((tapX - rect.left) * this.width) / rect.width
        const y = ((tapY - rect.top) * this.height) / rect.height
        this.clickedPoints = this.clickedPoints.concat([{ x, y }])
        if (this.clickedPoints.length >= session.targetCount) {
          this.handleResult(session.verify(this.clickedPoints))
        }
      }).exec()
    }
  }
}
</script>

<style scoped>
.dh-uni-mask { position: fixed; top: 0; right: 0; bottom: 0; left: 0; background-color: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; }
.dh-uni-dialog { background-color: #ffffff; border-radius: 12px; overflow: hidden; }
.dh-uni-header { display: flex; flex-direction: row; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #f1f5f9; }
.dh-uni-title { font-size: 15px; font-weight: 600; color: #0f172a; }
.dh-uni-header-right { display: flex; flex-direction: row; align-items: center; }
.dh-uni-ttl { font-size: 12px; color: #64748b; margin-right: 8px; }
.dh-uni-icon-btn { font-size: 18px; color: #64748b; padding: 0 6px; }
.dh-uni-body { padding: 16px 16px 12px; }
.dh-uni-stage { position: relative; border-radius: 8px; overflow: hidden; background-color: #e2e8f0; }
.dh-uni-bg { display: block; }
.dh-uni-piece { position: absolute; top: 0; left: 0; }
.dh-uni-dot { position: absolute; width: 22px; height: 22px; margin-left: -11px; margin-top: -11px; border-radius: 11px; background-color: #2563eb; border: 2px solid #ffffff; display: flex; align-items: center; justify-content: center; }
.dh-uni-dot-text { color: #ffffff; font-size: 11px; font-weight: 700; }
.dh-uni-banner { position: absolute; left: 0; right: 0; bottom: 0; padding: 5px 10px; font-size: 12px; color: #ffffff; text-align: center; }
.dh-uni-banner.is-success { background-color: rgba(22, 163, 74, 0.9); }
.dh-uni-banner.is-error { background-color: rgba(220, 38, 38, 0.9); }
.dh-uni-track { position: relative; margin-top: 14px; height: 40px; background-color: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.dh-uni-track-fill { position: absolute; left: 0; top: 0; bottom: 0; background-color: rgba(37, 99, 235, 0.16); }
.dh-uni-track.is-success .dh-uni-track-fill { background-color: rgba(22, 163, 74, 0.22); }
.dh-uni-track.is-error .dh-uni-track-fill { background-color: rgba(220, 38, 38, 0.2); }
.dh-uni-track-text { font-size: 13px; color: #475569; }
.dh-uni-thumb { position: absolute; left: 0; top: 0; width: 44px; height: 38px; background-color: #ffffff; border-right: 1px solid #cbd5e1; border-radius: 7px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; color: #2563eb; }
.dh-uni-track.is-success .dh-uni-thumb { background-color: #16a34a; color: #ffffff; }
.dh-uni-track.is-error .dh-uni-thumb { background-color: #dc2626; color: #ffffff; }
.dh-uni-prompt { margin-top: 14px; min-height: 38px; padding: 6px 10px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; display: flex; flex-direction: row; align-items: center; justify-content: center; flex-wrap: wrap; }
.dh-uni-prompt-label { font-size: 12px; color: #334155; }
.dh-uni-prompt-chip { display: flex; flex-direction: row; align-items: center; margin-left: 4px; }
.dh-uni-prompt-icon { width: 15px; height: 15px; margin-right: 3px; }
.dh-uni-prompt-name { font-size: 12px; font-weight: 600; color: #0f172a; }
.dh-uni-sep { font-size: 12px; color: #94a3b8; margin-left: 4px; }
.dh-uni-hint { margin-top: 10px; text-align: center; }
.dh-uni-hint-text { font-size: 11px; color: #94a3b8; }
</style>
