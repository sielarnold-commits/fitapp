const KEY = 'measures'
const HKEY = 'height'

export function loadMeasures() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : []
  } catch (e) {
    return []
  }
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch (e) {}
}

// Новые замеры сверху. Если замер за этот день уже есть, он заменяется.
export function addMeasure(entry) {
  const list = loadMeasures().filter((m) => m.dateKey !== entry.dateKey)
  list.push(entry)
  list.sort((a, b) => b.dateKey.localeCompare(a.dateKey))
  save(list)
  return list
}

export function deleteMeasure(id) {
  const list = loadMeasures().filter((m) => m.id !== id)
  save(list)
  return list
}

export function loadHeight() {
  try {
    const v = localStorage.getItem(HKEY)
    return v ? Number(v) : 0
  } catch (e) {
    return 0
  }
}

export function saveHeight(v) {
  try {
    localStorage.setItem(HKEY, String(v))
  } catch (e) {}
}

// Сколько дней прошло с последнего замера (null, если замеров нет)
export function daysSinceLast(list) {
  if (!list.length) return null
  const [y, m, d] = list[0].dateKey.split('-').map(Number)
  const a = new Date(y, m - 1, d)
  const n = new Date()
  const b = new Date(n.getFullYear(), n.getMonth(), n.getDate())
  return Math.round((b - a) / 86400000)
}
