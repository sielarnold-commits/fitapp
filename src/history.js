const HKEY = 'history'
const WKEY = 'wip'

export function dateKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HKEY)
    return raw ? JSON.parse(raw) : []
  } catch (e) {
    return []
  }
}

export function addHistory(entry) {
  const h = loadHistory()
  h.unshift(entry)
  try {
    localStorage.setItem(HKEY, JSON.stringify(h))
  } catch (e) {}
}

// Незавершённая тренировка (чтобы можно было вернуться)
export function loadWip() {
  try {
    const raw = localStorage.getItem(WKEY)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

export function saveWip(w) {
  try {
    localStorage.setItem(WKEY, JSON.stringify(w))
  } catch (e) {}
}

export function clearWip() {
  try {
    localStorage.removeItem(WKEY)
  } catch (e) {}
}
