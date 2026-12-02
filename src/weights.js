import { EX_BY_ID } from './exercises.js'

const KEY = 'weights'
const r2 = (x) => Math.round(x * 100) / 100

// Упражнения, где вес держат одним предметом двумя руками (по умолчанию «цельный вес»)
const SOLID_DEFAULT = new Set(['goblet_squat', 'overhead_triceps'])

// Какие редакторы веса подходят упражнению: штанга и/или гантели (пусто = свой вес)
export function weightKinds(exId) {
  const ex = EX_BY_ID[exId]
  if (!ex) return []
  const kinds = []
  if (ex.eq.some((o) => o.includes('barbell'))) kinds.push('barbell')
  if (ex.eq.some((o) => o.includes('dumbbells'))) kinds.push('dumbbell')
  return kinds
}

export function weightKind(exId) {
  const k = weightKinds(exId)
  return k.length ? k[0] : 'bw'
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

// Последние использованные веса (старый формат переносится сам)
export function getWeight(all, exId) {
  const s = all[exId] || {}
  const kinds = weightKinds(exId)
  const type = kinds.includes(s.type) ? s.type : kinds[0] || 'dumbbell'
  const solidByDefault = SOLID_DEFAULT.has(exId)
  return {
    type,
    solid: s.solid !== undefined ? !!s.solid : solidByDefault,
    bar: s.bar !== undefined ? s.bar : 20,
    left: s.left !== undefined ? s.left : s.side !== undefined ? s.side : 10,
    right: s.right !== undefined ? s.right : s.side !== undefined ? s.side : 10,
    dl: s.dl !== undefined ? s.dl : s.kg !== undefined ? s.kg : 8,
    dr: s.dr !== undefined ? s.dr : s.kg !== undefined ? s.kg : 8,
    tot: s.tot !== undefined ? s.tot : solidByDefault ? 10 : 20,
  }
}

// Общий вес для расчёта тоннажа
export function totalKg(exId, w) {
  if (weightKinds(exId).length === 0) return 0
  if (w.solid) return w.tot
  if (w.type === 'barbell') return r2(w.bar + w.left + w.right)
  return r2(w.dl + w.dr)
}

// Автопрогрессия: штанга +1,25 кг на каждую сторону, гантели +1 кг каждая.
// Цельный вес: штанга +2,5 кг, гантели +2 кг.
export function progressWeight(exId, w) {
  if (weightKinds(exId).length === 0) return w
  if (w.solid) return { ...w, tot: r2(w.tot + (w.type === 'barbell' ? 2.5 : 2)) }
  if (w.type === 'barbell') return { ...w, left: r2(w.left + 1.25), right: r2(w.right + 1.25) }
  return { ...w, dl: r2(w.dl + 1), dr: r2(w.dr + 1) }
}
