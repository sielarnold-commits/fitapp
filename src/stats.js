import { dateKey } from './history.js'

const AKEY = 'ach'

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const dayOf = (d) => {
  const x = d.getDay()
  return x === 0 ? 7 : x
}

// Серия: подряд идущие тренировочные дни без пропусков.
// Дни отдыха серию не рвут, пропущенный плановый день рвёт.
export function computeStreak(history, profile, today = new Date()) {
  const trained = new Set(history.map((h) => h.dateKey))
  const plan = new Set(profile.days || [])
  const created = profile.createdAt ? startOfDay(new Date(profile.createdAt)) : null
  let streak = 0
  let d = startOfDay(today)
  for (let i = 0; i < 400; i++) {
    if (created && d < created) break
    if (trained.has(dateKey(d))) streak++
    else if (plan.has(dayOf(d)) && i > 0) break
    d = addDays(d, -1)
  }
  return streak
}

// Тренировки на этой неделе (Пн-Вс) и недельная цель
export function weekProgress(history, profile, today = new Date()) {
  const t0 = startOfDay(today)
  const monday = addDays(t0, -(dayOf(t0) - 1))
  const trained = new Set(history.map((h) => h.dateKey))
  let done = 0
  for (let i = 0; i < 7; i++) if (trained.has(dateKey(addDays(monday, i)))) done++
  const goal = (profile.days || []).length || 3
  return { done, goal }
}

// XP и уровни: уровень n начинается с 50·n·(n-1) очков
export function xpOf(history) {
  return history.reduce((s, h) => s + 50 + 2 * (h.setsDone || 0), 0)
}

export function levelOf(xp) {
  let n = 1
  while (50 * (n + 1) * n <= xp) n++
  return { level: n, base: 50 * n * (n - 1), next: 50 * (n + 1) * n }
}

function plus10(history) {
  const first = {}
  const max = {}
  history
    .slice()
    .reverse()
    .forEach((h) =>
      (h.exercises || []).forEach((e) => {
        if (e.kg > 0) {
          if (first[e.id] === undefined) first[e.id] = e.kg
          if (max[e.id] === undefined || e.kg > max[e.id]) max[e.id] = e.kg
        }
      })
    )
  return Object.keys(max).some((id) => max[id] - first[id] >= 10)
}

export function computeStats(history, profile, today = new Date()) {
  const xp = xpOf(history)
  const week = weekProgress(history, profile, today)
  return {
    workouts: history.length,
    streak: computeStreak(history, profile, today),
    tonnage: history.reduce((s, h) => s + (h.tonnage || 0), 0),
    sets: history.reduce((s, h) => s + (h.setsDone || 0), 0),
    xp,
    level: levelOf(xp),
    weekDone: week.done,
    weekGoal: week.goal,
    plus10: plus10(history),
  }
}

// Тепловая карта: колонки = недели (старые слева), строки = Пн-Вс
export function heatmap(history, profile, nWeeks = 12, today = new Date()) {
  const t0 = startOfDay(today)
  const monday = addDays(t0, -(dayOf(t0) - 1))
  const trained = new Set(history.map((h) => h.dateKey))
  const plan = new Set(profile.days || [])
  const out = []
  for (let w = 0; w < nWeeks; w++) {
    const col = []
    for (let i = 0; i < 7; i++) {
      const d = addDays(monday, -(nWeeks - 1 - w) * 7 + i)
      const key = dateKey(d)
      col.push({ key, on: trained.has(key), future: d > t0, planned: plan.has(dayOf(d)) })
    }
    out.push(col)
  }
  return out
}

export const ACHIEVEMENTS = [
  { id: 'w1', icon: '🥇', test: (s) => s.workouts >= 1 },
  { id: 'w10', icon: '💪', test: (s) => s.workouts >= 10 },
  { id: 'w25', icon: '🏅', test: (s) => s.workouts >= 25 },
  { id: 'w50', icon: '🏆', test: (s) => s.workouts >= 50 },
  { id: 's3', icon: '🔥', test: (s) => s.streak >= 3 },
  { id: 's7', icon: '⚡', test: (s) => s.streak >= 7 },
  { id: 's14', icon: '🚀', test: (s) => s.streak >= 14 },
  { id: 's30', icon: '👑', test: (s) => s.streak >= 30 },
  { id: 't1', icon: '🏗️', test: (s) => s.tonnage >= 1000 },
  { id: 't10', icon: '🦍', test: (s) => s.tonnage >= 10000 },
  { id: 'p10', icon: '📈', test: (s) => s.plus10 },
]

export function metAchievements(s) {
  return ACHIEVEMENTS.filter((a) => a.test(s)).map((a) => a.id)
}

// Полученные достижения хранятся, чтобы не пропадали при сбросе серии
export function loadAch() {
  try {
    const raw = localStorage.getItem(AKEY)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

export function saveAch(map) {
  try {
    localStorage.setItem(AKEY, JSON.stringify(map))
  } catch (e) {}
}

// Календарь: последние nWeeks недель (Пн-Вс), ячейки идут по строкам, старые сверху
export function calendar(history, profile, nWeeks = 5, today = new Date()) {
  const t0 = startOfDay(today)
  const monday = addDays(t0, -(dayOf(t0) - 1))
  const trained = new Set(history.map((h) => h.dateKey))
  const plan = new Set(profile.days || [])
  const todayKey = dateKey(t0)
  const out = []
  for (let w = 0; w < nWeeks; w++) {
    for (let i = 0; i < 7; i++) {
      const d = addDays(monday, -(nWeeks - 1 - w) * 7 + i)
      const key = dateKey(d)
      out.push({
        key,
        num: d.getDate(),
        on: trained.has(key),
        future: d > t0,
        planned: plan.has(dayOf(d)),
        today: key === todayKey,
      })
    }
  }
  return out
}
