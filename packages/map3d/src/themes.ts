import type { Map3DTheme, ThemePresetName } from './types'

export const MAP3D_THEMES: Record<ThemePresetName, Map3DTheme> = {
  'cyber-blue': {
    background: '#020817',
    fogColor: '#020817',
    topColor: '#0b254f',
    topEmissive: '#061936',
    hoverColor: '#38bdf8',
    hoverEmissive: '#0ea5e9',
    sideBottom: '#030d1f',
    sideTop: '#38bdf8',
    borderTop: '#bae6fd',
    borderBottom: '#1d4ed8',
    ringOuter: '#38bdf8',
    ringInner: '#0ea5e9',
    gridPrimary: '#0c4a6e',
    gridSecondary: '#082f49',
    heatColors: ['#0b254f', '#0c4a6e', '#0284c7', '#38bdf8'],
    barColor: '#38bdf8',
    rippleColor: '#7dd3fc',
    flyLineColor: '#38bdf8',
    labelColor: '#e0f2fe',
    labelBg: 'rgba(2, 8, 23, 0.5)'
  },
  emerald: {
    background: '#02120e',
    fogColor: '#02120e',
    topColor: '#063327',
    topEmissive: '#031f18',
    hoverColor: '#34d399',
    hoverEmissive: '#10b981',
    sideBottom: '#021712',
    sideTop: '#34d399',
    borderTop: '#a7f3d0',
    borderBottom: '#047857',
    ringOuter: '#34d399',
    ringInner: '#10b981',
    gridPrimary: '#065f46',
    gridSecondary: '#064e3b',
    heatColors: ['#063327', '#065f46', '#059669', '#34d399'],
    barColor: '#34d399',
    rippleColor: '#6ee7b7',
    flyLineColor: '#34d399',
    labelColor: '#ecfdf5',
    labelBg: 'rgba(2, 18, 14, 0.55)'
  },
  amber: {
    background: '#120b02',
    fogColor: '#120b02',
    topColor: '#3b2406',
    topEmissive: '#211303',
    hoverColor: '#fbbf24',
    hoverEmissive: '#f59e0b',
    sideBottom: '#1a0f02',
    sideTop: '#f59e0b',
    borderTop: '#fde68a',
    borderBottom: '#b45309',
    ringOuter: '#f59e0b',
    ringInner: '#d97706',
    gridPrimary: '#78350f',
    gridSecondary: '#451a03',
    heatColors: ['#3b2406', '#78350f', '#d97706', '#fbbf24'],
    barColor: '#fbbf24',
    rippleColor: '#fde68a',
    flyLineColor: '#f59e0b',
    labelColor: '#fffbeb',
    labelBg: 'rgba(18, 11, 2, 0.55)'
  },
  crimson: {
    background: '#14040a',
    fogColor: '#14040a',
    topColor: '#3f0a1d',
    topEmissive: '#240510',
    hoverColor: '#fb7185',
    hoverEmissive: '#f43f5e',
    sideBottom: '#1f050e',
    sideTop: '#f43f5e',
    borderTop: '#fecdd3',
    borderBottom: '#be123c',
    ringOuter: '#f43f5e',
    ringInner: '#e11d48',
    gridPrimary: '#881337',
    gridSecondary: '#4c0519',
    heatColors: ['#3f0a1d', '#881337', '#e11d48', '#fb7185'],
    barColor: '#fb7185',
    rippleColor: '#fda4af',
    flyLineColor: '#f43f5e',
    labelColor: '#fff1f2',
    labelBg: 'rgba(20, 4, 10, 0.55)'
  }
}

export function resolveTheme(
  theme: ThemePresetName | Partial<Map3DTheme> = 'cyber-blue',
  overrides?: Partial<Map3DTheme>
): Map3DTheme {
  const base =
    typeof theme === 'string'
      ? MAP3D_THEMES[theme] || MAP3D_THEMES['cyber-blue']
      : { ...MAP3D_THEMES['cyber-blue'], ...theme }
  return overrides ? { ...base, ...overrides } : { ...base }
}
