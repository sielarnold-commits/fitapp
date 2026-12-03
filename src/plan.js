import { EXERCISES, isAvailable } from './exercises.js'

// Какие группы мышц нужны в каждом типе тренировки (по порядку)
const SLOTS = {
  fullbody: ['legs', 'chest', 'back', 'shoulders', 'core'],
  push: ['chest', 'shoulders', 'chest', 'triceps'],
  pull: ['back', 'back', 'biceps', 'core'],
  legs: ['legs', 'legs', 'legs', 'core'],
  upper: ['chest', 'back', 'shoulders', 'biceps', 'triceps'],
  lower: ['legs', 'legs', 'legs', 'core'],
  core: ['core', 'core', 'core', 'core'],
}

// Сплит зависит от количества дней в неделю
function splitFor(n) {
  if (n <= 1) return ['fullbody']
  if (n === 2) return ['fullbody', 'fullbody']
  if (n === 3) return ['fullbody', 'fullbody', 'fullbody']
  if (n === 4) return ['upper', 'lower', 'upper', 'lower']
  if (n === 5) return ['push', 'pull', 'legs', 'upper', 'lower']
  if (n === 6) return ['push', 'pull', 'legs', 'push', 'pull', 'legs']
  return ['push', 'pull', 'legs', 'push', 'pull', 'legs', 'core']
}

// Подходы, повторения и отдых зависят от цели и уровня
function params(goal, level) {
  const base =
    {
      mass: { sets: 3, reps: 10, rest: 75 },
      strength: { sets: 4, reps: 5, rest: 150 },
      lose: { sets: 3, reps: 15, rest: 45 },
      shape: { sets: 3, reps: 12, rest: 60 },
    }[goal] || { sets: 3, reps: 12, rest: 60 }

  let sets = base.sets
  if (level === 'beginner') sets = Math.min(sets, 3)
  if (level === 'pro' && goal !== 'strength') sets = sets + 1
  return { ...base, sets }
}

export function buildExercise(ex, goal, level) {
  const p = params(goal, level)
  const loaded = ex.eq.length > 0

  if (ex.type === 'time') {
    const seconds = level === 'beginner' ? 30 : level === 'mid' ? 45 : 60
    return { id: ex.id, sets: Math.min(p.sets, 3), seconds, rest: 45 }
  }
  if (ex.m === 'core') {
    return { id: ex.id, sets: Math.min(p.sets, 3), reps: 15, rest: 45 }
  }
  if (loaded) {
    return { id: ex.id, sets: p.sets, reps: p.reps, rest: p.rest }
  }
  let reps = Math.max(p.reps, 8)
  if (level === 'beginner') reps = Math.min(reps, 12)
  return { id: ex.id, sets: p.sets, reps, rest: Math.min(p.rest, 90) }
}

export function estimateMinutes(list) {
  let sec = 0
  for (const e of list) {
    const work = e.seconds ? e.seconds : e.reps * 4
    sec += e.sets * (work + e.rest)
  }
  return Math.max(15, Math.round((sec / 60 + 5) / 5) * 5)
}

// Главная функция: из профиля делает недельный план
export function generatePlan(profile) {
  const equipment = profile.equipment || []
  const days = (profile.days && profile.days.length ? [...profile.days] : [1, 3, 5]).sort(
    (a, b) => a - b
  )
  const types = splitFor(days.length)

  const pool = {}
  for (const ex of EXERCISES) {
    if (isAvailable(ex, equipment)) {
      if (!pool[ex.m]) pool[ex.m] = []
      pool[ex.m].push(ex)
    }
  }

  const counts = {}
  types.forEach((t) => (counts[t] = (counts[t] || 0) + 1))
  const seen = {}

  return days.map((day, i) => {
    const type = types[i]
    let slots = [...SLOTS[type]]
    if (profile.level === 'beginner' && slots.length > 4) slots = slots.slice(0, 4)

    const used = new Set()
    const exercises = []
    for (const m of slots) {
      const cands = pool[m]
      if (!cands || !cands.length) continue
      const start = i % cands.length
      for (let k = 0; k < cands.length; k++) {
        const c = cands[(start + k) % cands.length]
        if (!used.has(c.id)) {
          used.add(c.id)
          exercises.push(buildExercise(c, profile.goal, profile.level))
          break
        }
      }
    }

    seen[type] = (seen[type] || 0) + 1
    const variant = counts[type] > 1 ? String.fromCharCode(64 + seen[type]) : ''

    return {
      id: 'd' + day,
      day,
      type,
      variant,
      level: profile.level,
      goal: profile.goal,
      exercises,
      minutes: estimateMinutes(exercises),
    }
  })
}

