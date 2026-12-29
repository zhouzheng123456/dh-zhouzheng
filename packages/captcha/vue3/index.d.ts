import type { DefineComponent } from 'vue'
import type { CaptchaMode, SliderShape } from '../dist/index'

declare const DhCaptchaModal: DefineComponent<{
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
  sliderThumbBg?: string
  sliderThumbColor?: string
  sliderTrackActiveBg?: string
  clickDotBg?: string
}>
export default DhCaptchaModal
