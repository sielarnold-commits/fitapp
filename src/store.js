const KEY = 'profile'

export function loadProfile() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

export function saveProfile(p) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch (e) {}
}

export function clearProfile() {
  try {
    localStorage.removeItem(KEY)
  } catch (e) {}
}