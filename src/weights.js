import { EX_BY_ID } from './exercises.js'

const KEY = 'weights'

// Упражнения со штангой: вес = гриф + 2 × вес на одной стороне
const BARBELL = new Set([
  'bench_press',
  'barbell_row',
  'barbell_squat',
  'ohp',
  'barbell_curl',
])

// 'barbell' | 'load' (гантели, гиря, рюкзак и т.д.) | 'bw' (свой вес)
export function weightKind(exId) {
  if (BARBELL.has(exId)) return 'barbell'
  const ex = EX_BY_ID[exId]
  if (ex && ex.eq.length > 0) return 'load'
  return 'bw'
}

export function loadWeights() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) || {} : {}
  } catch (e) {
    return {}
  }
}

export function saveWeights(w) {
  try {
    localStorage.setItem(KEY, JSON.stringify(w))
  } catch (e) {}
}

// Последние использованные веса или стартовые значения
export function getWeight(all, exId) {
  const kind = weightKind(exId)
  const saved = all[exId] || {}
  if (kind === 'barbell') {
    return {
      bar: saved.bar !== undefined ? saved.bar : 20,
      side: saved.side !== undefined ? saved.side : 10,
    }
  }
  return { kg: saved.kg !== undefined ? saved.kg : 8 }
}

export function totalKg(exId, w) {
  const kind = weightKind(exId)
  if (kind === 'barbell') return w.bar + 2 * w.side
  if (kind === 'load') return w.kg
  return 0
}