// Пн = 1 ... Вс = 7
export function weekdayNum(d = new Date()) {
  const x = d.getDay()
  return x === 0 ? 7 : x
}

// Сегодняшняя тренировка или ближайшая следующая
export function nextSession(plan, from = new Date()) {
  const today = weekdayNum(from)
  for (let off = 0; off < 7; off++) {
    const day = ((today - 1 + off) % 7) + 1
    const s = plan.find((x) => x.day === day)
    if (s) return { session: s, offset: off }
  }
  return null
}

// Остальные тренировки недели по порядку после текущей
export function upcomingSessions(plan, current) {
  const sorted = [...plan].sort((a, b) => a.day - b.day)
  const idx = sorted.findIndex((s) => s.id === current.id)
  return [...sorted.slice(idx + 1), ...sorted.slice(0, idx)]
}

export function workoutTitle(session, t) {
  if (session.name) return session.name
  if (session.catalogId) return t('cat_' + session.catalogId)
  return t('type_' + session.type) + (session.variant ? ' ' + session.variant : '')
}

// ---------- Каталог готовых тренировок ----------
// slots: какие группы мышц по порядку; goal: своя цель; bwOnly: только свой вес
export const TEMPLATES = [
  { id: 'fullbody', icon: '🏋️', slots: ['legs', 'chest', 'back', 'shoulders', 'core'] },
  { id: 'push', icon: '🫸', slots: ['chest', 'shoulders', 'chest', 'triceps'] },
  { id: 'pull', icon: '🧗', slots: ['back', 'back', 'biceps', 'core'] },
  { id: 'legs', icon: '🦵', slots: ['legs', 'legs', 'legs', 'core'] },
  { id: 'upper', icon: '💪', slots: ['chest', 'back', 'shoulders', 'biceps', 'triceps'] },
  { id: 'lower', icon: '🍑', slots: ['legs', 'legs', 'legs', 'legs', 'core'] },
  { id: 'chest_triceps', icon: '🔱', slots: ['chest', 'chest', 'chest', 'triceps', 'triceps'] },
  { id: 'back_biceps', icon: '🦅', slots: ['back', 'back', 'back', 'biceps', 'biceps'] },
  { id: 'shoulders_arms', icon: '🎯', slots: ['shoulders', 'shoulders', 'biceps', 'triceps', 'biceps', 'triceps'] },
  { id: 'arms', icon: '🦾', slots: ['biceps', 'triceps', 'biceps', 'triceps'] },
  { id: 'core', icon: '🔥', slots: ['core', 'core', 'core', 'core', 'core'] },
  { id: 'home', icon: '🏠', slots: ['legs', 'chest', 'back', 'shoulders', 'core'], bwOnly: true },
  { id: 'fatburn', icon: '⚡', goal: 'lose', slots: ['legs', 'chest', 'back', 'shoulders', 'core', 'legs'] },
  { id: 'strength', icon: '🏆', goal: 'strength', slots: ['legs', 'chest', 'back', 'shoulders'] },
  { id: 'express', icon: '⏱️', slots: ['legs', 'chest', 'back'] },
]

// Собирает упражнения по шаблону с учётом оборудования человека
export function generateFromSlots(profile, tpl, seed = 0) {
  const equipment = profile.equipment || []
  const goal = tpl.goal || profile.goal
  const pool = {}
  for (const ex of EXERCISES) {
    const ok = tpl.bwOnly ? ex.eq.length === 0 : isAvailable(ex, equipment)
    if (ok) {
      if (!pool[ex.m]) pool[ex.m] = []
      pool[ex.m].push(ex)
    }
  }
  const used = new Set()
  const out = []
  for (const m of tpl.slots) {
    const cands = pool[m]
    if (!cands || !cands.length) continue
    const start = seed % cands.length
    for (let k = 0; k < cands.length; k++) {
      const c = cands[(start + k) % cands.length]
      if (!used.has(c.id)) {
        used.add(c.id)
        out.push(buildExercise(c, goal, profile.level))
        break
      }
    }
  }
  return out
}

// Накладывает ручные изменения человека на автоматический план
export function applyOverrides(plan, overrides) {
  return plan.map((s) => {
    const o = overrides[s.id]
    if (!o || !o.exercises || !o.exercises.length) return s
    return {
      ...s,
      exercises: o.exercises,
      catalogId: o.catalogId || null,
      name: o.name || '',
      minutes: estimateMinutes(o.exercises),
      custom: true,
    }
  })
}
