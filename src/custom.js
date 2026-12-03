const KEY = 'custom'

export function loadOverrides() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) || {} : {}
  } catch (e) {
    return {}
  }
}

export function saveOverrides(o) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o))
  } catch (e) {}
}

export function clearOverrides() {
  try {
    localStorage.removeItem(KEY)
  } catch (e) {}
}
